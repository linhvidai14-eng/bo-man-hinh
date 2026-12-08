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
  configVersion: 3,
  startupSpawn: { ant: 3 },
  spawnCount: { ant: 10, redant: 15, roach: 1, bigroach: 1, fly: 1, ladybug: 1, spider: 1, drop: 3, leak: 1, taroach: 1, blacknymph: 3, grasshopper: 1, mantis: 1, dragonfly: 1, moth: 2, centipede: 1, mosquito: 2, cricket: 2, beetle: 1 },
  spawnSize: {},               // cỡ (hệ số) cho con mới thả, theo từng loài
  variants: {},                // mẫu màu chọn cho từng loài (-1 hoặc không có = ngẫu nhiên)
  launchAtLogin: false,
  showBar: true,              // thanh điều khiển nổi trên màn hình
  barCollapsed: false,
  barPos: null,               // {x, y} vị trí thanh điều khiển
  barAutoHide: false,         // tự thu thanh vào mép màn hình, rê chuột xuống thì hiện
  openSettingsOnStart: true,  // tự mở cửa sổ Cài đặt khi khởi động
  effectTool: null,           // hiệu ứng hỏng màn đang chọn
  effectKey: 'none',          // cách đặt: none = bấm chuột trái | ctrl | alt | shift = giữ phím rồi bấm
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
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    const c = merge(DEFAULT_CONFIG, raw);
    if (!raw.configVersion) c.startupSpawn = { ant: 3 }; // bản cũ thả sẵn 6 kiến
    if (!(raw.configVersion >= 3)) c.sizeScale = 1; // cỡ giờ chỉnh riêng từng con, bỏ hệ số chung đã chỉnh bằng nút cũ
    c.configVersion = DEFAULT_CONFIG.configVersion;
    c.effectTool = null; // không khởi động trong chế độ đặt hiệu ứng (sẽ chiếm chuột)
    return c;
  } catch { return JSON.parse(JSON.stringify(DEFAULT_CONFIG)); }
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
  if ('barAutoHide' in partial) { showBarNow(); if (config.barAutoHide) toast('Thanh sẽ tự thu vào mép màn hình — rê chuột sát mép đó để gọi lại'); }
  if (partial.showBar === false) toast('Đã ẩn thanh điều khiển — bấm ' + (config.hotkeys.bar || '').replace('Control', 'Ctrl') + ' hoặc dùng biểu tượng kiến ở khay để hiện lại');
  if ('effectTool' in partial || 'effectKey' in partial) { applyHook(); applyEsc(); if (barWin && !barWin.isDestroyed()) barWin.moveTop(); }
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
  applyEsc();
  sendAll('hotkey-status', hotkeyStatus);
}
// Esc thoát chế độ đặt hiệu ứng (chỉ chiếm phím Esc trong lúc đang chọn hiệu ứng)
function applyEsc() {
  const on = globalShortcut.isRegistered('Escape');
  if (config.effectTool && !on) globalShortcut.register('Escape', () => setConfig({ effectTool: null }));
  else if (!config.effectTool && on) globalShortcut.unregister('Escape');
}
function toast(msg) { sendActive({ type: 'toast', msg }); }

// ---------- thanh điều khiển nổi ----------
let barWin = null;
const BAR_FULL = { width: 1000, height: 58 }, BAR_MINI = { width: 58, height: 58 };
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
  barHidden = false;
  barWin.once('ready-to-show', () => barWin.showInactive());
  let t;
  barWin.on('moved', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!barWin || barWin.isDestroyed() || barBusy || barHidden) return;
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

// ---------- tự ẩn: thu thanh vào mép trên/dưới (mép gần thanh hơn), rê chuột sát mép để gọi lại ----------
let barHidden = false, barBusy = false, barAwayAt = 0, menuOpen = false;
function barHome() { const sz = barSize(); return { ...clampToScreen(config.barPos || defaultBarPos(sz), sz), ...sz }; }
function barEdge(home) {
  const d = screen.getDisplayNearestPoint({ x: Math.round(home.x + home.width / 2), y: Math.round(home.y + home.height / 2) }).bounds;
  const bottom = home.y + home.height / 2 > d.y + d.height / 2;
  return { d, bottom, offY: bottom ? d.y + d.height + 2 : d.y - home.height - 2 };
}
function slideBar(fromY, toY, home, done) {
  barBusy = true;
  let i = 0;
  const timer = setInterval(() => {
    if (!barWin || barWin.isDestroyed()) { clearInterval(timer); barBusy = false; return; }
    const k = Math.min(1, ++i / 9), e = 1 - (1 - k) ** 3;
    barWin.setBounds({ x: home.x, y: Math.round(fromY + (toY - fromY) * e), width: home.width, height: home.height });
    if (k >= 1) { clearInterval(timer); if (done) done(); setTimeout(() => (barBusy = false), 350); }
  }, 16);
}
function hideBarSlide() {
  const home = barHome(), { offY } = barEdge(home);
  barHidden = true;
  slideBar(home.y, offY, home, () => barWin.hide());
}
function showBarNow() {
  if (!barWin || barWin.isDestroyed()) return;
  const home = barHome();
  barHidden = false; barAwayAt = 0;
  barWin.setBounds(home); barWin.showInactive(); barWin.moveTop();
}
function showBarSlide() {
  const home = barHome(), { offY } = barEdge(home);
  barHidden = false; barAwayAt = 0;
  barWin.setBounds({ ...home, y: offY }); barWin.showInactive(); barWin.moveTop();
  slideBar(offY, home.y, home);
}
function autoHideTick(p) {
  if (!config.barAutoHide || !barWin || barWin.isDestroyed() || barBusy) return;
  if (barHidden) {
    const home = barHome(), { d, bottom } = barEdge(home);
    const atEdge = bottom ? p.y >= d.y + d.height - 3 : p.y <= d.y + 2;
    if (atEdge && p.x >= home.x - 120 && p.x <= home.x + home.width + 120) showBarSlide();
    return;
  }
  const b = barWin.getBounds(), m = 40;
  const near = p.x >= b.x - m && p.x <= b.x + b.width + m && p.y >= b.y - m && p.y <= b.y + b.height + m;
  if (near || menuOpen) { barAwayAt = 0; return; }
  if (!barAwayAt) barAwayAt = Date.now();
  else if (Date.now() - barAwayAt > 1200) hideBarSlide();
}
function popupBarMenu(template) {
  if (!barWin) return;
  menuOpen = true;
  Menu.buildFromTemplate(template).popup({ window: barWin, callback: () => { menuOpen = false; } });
}

const EFFECT_NAMES = {
  crack: 'Màn hình vỡ (kính nứt)', hlines: 'Sọc ngang', vlines: 'Sọc dọc', leak: 'Vệt loang nước trong màn',
  ink: 'Mực LCD tràn (mảng đen)', pixels: 'Điểm chết / kẹt màu', glitch: 'Nhiễu chớp (glitch)',
};
const KEY_LABEL = { none: 'Bấm chuột trái (chuột phải / Esc để thôi)', ctrl: 'Giữ Ctrl + bấm chuột', alt: 'Giữ Alt + bấm chuột', shift: 'Giữ Shift + bấm chuột' };
function howToPlace() { return { ctrl: 'giữ Ctrl + bấm chuột', alt: 'giữ Alt + bấm chuột', shift: 'giữ Shift + bấm chuột' }[config.effectKey] || 'bấm chuột trái'; }
function effectMenuTemplate() {
  return [
    { label: 'Chọn hiệu ứng, rồi ' + howToPlace() + ' vào chỗ muốn đặt', enabled: false },
    { type: 'separator' },
    ...Object.entries(EFFECT_NAMES).map(([k, label]) => ({
      label, type: 'radio', checked: config.effectTool === k, click: () => setConfig({ effectTool: k }),
    })),
    { label: 'Xong (thôi đặt hiệu ứng) — hoặc bấm Esc', type: 'radio', checked: !config.effectTool, click: () => setConfig({ effectTool: null }) },
    { type: 'separator' },
    { label: 'Cách đặt', submenu: Object.entries(KEY_LABEL).map(([k, label]) => ({ label, type: 'radio', checked: config.effectKey === k, click: () => setConfig({ effectKey: k }) })) },
    { label: 'Đặt hiệu ứng đang chọn tại con trỏ (Ctrl+Alt+E)', enabled: !!config.effectTool, click: () => sendActive({ type: 'effect', kind: config.effectTool }) },
    { label: 'Xoá mọi hiệu ứng hỏng màn', click: () => sendAll('cmd', { type: 'clear-effects' }) },
  ];
}

// ---------- bắt phím bổ trợ toàn hệ thống (chỉ cần khi chọn cách "giữ phím + bấm chuột") ----------
let hook = null, hookOn = false, modDown = false;
try { hook = require('uiohook-napi'); } catch (e) { console.log('uiohook-napi không tải được:', e.message); }
function setMod(v) {
  if (v === modDown) return;
  modDown = v;
  for (const w of overlays.values()) if (!w.isDestroyed()) w.webContents.send('cmd', { type: 'mod', down: v });
}
function applyHook() {
  if (!hook) return;
  const want = !!config.effectTool && config.effectKey !== 'none';
  if (hookOn) { try { hook.uIOhook.stop(); } catch {} hookOn = false; setMod(false); }
  if (!want) return;
  const { uIOhook, UiohookKey: K } = hook;
  const codes = { ctrl: [K.Ctrl, K.CtrlRight], alt: [K.Alt, K.AltRight], shift: [K.Shift, K.ShiftRight] }[config.effectKey];
  const flag = config.effectKey + 'Key';
  uIOhook.removeAllListeners();
  uIOhook.on('keydown', (e) => { if (codes.includes(e.keycode)) setMod(true); });
  uIOhook.on('keyup', (e) => { if (codes.includes(e.keycode)) setMod(false); });
  uIOhook.on('mousemove', (e) => setMod(!!e[flag])); // đồng bộ lại nếu lỡ mất sự kiện nhả phím
  try { uIOhook.start(); hookOn = true; } catch (e) { console.log('uiohook start lỗi:', e.message); }
}

function spawnMenuTemplate() {
  const sp = (species, label) => ({
    label, click: () => sendActive({ type: 'spawn', species, count: config.spawnCount[species] || 1 }),
  });
  return [
    sp('ant', 'Kiến đen'), sp('redant', 'Kiến lửa siêu nhỏ'), sp('roach', 'Gián Đức'),
    sp('bigroach', 'Gián Mỹ (to)'), sp('fly', 'Ruồi nhà'), sp('ladybug', 'Bọ rùa'),
    sp('spider', 'Nhện nhà'), { type: 'separator' },
    sp('taroach', 'Gián Việt Nam (cánh đen)'), sp('blacknymph', 'Gián đen con'), sp('grasshopper', 'Châu chấu'),
    sp('mantis', 'Bọ ngựa'), sp('dragonfly', 'Chuồn chuồn'), sp('moth', 'Bướm đêm'),
    sp('centipede', 'Rết'), sp('mosquito', 'Muỗi vằn'), sp('cricket', 'Dế'), sp('beetle', 'Bọ cánh cứng'), { type: 'separator' }, sp('drop', 'Giọt nước trên kính'),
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
    { label: 'Hiệu ứng hỏng màn', submenu: effectMenuTemplate() },
    { label: 'Hiện thanh điều khiển', type: 'checkbox', checked: !!config.showBar, click: () => setConfig({ showBar: !config.showBar }) },
    { label: 'Tự ẩn thanh điều khiển', type: 'checkbox', checked: !!config.barAutoHide, click: () => setConfig({ barAutoHide: !config.barAutoHide }) },
    { label: 'Bò theo con trỏ chuột', type: 'checkbox', checked: !!config.followCursor, click: toggleFollow },
    { label: 'Tạm dừng', type: 'checkbox', checked: paused, click: togglePause },
    { label: hidden ? 'Hiện lại' : 'Ẩn tất cả', click: toggleVisible },
    { label: 'Chỉnh cỡ / xoá từng con…', click: () => openSettings('sizes') },
    { label: 'Dọn sạch màn hình', click: () => sendAll('cmd', { type: 'clear' }) },
    { type: 'separator' },
    { label: 'Cài đặt…', click: () => openSettings() },
    { label: 'Hướng dẫn', click: () => openSettings('help') },
    { label: 'Thoát', click: () => app.quit() },
  ]));
}

ipcMain.on('bar:spawn-menu', () => popupBarMenu(spawnMenuTemplate()));
ipcMain.on('bar:settings', (_e, tab) => openSettings(tab));
ipcMain.on('bar:effect-menu', () => popupBarMenu(effectMenuTemplate()));
ipcMain.on('bar:fit', (_e, width) => {
  const w = Math.round(width);
  if (config.barCollapsed || !(w > 100) || w === BAR_FULL.width) return;
  BAR_FULL.width = w;
  if (barWin && !barWin.isDestroyed() && !barHidden) barWin.setBounds(barHome());
});
ipcMain.on('bar:collapse', (_e, v) => setConfig({ barCollapsed: !!v }));

// ---------- IPC ----------
ipcMain.handle('creatures:list', async () => {
  const lists = await Promise.all([...overlays.values()].filter(w => !w.isDestroyed())
    .map(w => w.webContents.executeJavaScript('window.__list ? window.__list() : []').catch(() => [])));
  return lists.flat();
});
ipcMain.on('creatures:op', (_e, op) => {
  for (const w of overlays.values()) if (!w.isDestroyed()) w.webContents.send('cmd', { ...op, type: 'creature-op' });
});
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
  const inRect = (p, b) => p.x >= b.x && p.y >= b.y && p.x < b.x + b.width && p.y < b.y + b.height;
  const overUi = (p) => menuOpen
    || !!(barWin && !barWin.isDestroyed() && barWin.isVisible() && inRect(p, barWin.getBounds()))
    || !!(settingsWin && !settingsWin.isDestroyed() && settingsWin.isVisible() && settingsWin.isFocused() && inRect(p, settingsWin.getBounds()))
    || !inRect(p, screen.getDisplayNearestPoint(p).workArea);
  let last = '';
  setInterval(() => {
    const p = screen.getCursorScreenPoint();
    autoHideTick(p);
    const ui = overUi(p);
    const key = p.x + ',' + p.y + ',' + ui;
    if (key === last) return;
    last = key;
    for (const w of overlays.values()) {
      if (w.isDestroyed()) continue;
      const b = w.getBounds();
      w.webContents.send('cursor', { x: p.x - b.x, y: p.y - b.y, inside: inRect(p, b), ui });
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
  // --test-ui: bật chế độ đặt hiệu ứng, thử tự ẩn thanh; dùng kèm chuột thật từ bên ngoài
  if (process.argv.includes('--test-ui')) {
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const before = JSON.stringify(config);
    setTimeout(async () => {
      const w = overlays.get(screen.getPrimaryDisplay().id);
      const count = () => w.webContents.executeJavaScript('window.__world.effects.length');
      fs.writeFileSync(path.join(DATA, 'bar-test.png'), (await barWin.webContents.capturePage()).toPNG());
      console.log('BAR', JSON.stringify(barWin.getBounds()));
      setConfig({ barAutoHide: true });
      const home = barHome(), edge = barEdge(home);
      hideBarSlide(); await wait(700);
      console.log('AUTOHIDE hidden=', barHidden, 'visible=', barWin.isVisible());
      autoHideTick({ x: Math.round(home.x + home.width / 2), y: edge.d.y + edge.d.height - 1 }); await wait(700);
      console.log('AUTOHIDE reveal visible=', barWin.isVisible(), JSON.stringify(barWin.getBounds()));
      setConfig({ barAutoHide: false });
      for (const key of ['none', 'ctrl']) {
        setConfig({ effectKey: key, effectTool: 'crack' }); await wait(800);
        const n0 = await count();
        console.log('AIM ' + key); await wait(4000);
        console.log('RESULT ' + key + ' placed=' + ((await count()) - n0));
        setConfig({ effectTool: null }); await wait(500);
      }
      config = JSON.parse(before); saveConfig(); app.quit();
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
