// Bọ Màn Hình — main process
// Cửa sổ phủ trong suốt trên mọi màn hình, xuyên chuột trừ khi trỏ vào con bọ.
const {
  app, BrowserWindow, screen, globalShortcut, ipcMain, Tray, Menu,
  nativeImage, dialog, protocol, net, shell,
} = require('electron');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = __dirname;
// Bản đóng gói: dữ liệu nằm cạnh file .exe (portable). Bản mã nguồn: thư mục data của dự án.
const DATA = app.isPackaged ? path.join(path.dirname(process.execPath), 'data') : path.join(ROOT, 'data');
// đường dẫn "data/..." -> thư mục DATA; còn lại tính từ thư mục mã nguồn
function resolveRel(rel) {
  rel = rel.split(String.fromCharCode(92)).join('/').replace(/^[/]+/, '');
  return rel.startsWith('data/') ? path.join(DATA, rel.slice(5)) : path.join(ROOT, rel);
}
function toRel(abs) { return 'data/' + path.relative(DATA, abs).split(path.sep).join('/'); }
const CREATURE_DIR = path.join(DATA, 'creatures');
const CONFIG_PATH = path.join(DATA, 'config.json');
fs.mkdirSync(CREATURE_DIR, { recursive: true });
app.setPath('userData', path.join(DATA, 'electron'));
app.setName('BoManHinh'); // tên ASCII: tên app nằm trong User-Agent

const DEFAULT_CONFIG = {
  monitorInches: 24,          // đường chéo màn hình thật (inch) để tính kích thước thật
  sizeScale: 1,               // phóng to/thu nhỏ so với kích thước thật
  speedScale: 1,              // nhân tốc độ
  followCursor: false,        // bò theo con trỏ
  fear: true,                 // gián/ruồi/nhện bỏ chạy khi chuột lại gần
  sound: true,
  buzz: false,                // tiếng vo ve của ruồi khi bay
  splatSeconds: 25,           // xác bẹp tồn tại bao lâu (0 = mãi mãi)
  spawnFrom: 'edge',          // edge | random | cursor
  rain: false,                // giọt nước tự xuất hiện
  maxCreatures: 600,
  startupSpawn: { ant: 6 },
  spawnCount: { ant: 10, redant: 15, roach: 1, bigroach: 1, fly: 1, ladybug: 1, spider: 1, drop: 3, leak: 1 },
  launchAtLogin: false,
  showBar: true,              // thanh điều khiển nổi trên màn hình
  barCollapsed: false,
  barPos: null,               // {x, y} vị trí thanh điều khiển
  openSettingsOnStart: true,  // tự mở cửa sổ Cài đặt khi khởi động
  effectTool: null,           // hiệu ứng hỏng màn đang chọn (Ctrl+Click để đặt)
  hotkeys: {
    bar: 'Control+Alt+H',
    effect: 'Control+Alt+E',
    toggle: 'Control+Alt+B',
    settings: 'Control+Alt+O',
    quit: 'Control+Alt+Q',
    clear: 'Control+Alt+X',
    follow: 'Control+Alt+T',
    pause: 'Control+Alt+P',
    ant: 'Control+Alt+K',
    roach: 'Control+Alt+G',
    fly: 'Control+Alt+F',
    spider: 'Control+Alt+N',
    drop: 'Control+Alt+W',
    custom: 'Control+Alt+C',
  },
  rembgPath: '',   // để trống = tự tìm rembg trong venv của TripoSR
  triposrDir: '',  // để trống = tự tìm thư mục TripoSR cạnh app
  // Lệnh AI ảnh -> 3D (tuỳ chọn). {input} = ảnh, {outdir} = thư mục ra. Phải tạo ra file .glb/.obj.
  ai3dCommand: '',
  ai3dCwd: '',
  customCreatures: [],
};

function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function merge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k of Object.keys(over || {})) {
    out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
  }
  return out;
}
let config = loadConfig();
function loadConfig() {
  try { return merge(DEFAULT_CONFIG, JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))); }
  catch { return JSON.parse(JSON.stringify(DEFAULT_CONFIG)); }
}
function saveConfig() { fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8'); }

// ---------- custom protocol: bugapp://app/<path dưới ROOT> ----------
protocol.registerSchemesAsPrivileged([{
  scheme: 'bugapp',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);

// ---------- single instance ----------
if (!app.requestSingleInstanceLock()) { app.quit(); }
else if (process.argv.includes('--quit')) { app.quit(); } // lối tắt "Tắt" khi app vốn không chạy
app.on('second-instance', (_e, argv) => {
  if (argv.includes('--quit')) return app.quit();
  if (hidden) toggleVisible();
  if (!config.showBar) setConfig({ showBar: true });
  openSettings();
});

const overlays = new Map(); // displayId -> BrowserWindow
let settingsWin = null;
let tray = null;
let hidden = false;
let paused = false;

function makeIcon() {
  const p = path.join(ROOT, 'icon.png');
  if (!fs.existsSync(p)) fs.writeFileSync(p, drawIconPng(32));
  return nativeImage.createFromPath(p);
}

function createOverlay(display) {
  const b = display.bounds;
  const win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    transparent: true, frame: false, resizable: false, movable: false,
    skipTaskbar: true, focusable: false, hasShadow: false, fullscreenable: false,
    alwaysOnTop: true, show: false, backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      backgroundThrottling: false,
      contextIsolation: true,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.setBounds(b);
  win.loadURL(`bugapp://app/overlay.html?display=${display.id}`);
  win.once('ready-to-show', () => { if (!hidden) win.showInactive(); });
  win.displayId = display.id;
  win.webContents.on('console-message', (_e, level, msg, line, src) => {
    if (level >= 2) console.log(`[overlay ${display.id}] ${msg} (${src}:${line})`);
  });
  overlays.set(display.id, win);
  return win;
}

function rebuildOverlays() {
  const displays = screen.getAllDisplays();
  const ids = new Set(displays.map(d => d.id));
  for (const [id, w] of overlays) if (!ids.has(id)) { w.destroy(); overlays.delete(id); }
  for (const d of displays) {
    const w = overlays.get(d.id);
    if (!w) createOverlay(d); else w.setBounds(d.bounds);
  }
}

function overlayAtCursor() {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  return overlays.get(d.id) || [...overlays.values()][0];
}
function sendActive(cmd) { const w = overlayAtCursor(); if (w) w.webContents.send('cmd', cmd); }
function sendAll(channel, payload) {
  for (const w of overlays.values()) if (!w.isDestroyed()) w.webContents.send(channel, payload);
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send(channel, payload);
  if (barWin && !barWin.isDestroyed()) barWin.webContents.send(channel, payload);
}
let pendingTab = null;

function toggleVisible() {
  hidden = !hidden;
  for (const w of overlays.values()) hidden ? w.hide() : w.showInactive();
  sendAll('cmd', { type: 'visible', value: !hidden });
  refreshTray();
}
function togglePause() { paused = !paused; sendAll('cmd', { type: 'pause', value: paused }); refreshTray(); }
function toggleFollow() { setConfig({ followCursor: !config.followCursor }); }

function setConfig(partial) {
  config = merge(config, partial);
  if (partial.customCreatures) config.customCreatures = partial.customCreatures;
  saveConfig();
  sendAll('config', config);
  if (partial.hotkeys) registerHotkeys();
  if ('launchAtLogin' in partial) applyLoginItem();
  if ('showBar' in partial || 'barCollapsed' in partial) applyBar();
  if ('effectTool' in partial) applyHook();
  refreshTray();
}

function applyLoginItem() {
  app.setLoginItemSettings({
    openAtLogin: !!config.launchAtLogin,
    path: process.execPath,
    args: app.isPackaged ? ['--hidden'] : [ROOT, '--hidden'],
  });
}

let hotkeyStatus = {};
function registerHotkeys() {
  globalShortcut.unregisterAll();
  const actions = {
    bar: () => setConfig({ showBar: !config.showBar }),
    effect: () => {
      if (!config.effectTool) return setConfig({ effectTool: 'crack' });
      sendActive({ type: 'effect', kind: config.effectTool });
    },
    toggle: toggleVisible,
    settings: openSettings,
    quit: () => app.quit(),
    clear: () => sendAll('cmd', { type: 'clear' }),
    follow: toggleFollow,
    pause: togglePause,
    ant: () => sendActive({ type: 'spawn', species: 'ant', count: config.spawnCount.ant || 10 }),
    roach: () => sendActive({ type: 'spawn', species: 'roach', count: config.spawnCount.roach || 1 }),
    fly: () => sendActive({ type: 'spawn', species: 'fly', count: config.spawnCount.fly || 1 }),
    spider: () => sendActive({ type: 'spawn', species: 'spider', count: config.spawnCount.spider || 1 }),
    drop: () => sendActive({ type: 'spawn', species: 'drop', count: config.spawnCount.drop || 3 }),
    custom: () => {
      const list = config.customCreatures;
      if (!list.length) return openSettings('custom');
      const c = list[Math.floor(Math.random() * list.length)];
      sendActive({ type: 'spawn', species: 'custom:' + c.id, count: 1 });
    },
  };
  hotkeyStatus = {};
  for (const [name, fn] of Object.entries(actions)) {
    const acc = config.hotkeys[name];
    if (!acc) { hotkeyStatus[name] = 'off'; continue; }
    try { hotkeyStatus[name] = globalShortcut.register(acc, fn) ? 'ok' : 'busy'; }
    catch { hotkeyStatus[name] = 'invalid'; }
  }
  sendAll('hotkey-status', hotkeyStatus);
}

// ---------- thanh điều khiển nổi ----------
let barWin = null;
const BAR_FULL = { width: 860, height: 58 }, BAR_MINI = { width: 58, height: 58 };
function barSize() { return config.barCollapsed ? BAR_MINI : BAR_FULL; }
function defaultBarPos(sz) {
  const wa = screen.getPrimaryDisplay().workArea;
  return { x: Math.round(wa.x + (wa.width - sz.width) / 2), y: wa.y + wa.height - sz.height - 14 };
}
function clampToScreen(pos, sz) {
  const d = screen.getDisplayNearestPoint({ x: pos.x + sz.width / 2, y: pos.y + sz.height / 2 }).workArea;
  return { x: Math.min(Math.max(pos.x, d.x), d.x + d.width - sz.width), y: Math.min(Math.max(pos.y, d.y), d.y + d.height - sz.height) };
}
function createBar() {
  if (barWin && !barWin.isDestroyed()) return;
  const sz = barSize();
  const pos = clampToScreen(config.barPos || defaultBarPos(sz), sz);
  barWin = new BrowserWindow({
    ...pos, ...sz, transparent: true, frame: false, resizable: false, skipTaskbar: true,
    alwaysOnTop: true, hasShadow: false, fullscreenable: false, maximizable: false, minimizable: false,
    show: false, backgroundColor: '#00000000', title: 'Bọ Màn Hình',
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true },
  });
  barWin.setAlwaysOnTop(true, 'screen-saver', 1); // nằm trên lớp phủ côn trùng
  barWin.loadURL('bugapp://app/controlbar.html');
  barWin.once('ready-to-show', () => barWin.showInactive());
  let t;
  barWin.on('moved', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!barWin || barWin.isDestroyed()) return;
      const b = barWin.getBounds(); config.barPos = { x: b.x, y: b.y }; saveConfig();
    }, 300);
  });
  barWin.on('closed', () => { barWin = null; });
}
function applyBar() {
  if (config.showBar) {
    createBar();
    if (barWin) {
      const sz = barSize(), b = barWin.getBounds();
      if (b.width !== sz.width) {
        // thu gọn/mở rộng: giữ mép phải cố định để nút không chạy khỏi con trỏ
        const x = b.x + b.width - sz.width;
        barWin.setBounds({ ...clampToScreen({ x, y: b.y }, sz), ...sz });
      }
    }
  } else if (barWin && !barWin.isDestroyed()) { barWin.destroy(); barWin = null; }
}

const EFFECT_NAMES = {
  crack: 'Màn hình vỡ (kính nứt)', hlines: 'Sọc ngang', vlines: 'Sọc dọc', leak: 'Vệt loang nước trong màn',
  ink: 'Mực LCD tràn (mảng đen)', pixels: 'Điểm chết / kẹt màu', glitch: 'Nhiễu chớp (glitch)',
};
function effectMenuTemplate() {
  return [
    { label: 'Chọn hiệu ứng, rồi giữ Ctrl + bấm chuột vào chỗ muốn đặt', enabled: false },
    { type: 'separator' },
    ...Object.entries(EFFECT_NAMES).map(([k, label]) => ({
      label, type: 'radio', checked: config.effectTool === k, click: () => setConfig({ effectTool: k }),
    })),
    { label: 'Không chọn (tắt Ctrl+Click)', type: 'radio', checked: !config.effectTool, click: () => setConfig({ effectTool: null }) },
    { type: 'separator' },
    { label: 'Đặt hiệu ứng đang chọn tại con trỏ (Ctrl+Alt+E)', enabled: !!config.effectTool, click: () => sendActive({ type: 'effect', kind: config.effectTool }) },
    { label: 'Xoá mọi hiệu ứng hỏng màn', click: () => sendAll('cmd', { type: 'clear-effects' }) },
  ];
}

// ---------- bắt phím Ctrl toàn hệ thống (để Ctrl+Click đặt hiệu ứng mà không chặn chuột các app khác) ----------
let hook = null, hookOn = false, ctrlDown = false;
try { hook = require('uiohook-napi'); } catch (e) { console.log('uiohook-napi không tải được:', e.message); }
function setCtrl(v) {
  if (v === ctrlDown) return;
  ctrlDown = v;
  for (const w of overlays.values()) if (!w.isDestroyed()) w.webContents.send('cmd', { type: 'ctrl', down: v });
}
function applyHook() {
  if (!hook) return;
  const want = !!config.effectTool;
  if (want && !hookOn) {
    const { uIOhook, UiohookKey } = hook;
    const isCtrl = (k) => k === UiohookKey.Ctrl || k === UiohookKey.CtrlRight;
    uIOhook.removeAllListeners();
    uIOhook.on('keydown', (e) => { if (isCtrl(e.keycode)) setCtrl(true); });
    uIOhook.on('keyup', (e) => { if (isCtrl(e.keycode)) setCtrl(false); });
    try { uIOhook.start(); hookOn = true; } catch (e) { console.log('uiohook start lỗi:', e.message); }
  } else if (!want && hookOn) {
    try { hook.uIOhook.stop(); } catch {}
    hookOn = false; setCtrl(false);
  }
}

function spawnMenuTemplate() {
  const sp = (species, label) => ({
    label, click: () => sendActive({ type: 'spawn', species, count: config.spawnCount[species] || 1 }),
  });
  return [
    sp('ant', 'Kiến đen'), sp('redant', 'Kiến lửa siêu nhỏ'), sp('roach', 'Gián Đức'),
    sp('bigroach', 'Gián Mỹ (to)'), sp('fly', 'Ruồi nhà'), sp('ladybug', 'Bọ rùa'),
    sp('spider', 'Nhện nhà'), { type: 'separator' }, sp('drop', 'Giọt nước trên kính'),
    sp('leak', 'Nước loang trong màn hình'),
    { type: 'separator' },
    ...config.customCreatures.map(c => ({
      label: '★ ' + c.name, click: () => sendActive({ type: 'spawn', species: 'custom:' + c.id, count: 1 }),
    })),
    { label: '＋ Tạo nhân vật mới…', click: () => openSettings('custom') },
  ];
}

function openSettings(tab) {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.show(); settingsWin.focus();
    if (typeof tab === 'string') settingsWin.webContents.send('nav', tab);
    return;
  }
  if (typeof tab === 'string') pendingTab = tab;
  settingsWin = new BrowserWindow({
    width: 980, height: 820, minWidth: 720, minHeight: 560,
    title: 'Bọ Màn Hình — Cài đặt', icon: makeIcon(), autoHideMenuBar: true,
    backgroundColor: '#14161a',
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true },
  });
  settingsWin.loadURL('bugapp://app/settings.html' + (pendingTab ? '#' + pendingTab : ''));
  pendingTab = null;
  settingsWin.on('closed', () => { settingsWin = null; });
}

function refreshTray() {
  if (!tray) return;
  tray.setToolTip(`Bọ Màn Hình${hidden ? ' (đang ẩn)' : ''}${paused ? ' (tạm dừng)' : ''}`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Thả con vật', submenu: spawnMenuTemplate() },
    { label: 'Hiệu ứng hỏng màn (Ctrl+Click)', submenu: effectMenuTemplate() },
    { label: 'Hiện thanh điều khiển', type: 'checkbox', checked: !!config.showBar, click: () => setConfig({ showBar: !config.showBar }) },
    { label: 'Bò theo con trỏ chuột', type: 'checkbox', checked: !!config.followCursor, click: toggleFollow },
    { label: 'Tạm dừng', type: 'checkbox', checked: paused, click: togglePause },
    { label: hidden ? 'Hiện lại' : 'Ẩn tất cả', click: toggleVisible },
    { label: 'Dọn sạch màn hình', click: () => sendAll('cmd', { type: 'clear' }) },
    { type: 'separator' },
    { label: 'Cài đặt…', click: () => openSettings() },
    { label: 'Hướng dẫn', click: () => openSettings('help') },
    { label: 'Thoát', click: () => app.quit() },
  ]));
}

ipcMain.on('bar:spawn-menu', () => {
  if (!barWin) return;
  Menu.buildFromTemplate(spawnMenuTemplate()).popup({ window: barWin });
});
ipcMain.on('bar:settings', (_e, tab) => openSettings(tab));
ipcMain.on('bar:effect-menu', () => {
  if (!barWin) return;
  Menu.buildFromTemplate(effectMenuTemplate()).popup({ window: barWin });
});
ipcMain.on('bar:collapse', (_e, v) => setConfig({ barCollapsed: !!v }));

// ---------- IPC ----------
ipcMain.handle('config:get', () => config);
ipcMain.handle('config:set', (_e, partial) => { setConfig(partial); return config; });
ipcMain.handle('hotkeys:status', () => hotkeyStatus);
ipcMain.handle('state:get', () => ({ hidden, paused }));
ipcMain.on('overlay:ignore', (e, ignore) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w && !w.isDestroyed()) w.setIgnoreMouseEvents(ignore, { forward: true });
});
ipcMain.on('cmd', (_e, cmd) => {
  if (cmd.type === 'toggle-visible') return toggleVisible();
  if (cmd.type === 'toggle-pause') return togglePause();
  if (cmd.type === 'quit') return app.quit();
  if (cmd.type === 'clear' || cmd.type === 'clear-effects') return sendAll('cmd', cmd);
  sendActive(cmd);
});
ipcMain.handle('dialog:open', async (_e, filters) => {
  const r = await dialog.showOpenDialog(settingsWin || undefined, { properties: ['openFile'], filters });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('shell:open', (_e, p) => shell.openPath(p.startsWith('data') ? resolveRel(p) : p));

function uniqueName(ext) {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${ext}`;
}
function runProc(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    let out = '';
    const p = spawn(cmd, args, { windowsHide: true, ...opts });
    p.stdout && p.stdout.on('data', d => { out += d; });
    p.stderr && p.stderr.on('data', d => { out += d; });
    p.on('error', err => resolve({ code: -1, out: String(err) }));
    p.on('close', code => resolve({ code, out }));
  });
}

// Nhập file (ảnh / glb) vào data/creatures. Trả về đường dẫn tương đối (dùng cho bugapp://app/...).
ipcMain.handle('creature:import', async (_e, { src, removeBg }) => {
  const ext = path.extname(src).toLowerCase();
  const dest = path.join(CREATURE_DIR, uniqueName(removeBg ? '.png' : ext));
  const rembg = removeBg && rembgExe();
  if (rembg) {
    const r = await runProc(rembg, ['i', src, dest]);
    if (r.code !== 0 || !fs.existsSync(dest)) return { error: 'rembg lỗi: ' + r.out.slice(-400) };
  } else {
    fs.copyFileSync(src, removeBg ? dest.replace(/\.png$/, ext) : dest);
    if (removeBg) return { file: toRel(dest.replace(/\.png$/, ext)), note: 'Không tìm thấy rembg — dùng tách nền theo màu góc ảnh.' };
  }
  return { file: toRel(dest) };
});

// AI ảnh -> 3D bằng lệnh ngoài (TripoSR / Hunyuan3D / Stable Fast 3D...)
// TripoSR được tìm ở: cấu hình triposrDir, thư mục TripoSR cạnh file .exe, hoặc thư mục TripoSR cạnh thư mục app
function triposrDir() {
  const c = [config.triposrDir, path.join(path.dirname(process.execPath), 'TripoSR'), path.join(ROOT, 'TripoSR'), path.join(ROOT, '..', 'TripoSR')];
  return c.find(d => d && fs.existsSync(path.join(d, 'image_to_glb.bat'))) || '';
}
function ai3dCommand() {
  if (config.ai3dCommand) return config.ai3dCommand;
  const d = triposrDir();
  return d ? `"${path.join(d, 'image_to_glb.bat')}" "{input}" "{outdir}"` : '';
}
function rembgExe() {
  const d = triposrDir();
  return [config.rembgPath, d && path.join(d, 'venv', 'Scripts', 'rembg.exe')].find(p => p && fs.existsSync(p)) || '';
}
ipcMain.handle('ai3d:info', () => ({ command: ai3dCommand(), triposr: !!triposrDir(), dir: triposrDir() }));
ipcMain.handle('creature:ai3d', async (_e, { src }) => {
  const template = ai3dCommand();
  if (!template) return { error: 'Chưa có công cụ AI ảnh→3D. Xem mục "AI ảnh → 3D (TripoSR)" trong README để cài, hoặc nhập lệnh ở tab Nâng cao.' };
  const outdir = path.join(CREATURE_DIR, 'ai3d-' + uniqueName(''));
  fs.mkdirSync(outdir, { recursive: true });
  const cmd = template.replaceAll('{input}', src).replaceAll('{outdir}', outdir);
  const r = await runProc(cmd, [], { shell: true, cwd: config.ai3dCwd || undefined });
  const found = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.(glb|gltf|obj)$/i.test(f)) found.push(p);
    }
  })(outdir);
  if (!found.length) return { error: `Lệnh chạy xong (mã ${r.code}) nhưng không thấy file .glb/.obj.\n` + r.out.slice(-800) };
  const score = (p) => (/model\.glb$/i.test(p) ? 2 : /\.glb$/i.test(p) ? 1 : 0);
  found.sort((a, b) => score(b) - score(a));
  return { file: toRel(found[0]) };
});

ipcMain.handle('creature:delete-file', (_e, rel) => {
  const p = path.normalize(resolveRel(rel));
  if (p.startsWith(CREATURE_DIR) && fs.existsSync(p)) fs.rmSync(p);
  return true;
});

// ---------- app lifecycle ----------
app.whenReady().then(() => {
  protocol.handle('bugapp', (req) => {
    const u = new URL(req.url);
    const p = path.normalize(resolveRel(decodeURIComponent(u.pathname)));
    if (!p.startsWith(ROOT) && !p.startsWith(DATA)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(p).toString());
  });

  rebuildOverlays();
  screen.on('display-added', rebuildOverlays);
  screen.on('display-removed', rebuildOverlays);
  screen.on('display-metrics-changed', rebuildOverlays);

  tray = new Tray(makeIcon());
  tray.on('click', openSettings);
  refreshTray();
  registerHotkeys();
  applyLoginItem();
  applyBar();
  applyHook();
  const testRun = process.argv.some(a => /^--(demo|selftest|snap|test-)/.test(a));
  if (config.openSettingsOnStart && !testRun && !process.argv.includes('--hidden')) openSettings();

  // Gửi vị trí con trỏ (toạ độ cục bộ của từng màn hình) ~60 lần/giây
  let last = '';
  setInterval(() => {
    const p = screen.getCursorScreenPoint();
    const key = p.x + ',' + p.y;
    if (key === last) return;
    last = key;
    for (const w of overlays.values()) {
      if (w.isDestroyed()) continue;
      const b = w.getBounds();
      w.webContents.send('cursor', { x: p.x - b.x, y: p.y - b.y, inside: p.x >= b.x && p.y >= b.y && p.x < b.x + b.width && p.y < b.y + b.height });
    }
  }, 16);

  if (process.argv.includes('--settings')) openSettings();

  // Chế độ kiểm thử: --demo thả đủ loài; --snap=<file.png> chụp lớp phủ màn hình chính sau vài giây
  if (process.argv.includes('--demo')) {
    setTimeout(() => {
      const w = overlays.get(screen.getPrimaryDisplay().id);
      w.webContents.executeJavaScript('window.__demo && window.__demo()');
    }, 1500);
  }
  if (process.argv.includes('--selftest')) {
    setTimeout(async () => {
      const w = overlays.get(screen.getPrimaryDisplay().id);
      const res = await w.webContents.executeJavaScript(fs.readFileSync(path.join(ROOT, 'selftest.js'), 'utf8'));
      console.log('SELFTEST\n' + res);
      app.quit();
    }, 1500);
  }
  const snapS = process.argv.find(a => a.startsWith('--snapsettings='));
  if (snapS) {
    openSettings();
    setTimeout(async () => {
      const img = await settingsWin.webContents.capturePage();
      fs.writeFileSync(snapS.slice(15), img.toPNG());
      console.log('HOTKEYS', JSON.stringify(hotkeyStatus));
    }, 3000);
  }
  // --test-ai3d=<ảnh>: chạy AI ảnh->3D qua đúng luồng của trang Cài đặt, thả nhân vật rồi chụp lớp phủ
  const tai = process.argv.find(a => a.startsWith('--test-ai3d='));
  if (tai) {
    openSettings('custom');
    setTimeout(async () => {
      const src = JSON.stringify(tai.slice(12));
      const res = await settingsWin.webContents.executeJavaScript(`(async () => {
        const r = await bugApi.ai3d({ src: ${src} });
        if (r.error) return r;
        const c = await bugApi.getConfig();
        const def = { id: 'ai' + Date.now().toString(36), name: 'Test AI 3D', kind: 'glb', file: r.file, view: 'upright', length: 45, speed: 30, legs: 0, yaw: 0, rev: 0 };
        await bugApi.setConfig({ customCreatures: [...c.customCreatures, def], spawnFrom: 'random' });
        bugApi.cmd({ type: 'spawn', species: 'custom:' + def.id, count: 4 });
        return r;
      })()`);
      console.log('AI3D', JSON.stringify(res));
      setTimeout(async () => {
        const w = overlays.get(screen.getPrimaryDisplay().id);
        fs.writeFileSync(path.join(DATA, 'ai3d-test.png'), (await w.webContents.capturePage()).toPNG());
        for (let i = 0; i < 4; i++) { // chuỗi khung để xem chân bước
          await new Promise(r => setTimeout(r, 110));
          fs.writeFileSync(path.join(DATA, `ai3d-seq${i}.png`), (await w.webContents.capturePage()).toPNG());
        }
        if (barWin) fs.writeFileSync(path.join(DATA, 'bar-test.png'), (await barWin.webContents.capturePage()).toPNG());
        settingsWin.webContents.send('nav', 'help');
        setTimeout(async () => { fs.writeFileSync(path.join(DATA, 'help-test.png'), (await settingsWin.webContents.capturePage()).toPNG()); console.log('SNAPS DONE'); }, 800);
      }, 4000);
    }, 2500);
  }
  if (process.argv.includes('--test-fx')) {
    setTimeout(async () => {
      const w = overlays.get(screen.getPrimaryDisplay().id);
      await w.webContents.executeJavaScript(`(() => {
        const W = window.__world, k = ['crack','hlines','vlines','leak','ink','pixels','glitch'];
        k.forEach((kind, i) => window.__placeEffect(kind, W.w * (0.14 + (i % 4) * 0.24), W.h * (i < 4 ? 0.3 : 0.72)));
        W.leaks.forEach(l => { l.R = 45; });
        W.effects.forEach(e => { if (e.kind === 'ink') e.R = e.max; if (e.kind === 'glitch') { e.next = 0; } });
      })()`);
      setTimeout(async () => {
        console.log('GLITCH', await w.webContents.executeJavaScript('JSON.stringify(window.__world.effects.filter(e => e.kind === "glitch").map(e => ({ on: e.on, next: e.next, bars: e.bars.length, x: e.x, y: e.y })))'));
        await w.webContents.executeJavaScript('window.__world.effects.forEach(e => { if (e.kind === "glitch") { e.on = 5; e.next = 9; } })');
        await new Promise(r => setTimeout(r, 100));
        fs.writeFileSync(path.join(DATA, 'fx-test.png'), (await w.webContents.capturePage()).toPNG());
        console.log('FX DONE');
      }, 1200);
    }, 1500);
  }
  const snap = process.argv.find(a => a.startsWith('--snap='));
  if (snap) {
    const [file, secs] = snap.slice(7).split('@');
    setTimeout(async () => {
      const w = overlays.get(screen.getPrimaryDisplay().id);
      const img = await w.webContents.capturePage();
      fs.writeFileSync(file, img.toPNG());
      console.log('snap saved', file);
    }, (Number(secs) || 6) * 1000);
  }
});

app.on('window-all-closed', (e) => e.preventDefault());
app.on('will-quit', () => { globalShortcut.unregisterAll(); if (hookOn) try { hook.uIOhook.stop(); } catch {} });

// ---------- tiny PNG encoder for tray icon (con kiến) ----------
function drawIconPng(n) {
  const px = Buffer.alloc(n * n * 4);
  const set = (x, y, a, r = 30, g = 22, b = 16) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const i = (y * n + x) * 4;
    const k = Math.max(px[i + 3] / 255, a);
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = Math.round(k * 255);
  };
  const ell = (cx, cy, rx, ry) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d < 1.15) set(x, y, Math.min(1, (1.15 - d) * 4));
    }
  };
  const line = (x0, y0, x1, y1) => {
    const s = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
    for (let i = 0; i <= s; i++) set(Math.round(x0 + (x1 - x0) * i / s), Math.round(y0 + (y1 - y0) * i / s), 1);
  };
  const c = n / 2;
  ell(c, n * 0.22, n * 0.13, n * 0.12); ell(c, n * 0.43, n * 0.08, n * 0.12); ell(c, n * 0.72, n * 0.17, n * 0.22);
  for (const s of [-1, 1]) {
    line(c, n * 0.4, c + s * n * 0.42, n * 0.22); line(c, n * 0.45, c + s * n * 0.45, n * 0.5);
    line(c, n * 0.5, c + s * n * 0.4, n * 0.85); line(c, n * 0.14, c + s * n * 0.25, n * 0.02);
  }
  const raw = Buffer.alloc(n * (n * 4 + 1));
  for (let y = 0; y < n; y++) { raw[y * (n * 4 + 1)] = 0; px.copy(raw, y * (n * 4 + 1) + 1, y * n * 4, (y + 1) * n * 4); }
  const crcTable = Array.from({ length: 256 }, (_, k) => { let c2 = k; for (let i = 0; i < 8; i++) c2 = c2 & 1 ? 0xedb88320 ^ (c2 >>> 1) : c2 >>> 1; return c2 >>> 0; });
  const crc = (buf) => { let c2 = 0xffffffff; for (const b of buf) c2 = crcTable[(c2 ^ b) & 0xff] ^ (c2 >>> 8); return (c2 ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
