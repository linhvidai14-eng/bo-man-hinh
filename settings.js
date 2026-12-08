const api = window.bugApi;
const $ = (id) => document.getElementById(id);
let cfg;

const BUILTIN = [
  ['ant', 'Kiến đen', '4 mm · 15–35 mm/s', 'ant'],
  ['redant', 'Kiến lửa siêu nhỏ', '2.4 mm · 10–25 mm/s', null],
  ['roach', 'Gián Đức', '13 mm · chạy 35 cm/s', 'roach'],
  ['bigroach', 'Gián Mỹ (to)', '35 mm · chạy ~1 m/s', null],
  ['fly', 'Ruồi nhà', '7 mm · biết bay, chà chân', 'fly'],
  ['ladybug', 'Bọ rùa', '7 mm · chậm rãi', null],
  ['spider', 'Nhện nhà', 'thân 9 mm · sải chân 35 mm', 'spider'],
  ['taroach', 'Gián Việt Nam (cánh đen)', '35 mm · khiên ngực cam hai đốm', null],
  ['blacknymph', 'Gián đen con', '8 mm · chưa có cánh', null],
  ['grasshopper', 'Châu chấu', '40 mm · búng nhảy', null],
  ['mantis', 'Bọ ngựa', '60 mm · lắc lư, quay đầu nhìn chuột', null],
  ['dragonfly', 'Chuồn chuồn', '55 mm · lao và đứng lơ lửng', null],
  ['moth', 'Bướm đêm', '22 mm · bay chập chờn', null],
  ['centipede', 'Rết', '80 mm · uốn lượn, chân đạp theo sóng', null],
  ['mosquito', 'Muỗi vằn', '7 mm · lượn quanh con trỏ', null],
  ['cricket', 'Dế', '24 mm · búng nhảy, biết gáy', null],
  ['beetle', 'Bọ cánh cứng', '40 mm · kiến vương, cánh cam…', null],
  ['drop', 'Giọt nước trên kính', 'đọng, trượt, để lại vệt', 'drop'],
  ['leak', 'Nước loang trong màn hình', 'vệt loang lớn dần, viền cầu vồng', null],
];
const VARIANT_NAMES = {
  centipede: ['Rết lửa (nâu đỏ)', 'Rết đen chân vàng', 'Rết nâu xanh'],
  cricket: ['Dế than (đen)', 'Dế lửa (nâu đỏ)', 'Dế cơm (vàng nâu)'],
  beetle: ['Kiến vương (có sừng)', 'Cánh cam (xanh ánh kim)', 'Đen đốm trắng', 'Bọ hung (đen bóng)'],
  ladybug: ['Đỏ', 'Cam', 'Vàng'],
  grasshopper: ['Xanh lá', 'Nâu đất', 'Vàng lúa'],
  mantis: ['Xanh lá', 'Nâu lá khô', 'Hồng hoa lan'],
  dragonfly: ['Đỏ ớt', 'Xanh lam', 'Xanh ngọc', 'Vàng kim'],
  moth: ['Nâu xám', 'Vàng đất', 'Trắng ngà', 'Xanh trăng (luna)', 'Đỏ tía'],
};
const HK_LABEL = {
  bar: 'Hiện / ẩn thanh điều khiển', effect: 'Đặt hiệu ứng đang chọn tại con trỏ', toggle: 'Ẩn / hiện tất cả', settings: 'Mở cài đặt', quit: 'Tắt ứng dụng', clear: 'Dọn sạch màn hình',
  follow: 'Bật/tắt bò theo chuột', pause: 'Tạm dừng / tiếp tục', ant: 'Thả kiến', roach: 'Thả gián',
  fly: 'Thả ruồi', spider: 'Thả nhện', drop: 'Thả giọt nước', custom: 'Thả nhân vật tự tạo (ngẫu nhiên)',
};

function showTab(t) {
  if (!$(t)) return;
  document.querySelectorAll('nav button, section').forEach(e => e.classList.remove('on'));
  document.querySelector(`nav button[data-t="${t}"]`).classList.add('on'); $(t).classList.add('on');
  window.scrollTo(0, 0);
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => showTab(b.dataset.t));
api.on('nav', showTab);
if (location.hash) showTab(location.hash.slice(1));

function save(partial) { return api.setConfig(partial).then(c => { cfg = c; renderStatus(); return c; }); }

function renderSpecies() {
  const g = $('speciesGrid'); g.innerHTML = '';
  for (const [key, name, meta, hk] of BUILTIN) {
    const d = document.createElement('div'); d.className = 'card';
    const hkText = hk && cfg.hotkeys[hk] ? ` · <kbd>${cfg.hotkeys[hk].replace(/Control/g, 'Ctrl')}</kbd>` : '';
    d.innerHTML = `<h3>${name}</h3><div class="meta">${meta}${hkText}</div>
      <div class="row"><input type="number" min="1" max="500" value="${cfg.spawnCount[key] || 1}"> <button class="b p">Thả</button></div>`;
    const vs = VARIANT_NAMES[key];
    if (vs) {
      const sel = document.createElement('select'); sel.title = 'Mẫu màu';
      sel.innerHTML = ['Màu ngẫu nhiên', ...vs].map((n, i) => `<option value="${i - 1}">${n}</option>`).join('');
      sel.value = String((cfg.variants || {})[key] ?? -1);
      sel.onchange = () => save({ variants: { [key]: +sel.value } });
      sel.style.cssText = 'margin-bottom:8px;width:100%';
      d.insertBefore(sel, d.querySelector('.row'));
    }
    let size = null;
    if (key !== 'drop' && key !== 'leak') {
      size = sizeSelect((cfg.spawnSize || {})[key] || 1);
      size.title = 'Cỡ của con mới thả';
      size.onchange = () => save({ spawnSize: { [key]: +size.value } });
      d.querySelector('.row').insertBefore(size, d.querySelector('button'));
    }
    const inp = d.querySelector('input');
    inp.onchange = () => save({ spawnCount: { [key]: Math.max(1, +inp.value) } });
    d.querySelector('button').onclick = () => api.cmd({ type: 'spawn', species: key, count: Math.max(1, +inp.value), scale: size ? +size.value : undefined });
    g.appendChild(d);
  }
}

// ---------- cỡ con vật đang trên màn hình ----------
const SIZES = [0.4, 0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
function sizeSelect(value, placeholder) {
  const sel = document.createElement('select');
  const vals = !placeholder && !SIZES.includes(value) ? [...SIZES, value].sort((a, b) => a - b) : SIZES;
  sel.innerHTML = (placeholder ? `<option value="">${placeholder}</option>` : '') + vals.map(v => `<option value="${v}">${Math.round(v * 100)}%</option>`).join('');
  sel.value = placeholder ? '' : String(value);
  return sel;
}
const openGroups = new Set();
let sizeSig = '';
async function renderSizes(force) {
  const list = await api.creatureList();
  const sig = JSON.stringify(list) + [...openGroups].join();
  const box = $('sizeList');
  const choosing = box.contains(document.activeElement) && document.activeElement.tagName === 'SELECT';
  if (!force && (sig === sizeSig || choosing)) return;
  sizeSig = sig;
  box.innerHTML = '';
  if (!list.length) { box.innerHTML = '<p class="hint">Chưa có con nào trên màn hình. Thả ở tab <i>Thả con vật</i>.</p>'; return; }
  const row = (title, cls) => {
    const d = document.createElement('div'); d.className = 'sz ' + cls;
    const t = document.createElement('span'); t.textContent = title; d.appendChild(t);
    box.appendChild(d); return d;
  };
  const later = () => setTimeout(() => renderSizes(true), 150);
  const control = (d, value, op, placeholder) => {
    const sel = sizeSelect(value, placeholder);
    sel.onchange = () => { if (sel.value) api.creatureOp({ ...op, scale: +sel.value }); sel.blur(); later(); };
    const del = document.createElement('button'); del.className = 'b d'; del.textContent = 'Xoá';
    del.onclick = () => { api.creatureOp({ ...op, remove: true }); later(); };
    d.append(sel, del);
  };
  control(row(`Tất cả (${list.length} con)`, 'all'), 1, { all: true }, 'Đặt cỡ…');
  const groups = new Map();
  for (const c of list) { if (!groups.has(c.key)) groups.set(c.key, []); groups.get(c.key).push(c); }
  for (const [key, items] of groups) {
    const g = row(`${openGroups.has(key) ? '▾' : '▸'} ${items[0].name} (${items.length} con)`, 'grp');
    g.firstChild.onclick = () => { openGroups.has(key) ? openGroups.delete(key) : openGroups.add(key); renderSizes(true); };
    control(g, 1, { key }, 'Đặt cỡ cả loài…');
    if (!openGroups.has(key)) continue;
    items.forEach((c, i) => {
      const r = row(`${c.name} #${i + 1}`, 'one');
      r.onmouseenter = () => api.creatureOp({ d: c.d, id: c.id, highlight: true });
      control(r, c.scale, { d: c.d, id: c.id });
    });
  }
}
setInterval(() => { if ($('sizes').classList.contains('on') && document.visibilityState === 'visible') renderSizes(); }, 1000);
document.querySelector('nav button[data-t="sizes"]').addEventListener('click', () => renderSizes(true));
api.on('nav', (t) => { if (t === 'sizes') renderSizes(true); });
if (location.hash === '#sizes') renderSizes(true);

const FX = [
  ['crack', 'Màn hình vỡ', 'kính nứt hình mạng nhện, kèm hỏng LCD'],
  ['hlines', 'Sọc ngang', 'một hoặc nhiều đường màu chạy ngang'],
  ['vlines', 'Sọc dọc', 'đường màu chạy dọc, có thể nhấp nháy'],
  ['leak', 'Vệt loang nước', 'nước vào trong màn, loang dần'],
  ['ink', 'Mực LCD tràn', 'mảng đen lan rộng kèm sọc'],
  ['pixels', 'Điểm chết / kẹt màu', 'vài điểm ảnh đen hoặc kẹt màu'],
  ['glitch', 'Nhiễu chớp', 'khối nhiễu màu chớp ngẫu nhiên'],
];
function renderFx() {
  const g = $('fxGrid'); g.innerHTML = '';
  for (const [k, name, meta] of FX) {
    const d = document.createElement('div'); d.className = 'card';
    const on = cfg.effectTool === k;
    d.innerHTML = `<h3>${name}</h3><div class="meta">${meta}</div><div class="row">
      <button class="b ${on ? 'p' : ''}">${on ? '✓ Đang chọn' : 'Chọn'}</button><button class="b">Đặt giữa màn</button></div>`;
    const [bSel, bNow] = d.querySelectorAll('button');
    bSel.onclick = () => save({ effectTool: on ? null : k }).then(renderFx);
    bNow.onclick = () => api.cmd({ type: 'effect', kind: k, center: true });
    g.appendChild(d);
  }
}
$('fxNone').onclick = () => save({ effectTool: null }).then(renderFx);
$('fxClear').onclick = () => api.cmd({ type: 'clear-effects' });

function bindGeneral() {
  const bind = (id, key, kind = 'value', map = (v) => v) => {
    const el = $(id);
    if (kind === 'checked') el.checked = !!cfg[key]; else el.value = cfg[key];
    el.oninput = el.onchange = () => {
      const v = kind === 'checked' ? el.checked : map(el.value);
      save({ [key]: v }); showRanges();
    };
  };
  bind('gInches', 'monitorInches', 'value', Number);
  bind('gSize', 'sizeScale', 'value', Number);
  bind('gSpeed', 'speedScale', 'value', Number);
  bind('gFollow', 'followCursor', 'checked');
  bind('gFear', 'fear', 'checked');
  bind('gSound', 'sound', 'checked');
  bind('gBuzz', 'buzz', 'checked');
  bind('gSplat', 'splatSeconds', 'value', Number);
  bind('gFrom', 'spawnFrom');
  bind('gRain', 'rain', 'checked');
  bind('gMax', 'maxCreatures', 'value', Number);
  bind('gLogin', 'launchAtLogin', 'checked');
  bind('gBar', 'showBar', 'checked');
  bind('gAutoHide', 'barAutoHide', 'checked');
  bind('gFxKey', 'effectKey');
  bind('gOpenStart', 'openSettingsOnStart', 'checked');
  bind('aRembg', 'rembgPath');
  bind('aCmd', 'ai3dCommand');
  bind('aCwd', 'ai3dCwd');
  $('gStartAnt').value = (cfg.startupSpawn && cfg.startupSpawn.ant) || 0;
  $('gStartAnt').onchange = () => save({ startupSpawn: { ant: Math.max(0, +$('gStartAnt').value) } });
  showRanges();
}
function showRanges() { $('gSizeV').textContent = '×' + Number($('gSize').value).toFixed(1); $('gSpeedV').textContent = '×' + Number($('gSpeed').value).toFixed(1); }

async function renderKeys() {
  const st = await api.hotkeyStatus();
  const box = $('hkList'); box.innerHTML = '';
  for (const [k, label] of Object.entries(HK_LABEL)) {
    const row = document.createElement('div'); row.className = 'hk';
    const s = st[k] || 'off';
    const stText = { ok: 'đang dùng', busy: 'bị chiếm', invalid: 'sai', off: 'tắt' }[s];
    row.innerHTML = `<span>${label}</span><input type="text" readonly value="${cfg.hotkeys[k] || ''}"><span class="st-${s}">${stText}</span>`;
    const inp = row.querySelector('input');
    inp.onkeydown = (e) => {
      e.preventDefault();
      if (e.key === 'Backspace' || e.key === 'Delete') { inp.value = ''; }
      else {
        if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return;
        const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
        if (!mods.length) return;
        let key = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : e.key.length === 1 ? e.key.toUpperCase() : e.key;
        inp.value = [...mods, key].join('+');
      }
      save({ hotkeys: { [k]: inp.value } }).then(() => setTimeout(() => { renderKeys(); renderSpecies(); }, 150));
    };
    box.appendChild(row);
  }
}

// ---------- nhân vật tự tạo ----------
let pickedFile = null;
function updateKindUI() {
  const k = $('cKind').value;
  const isImg = k !== 'glb';
  $('rowBg').style.display = k === 'sprite' || k === 'inflate' ? '' : 'none';
  $('rowThick').style.display = k === 'inflate' ? '' : 'none';
  $('rowYaw').style.display = k === 'glb' || k === 'ai3d' ? '' : 'none';
  $('rowGait').style.display = k === 'sprite' ? 'none' : '';
  $('rowLegs').style.display = k === 'sprite' || k === 'inflate' ? '' : 'none';
  $('rowLegColor').style.display = $('rowLegs').style.display;
  $('fileHint').textContent = isImg ? 'Ảnh PNG/JPG. Góc nhìn từ trên: đầu con vật hướng lên trên ảnh.' : 'Model .glb/.gltf/.obj (nếu có animation “walk” sẽ tự chạy).';
}
$('cKind').onchange = () => {
  updateKindUI();
  if ($('cKind').value === 'ai3d') { $('cView').value = 'upright'; $('cLegs').value = '0'; }
};
let aiInfo = { triposr: false };
const MODEL_RE = /\.(glb|gltf|obj)$/i, IMG_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
function useFile(p) {
  if (!p) return;
  if (!MODEL_RE.test(p) && !IMG_RE.test(p)) { $('msg').textContent = 'Chỉ nhận ảnh PNG/JPG/WEBP hoặc model .glb/.gltf/.obj'; return; }
  pickedFile = p; $('cFile').textContent = p;
  const k = $('cKind');
  if (MODEL_RE.test(p)) k.value = 'glb';
  else if (k.value === 'glb') k.value = aiInfo.triposr ? 'ai3d' : 'inflate';
  k.onchange();
  const base = p.split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
  if (!$('cName').dataset.touched) $('cName').value = base;
  $('msg').textContent = 'Đã chọn file. Chỉnh thông số rồi bấm “Tạo nhân vật”.';
}
$('cName').oninput = () => { $('cName').dataset.touched = 1; };
async function pickFile() {
  const p = await api.openFile([{ name: 'Ảnh hoặc model 3D', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'glb', 'gltf', 'obj'] }]);
  useFile(p);
}
$('cPick').onclick = pickFile;
$('dzPick').onclick = (e) => { e.preventDefault(); pickFile(); };
// kéo thả file vào cửa sổ (ở bất kỳ tab nào cũng nhận, tự chuyển sang tab Nhân vật)
document.addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
document.addEventListener('drop', (e) => {
  e.preventDefault(); $('drop').classList.remove('over');
  const f = e.dataTransfer.files[0]; if (!f) return;
  showTab('custom'); useFile(api.pathForFile(f));
});
$('cCreate').onclick = async () => {
  const msg = $('msg');
  if (!pickedFile) { msg.textContent = 'Chưa chọn file.'; return; }
  const kind = $('cKind').value;
  $('cCreate').disabled = true;
  try {
    let res;
    if (kind === 'ai3d') {
      msg.textContent = 'Đang chạy AI ảnh→3D… (có thể mất vài phút)';
      res = await api.ai3d({ src: pickedFile });
    } else {
      msg.textContent = 'Đang nhập file…';
      res = await api.importCreature({ src: pickedFile, removeBg: (kind === 'sprite' || kind === 'inflate') && $('cBg').checked });
    }
    if (res.error) { msg.textContent = res.error; return; }
    const def = {
      id: Date.now().toString(36), name: $('cName').value || 'Nhân vật', kind: kind === 'ai3d' ? 'glb' : kind, file: res.file,
      view: $('cView').value, length: +$('cLen').value, speed: +$('cSpeed').value,
      legs: kind === 'sprite' || kind === 'inflate' ? +$('cLegs').value : 0, legColor: $('cLegColor').value,
      thickness: +$('cThick').value, yaw: +$('cYaw').value, fearful: $('cFear').checked, gait: $('cGait').value,
      splatColor: hexA($('cSplat').value, 0.8), rev: 0,
    };
    await save({ customCreatures: [...cfg.customCreatures, def] });
    msg.textContent = (res.note ? res.note + '\n' : '') + `Đã tạo “${def.name}”. Bấm Thả để xem.`;
    renderCustom();
    api.cmd({ type: 'spawn', species: 'custom:' + def.id, count: 1 });
  } finally { $('cCreate').disabled = false; }
};
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

const GAITS = [['auto', 'Tự động'], ['quad', '4 chân'], ['biped', '2 chân'], ['crawl', 'Trườn'], ['bounce', 'Nhún nhảy'], ['anim', 'Animation trong file'], ['none', 'Đứng yên']];
function renderCustom() {
  const box = $('customList'); box.innerHTML = '';
  if (!cfg.customCreatures.length) { box.innerHTML = '<p class="hint">Chưa có nhân vật nào.</p>'; return; }
  const KIND = { inflate: 'Ảnh→3D', sprite: 'Ảnh 2D', glb: 'Model 3D' };
  for (const c of cfg.customCreatures) {
    const d = document.createElement('div'); d.className = 'cl';
    const isImg = /\.(png|jpe?g|webp|gif|bmp)$/i.test(c.file);
    d.innerHTML = `${isImg ? `<img src="bugapp://app/${c.file}">` : '<img alt="">'}
      <div class="info"><b>${escapeHtml(c.name)}</b> <span class="pill">${KIND[c.kind] || c.kind}</span>
      <div class="hint">${c.length} mm · ${c.speed} mm/s · ${c.view === 'upright' ? 'đứng' : 'nhìn từ trên'}${c.legs ? ' · ' + c.legs + ' chân' : ''}</div></div>
      ${c.kind !== 'sprite' ? `<select class="gait" title="Kiểu chuyển động">${GAITS.map(([v, l]) => `<option value="${v}" ${(c.gait || 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      <input type="number" min="1" max="200" value="1" style="width:60px"> <button class="b p">Thả</button> <button class="b d">Xoá</button>`;
    const [btnSpawn, btnDel] = d.querySelectorAll('button');
    const gs = d.querySelector('select.gait');
    if (gs) gs.onchange = () => save({ customCreatures: cfg.customCreatures.map(x => x.id === c.id ? { ...x, gait: gs.value, rev: (x.rev || 0) + 1 } : x) })
      .then(() => { $('msg').textContent = 'Đã đổi kiểu chuyển động — thả con mới để thấy.'; });
    btnSpawn.onclick = () => api.cmd({ type: 'spawn', species: 'custom:' + c.id, count: +d.querySelector('input').value || 1 });
    btnDel.onclick = async () => {
      if (!confirm(`Xoá nhân vật “${c.name}”?`)) return;
      await save({ customCreatures: cfg.customCreatures.filter(x => x.id !== c.id) });
      api.deleteCreatureFile(c.file);
      renderCustom();
    };
    box.appendChild(d);
  }
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

async function renderStatus() {
  const st = await api.getState();
  $('status').textContent = [st.hidden ? 'đang ẩn' : 'đang chạy', st.paused && 'tạm dừng', cfg.followCursor && 'bò theo chuột'].filter(Boolean).join(' · ');
  $('btnFollow').classList.toggle('p', !!cfg.followCursor);
  $('btnPause').classList.toggle('p', !!st.paused);
}
$('btnFollow').onclick = () => save({ followCursor: !cfg.followCursor }).then(() => { $('gFollow').checked = cfg.followCursor; });
$('btnPause').onclick = () => { api.cmd({ type: 'toggle-pause' }); setTimeout(renderStatus, 100); };
$('btnHide').onclick = () => { api.cmd({ type: 'toggle-visible' }); setTimeout(renderStatus, 100); };
$('btnClear').onclick = () => api.cmd({ type: 'clear' });
$('btnQuit').onclick = () => api.cmd({ type: 'quit' });
$('aOpenData').onclick = () => api.openPath('data');

api.on('config', (c) => { cfg = c; $('gFollow').checked = !!c.followCursor; renderStatus(); renderFx(); });
api.on('hotkey-status', () => renderKeys());
api.on('cmd', () => setTimeout(renderStatus, 50));

(async () => {
  cfg = await api.getConfig();
  renderSpecies(); renderFx(); bindGeneral(); renderKeys(); renderCustom(); updateKindUI(); renderStatus();
  aiInfo = await api.ai3dInfo();
  $('aiStatus').innerHTML = aiInfo.triposr
    ? '✅ Đã cài <b>TripoSR</b> (' + (aiInfo.dir || '') + ') — chọn kiểu “Ảnh → 3D bằng AI” để dựng model 3D thật từ ảnh.'
    : (aiInfo.command ? '✅ Đã cấu hình lệnh AI ảnh→3D riêng.' : 'Chưa cài công cụ AI ảnh→3D — vẫn dùng được kiểu “thổi phồng”.');
  if (!$('aCmd').value) $('aCmd').placeholder = aiInfo.command || $('aCmd').placeholder;
})();
