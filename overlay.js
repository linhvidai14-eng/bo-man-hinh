// Vòng lặp mô phỏng trên cửa sổ phủ của 1 màn hình.
import { SPECIES, customSpecies, rand, clamp, TAU } from './species.js';
import { Creature, Drop, Leak } from './creature.js';
import { loadImage, keyImage } from './imgutil.js';
import { EFFECTS, Crack, Lines, DeadPixels, InkBleed, Glitch } from './effects.js';

const api = window.bugApi;
const cv = document.getElementById('c2d');
const ctx = cv.getContext('2d');
const c3d = document.getElementById('c3d');
const toastEl = document.getElementById('toast');

// ---------------- âm thanh (tổng hợp, không cần file) ----------------
const sound = {
  ac: null, buzzers: new Map(),
  ctx() { if (!this.ac) this.ac = new AudioContext(); return this.ac; },
  noise(dur) {
    const ac = this.ctx(); const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(); s.buffer = b; return s;
  },
  crunch(sizeMm) {
    if (!world.cfg.sound) return;
    const ac = this.ctx(), t = ac.currentTime;
    for (let k = 0; k < 2; k++) {
      const n = this.noise(0.03 + sizeMm * 0.004 + k * 0.03);
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = clamp(3800 - sizeMm * 70, 600, 4000) / (k + 1); f.Q.value = 0.8;
      const g = ac.createGain(); g.gain.value = clamp(0.15 + sizeMm * 0.02, 0.1, 0.9) / (k + 1);
      n.connect(f).connect(g).connect(ac.destination); n.start(t + k * 0.012);
    }
    // tiếng "bẹp" ướt
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.09);
    g.gain.setValueAtTime(clamp(sizeMm * 0.012, 0.03, 0.35), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.12);
  },
  glass() {
    if (!world.cfg.sound) return;
    const ac = this.ctx(), t = ac.currentTime;
    const n = this.noise(0.35); const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2200;
    const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    n.connect(f).connect(g).connect(ac.destination); n.start(t);
    for (let i = 0; i < 9; i++) { // tiếng lách tách của mảnh kính
      const o = ac.createOscillator(), og = ac.createGain(), tt = t + 0.02 + Math.random() * 0.4;
      o.type = 'triangle'; o.frequency.value = rand(2500, 7000);
      og.gain.setValueAtTime(0.06, tt); og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04);
      o.connect(og).connect(ac.destination); o.start(tt); o.stop(tt + 0.05);
    }
    const th = ac.createOscillator(), tg = ac.createGain(); // tiếng "cộp" va đập
    th.frequency.setValueAtTime(140, t); th.frequency.exponentialRampToValueAtTime(50, t + 0.12);
    tg.gain.setValueAtTime(0.5, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    th.connect(tg).connect(ac.destination); th.start(t); th.stop(t + 0.16);
  },
  splash(r) {
    if (!world.cfg.sound) return;
    const ac = this.ctx(), t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(350, t + 0.07);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.1);
    const n = this.noise(0.08); const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const g2 = ac.createGain(); g2.gain.value = 0.08; n.connect(f).connect(g2).connect(ac.destination); n.start(t);
  },
  chirp() { // dế gáy: vài hồi "ri ri" cao
    if (!world.cfg.sound) return;
    const ac = this.ctx(), t = ac.currentTime;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), tt = t + k * 0.22 + i * 0.028;
      o.frequency.value = 4600;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.035, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.02);
      o.connect(g).connect(ac.destination); o.start(tt); o.stop(tt + 0.022);
    }
  },
  buzzStart(c) {
    if (!world.cfg.buzz || !world.cfg.sound || this.buzzers.size >= 3 || this.buzzers.has(c)) return;
    const ac = this.ctx();
    const o = ac.createOscillator(); o.type = 'sawtooth'; const base = c.spec.buzzFreq || rand(170, 220); o.frequency.value = base;
    const lfo = ac.createOscillator(); lfo.frequency.value = rand(5, 9);
    const lg = ac.createGain(); lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = base * 3; f.Q.value = 1.2;
    const g = ac.createGain(); g.gain.value = 0;
    o.connect(f).connect(g).connect(ac.destination); o.start(); lfo.start();
    this.buzzers.set(c, { o, lfo, g, base });
  },
  buzzStop(c) {
    const b = this.buzzers.get(c); if (!b) return;
    const t = this.ac.currentTime; b.g.gain.setTargetAtTime(0, t, 0.05);
    b.o.stop(t + 0.3); b.lfo.stop(t + 0.3); this.buzzers.delete(c);
  },
  buzzUpdate() {
    for (const [c, b] of this.buzzers) {
      const dx = (c.x / world.w - 0.5);
      b.g.gain.setTargetAtTime(0.05 * c.alt * (0.6 + Math.min(1, c.speed / 900)), this.ac.currentTime, 0.05);
      b.o.frequency.setTargetAtTime(b.base + dx * 20 + c.speed * 0.02, this.ac.currentTime, 0.1);
    }
  },
};

// ---------------- thế giới ----------------
const world = {
  cfg: null, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ppm: 3.6,
  creatures: [], drops: [], leaks: [], effects: [], tool: null, mod: false,
  cursor: { x: -1e5, y: -1e5, inside: false, speed: 0, vx: 0, vy: 0, lt: performance.now() },
  paused: false, visible: true, sound, three: null, threePromise: null,
  customSpecs: new Map(), sprites: new Map(),
};
window.__world = world; // để debug
// Thả mỗi loài một nhóm ở giữa màn hình để kiểm tra hình dáng
window.__demo = () => {
  const keys = Object.keys(SPECIES);
  keys.forEach((k, i) => {
    const sp = SPECIES[k];
    for (let j = 0; j < 3; j++) {
      const c = new Creature(world, sp, k, world.w * (0.07 + (i % 9) * 0.108), world.h * (0.16 + Math.floor(i / 9) * 0.42 + j * 0.12), -Math.PI / 2 + j * 0.6);
      c.state = 'walk'; c.cruise = (sp.walk[0] + sp.walk[1]) / 2 || 100; c.timer = 99;
      if (j === 2) { c.state = 'pause'; c.timer = 99; c.squash(); }
      world.creatures.push(c);
    }
  });
  world.drops.push(new Drop(world, world.w * 0.88, world.h * 0.3, 3));
  world.drops.push(new Drop(world, world.w * 0.92, world.h * 0.35, 1.6));
  world.leaks.push(Object.assign(new Leak(world, world.w * 0.88, world.h * 0.7), { R: 40, Rmax: 41 }));
  world.cfg.fear = false; world.cfg.splatSeconds = 0;
  world.cfg.customCreatures.forEach(async (d, i) => {
    world.cfg.spawnFrom = 'random';
    await spawn('custom:' + d.id, 2);
    const list = world.creatures.filter(c => c.key === 'custom:' + d.id);
    list.forEach((c, j) => { c.x = world.w * (0.2 + i * 0.2); c.y = world.h * (0.78 + j * 0.12); c.h = -0.4; if (j === 1) c.squash(); });
  });
};

function howToPlace() { return { ctrl: 'Giữ Ctrl + bấm chuột', alt: 'Giữ Alt + bấm chuột', shift: 'Giữ Shift + bấm chuột' }[world.cfg.effectKey] || 'Bấm chuột'; }
function toolHint() { return howToPlace() + ' để đặt: ' + EFFECTS[world.tool] + (world.cfg.effectKey === 'none' || !world.cfg.effectKey ? '  ·  chuột phải hoặc Esc để thôi' : '  ·  Esc để thôi'); }
// đang ở trạng thái "bấm là đặt hiệu ứng"
function aiming() {
  const c = world.cursor;
  return !!world.tool && c.inside && !c.ui && ((world.cfg.effectKey || 'none') === 'none' || world.mod);
}
function computeScale() {
  const c = world.cfg;
  const dpr = devicePixelRatio;
  const diagPx = Math.hypot(screen.width * dpr, screen.height * dpr); // điểm ảnh vật lý
  const ppmPhysical = diagPx / (c.monitorInches * 25.4);
  world.ppm = ppmPhysical / dpr * c.sizeScale;
}
function resize() {
  world.w = innerWidth; world.h = innerHeight; world.dpr = devicePixelRatio;
  cv.width = Math.round(world.w * world.dpr); cv.height = Math.round(world.h * world.dpr);
  c3d.width = cv.width; c3d.height = cv.height;
  if (world.three) world.three.resize(world.w, world.h, world.dpr);
  if (world.cfg) computeScale();
}
addEventListener('resize', resize);

function toast(msg) {
  toastEl.textContent = msg; toastEl.style.opacity = 1;
  clearTimeout(toast.t); toast.t = setTimeout(() => (toastEl.style.opacity = 0), Math.max(1800, msg.length * 55));
}

async function ensureThree() {
  if (world.three) return world.three;
  if (!world.threePromise) world.threePromise = import('./three-layer.js').then(m => {
    world.three = new m.ThreeLayer(c3d); world.three.resize(world.w, world.h, world.dpr); return world.three;
  });
  return world.threePromise;
}

async function getSprite(def) {
  const key = def.id + ':' + (def.rev || 0);
  if (!world.sprites.has(key)) {
    world.sprites.set(key, loadImage('bugapp://app/' + def.file).then(keyImage).catch(e => { toast(e.message); return null; }));
  }
  return world.sprites.get(key);
}

function specFor(key) {
  if (SPECIES[key]) return SPECIES[key];
  if (!key.startsWith('custom:')) return null;
  const def = world.cfg.customCreatures.find(c => c.id === key.slice(7));
  if (!def) return null;
  const sp = customSpecies(def);
  if (def.kind === 'sprite') {
    getSprite(def).then(img => {
      if (!img) return;
      sp.img = img; sp.widthRatio = img.width / img.height * 0.9;
    });
    sp.draw = (ctx, c) => {
      if (!sp.img) return;
      const L = sp.length, w = L * sp.img.width / sp.img.height;
      if (def.view === 'upright') {
        ctx.rotate(-c.h);
        const flip = Math.cos(c.h) < 0 ? -1 : 1;
        const waddle = c.speed > 1 ? Math.sin(c.t * 9) * 0.1 : 0;
        ctx.rotate(waddle);
        ctx.scale(flip, c.dead ? 0.15 : 1);
        ctx.drawImage(sp.img, -w / 2, -L / 2, w, L);
      } else {
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(sp.img, -w / 2, -L / 2, w, L);
      }
    };
  }
  return sp;
}

function spawnPoint(spec, i, n, base) {
  const W = world, mode = W.cfg.spawnFrom, m = spec.length * W.ppm;
  if (mode === 'cursor' && W.cursor.inside) {
    const a = rand(0, TAU), d = rand(5, 30) * W.ppm;
    return [W.cursor.x + Math.cos(a) * d, W.cursor.y + Math.sin(a) * d, rand(0, TAU)];
  }
  if (mode === 'random') return [rand(0.05, 0.95) * W.w, rand(0.05, 0.95) * W.h, rand(0, TAU)];
  // từ mép màn hình bò vào; cả đàn xếp hàng nối đuôi nhau
  const [x, y, h] = base;
  const back = i * spec.length * W.ppm * rand(1.6, 3.2);
  return [x - Math.cos(h) * back + rand(-1, 1) * m * 0.6, y - Math.sin(h) * back + rand(-1, 1) * m * 0.6, h + rand(-0.25, 0.25)];
}
function edgeBase(spec) {
  const W = world, m = spec.length * W.ppm;
  const e = Math.floor(Math.random() * 4);
  const p = rand(0.1, 0.9);
  if (e === 0) return [p * W.w, -m, Math.PI / 2 + rand(-0.6, 0.6)];
  if (e === 1) return [W.w + m, p * W.h, Math.PI + rand(-0.6, 0.6)];
  if (e === 2) return [p * W.w, W.h + m, -Math.PI / 2 + rand(-0.6, 0.6)];
  return [-m, p * W.h, rand(-0.6, 0.6)];
}

async function spawn(key, count = 1, scale) {
  const W = world;
  if (key === 'drop' || key === 'leak') {
    for (let i = 0; i < count; i++) {
      const near = W.cfg.spawnFrom === 'cursor' && W.cursor.inside;
      const x = near ? W.cursor.x + rand(-40, 40) : rand(0.05, 0.95) * W.w;
      const y = near ? W.cursor.y + rand(-40, 40) : rand(0.05, 0.8) * W.h;
      if (key === 'drop') W.drops.push(new Drop(W, x, y, rand(1.4, 3.6)));
      else W.leaks.push(new Leak(W, x, y));
    }
    return;
  }
  const spec = specFor(key);
  if (!spec) return toast('Không tìm thấy loài: ' + key);
  const room = W.cfg.maxCreatures - W.creatures.filter(c => !c.dead).length;
  count = Math.min(count, room);
  if (count <= 0) return toast('Đã đạt giới hạn số con');
  const base = edgeBase(spec);
  for (let i = 0; i < count; i++) {
    const [x, y, h] = spawnPoint(spec, i, count, base);
    const c = new Creature(W, spec, key, x, y, h);
    c.setScale(scale || (W.cfg.spawnSize || {})[key] || 1);
    if (W.cfg.spawnFrom === 'edge') { c.state = 'walk'; c.cruise = Math.max(c.cruise, spec.walk[1] * 0.8 || spec.run * 0.5); c.timer = rand(1.5, 3); }
    W.creatures.push(c);
    if (spec.three) {
      const three = await ensureThree();
      three.attach(c, spec.custom).catch(e => toast('Lỗi model 3D: ' + e.message));
    }
  }
}

function placeEffect(kind, x, y) {
  const W = world;
  if (x == null) { x = W.cursor.inside ? W.cursor.x : W.w / 2; y = W.cursor.inside ? W.cursor.y : W.h / 2; }
  if (kind === 'leak') W.leaks.push(new Leak(W, x, y));
  else if (kind === 'crack') { W.effects.push(new Crack(W, x, y)); sound.glass(); }
  else if (kind === 'hlines') W.effects.push(new Lines(W, x, y, false));
  else if (kind === 'vlines') W.effects.push(new Lines(W, x, y, true));
  else if (kind === 'pixels') W.effects.push(new DeadPixels(W, x, y));
  else if (kind === 'ink') W.effects.push(new InkBleed(W, x, y));
  else if (kind === 'glitch') W.effects.push(new Glitch(W, x, y));
}
window.__placeEffect = placeEffect;

function removeCreature(c) { c.removed = true; if (world.three) world.three.detach(c); sound.buzzStop(c); }
function clearAll() {
  for (const c of world.creatures) removeCreature(c);
  world.creatures = []; world.drops = []; world.leaks = []; world.effects = [];
}

// ---------------- chuột: kéo / đập ----------------
let ignoring = true;
let press = null;   // {target, x, y, t, moved, ox, oy}
let hoverTarget = null;

function pick(x, y) {
  let best = null, bd = Infinity;
  for (let i = world.creatures.length - 1; i >= 0; i--) {
    const c = world.creatures[i];
    if (c.dead) continue;
    const d = c.hits(x, y);
    if (d < bd) { best = c; bd = d; }
  }
  if (best) return best;
  for (const d of world.drops) if (Math.hypot(d.x - x, d.y - y) < d.hitRadius()) return d;
  return null;
}
function setIgnore(v) { if (v !== ignoring) { ignoring = v; api.setIgnore(v); } }
function updateHover() {
  if (press || !world.visible) return;
  if (aiming()) { setIgnore(false); document.body.className = 'aim'; return; }
  if (world.tool && world.cursor.ui) { setIgnore(true); document.body.className = ''; return; }
  hoverTarget = world.cursor.inside ? pick(world.cursor.x, world.cursor.y) : null;
  setIgnore(!hoverTarget);
  document.body.className = hoverTarget ? 'grab' : '';
}

api.on('cursor', (p) => {
  if (world.testing) return; // selftest tự điều khiển con trỏ, bỏ qua chuột thật
  const cur = world.cursor, now = performance.now();
  const dt = Math.max(1, now - cur.lt) / 1000;
  if (cur.inside && p.inside) {
    const vx = (p.x - cur.x) / dt, vy = (p.y - cur.y) / dt;
    cur.vx = cur.vx * 0.6 + vx * 0.4; cur.vy = cur.vy * 0.6 + vy * 0.4;
    cur.speed = Math.hypot(cur.vx, cur.vy) / world.ppm;
  } else { cur.vx = cur.vy = 0; cur.speed = 0; }
  cur.x = p.x; cur.y = p.y; cur.inside = p.inside; cur.ui = p.ui; cur.lt = now;
  if (press) movePress(p.x, p.y);
});

addEventListener('mousedown', (e) => {
  if (world.tool) {
    const key = world.cfg.effectKey || 'none';
    if (e.button === 2 && key === 'none') { api.setConfig({ effectTool: null }); return; }
    if (e.button === 0 && (key === 'none' || world.mod || e[key + 'Key'])) { placeEffect(world.tool, e.clientX, e.clientY); return; }
  }
  if (e.button !== 0) return;
  const t = pick(e.clientX, e.clientY) || hoverTarget;
  if (!t) return setIgnore(true);
  press = { target: t, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, ox: t.x - e.clientX, oy: t.y - e.clientY };
});
addEventListener('mousemove', (e) => {
  if (press) movePress(e.clientX, e.clientY);
});
function movePress(x, y) {
  const t = press.target;
  if (!press.moved && Math.hypot(x - press.x, y - press.y) > 4) {
    press.moved = true;
    if (t instanceof Creature) { t.state = 'dragged'; t.alt = 0; sound.buzzStop(t); }
    else t.held = true;
    document.body.className = 'grabbing';
  }
  if (press.moved) { t.x = x + press.ox; t.y = y + press.oy; }
}
addEventListener('mouseup', (e) => {
  if (!press) return;
  const t = press.target;
  if (!press.moved) {
    // đập: trúng con nào trong vùng lòng bàn tay thì bẹp con đó
    if (t instanceof Drop) t.splash();
    else {
      const R = 3 * world.ppm;
      for (const c of world.creatures) if (!c.dead && !c.spec.worm && Math.hypot(c.x - e.clientX, c.y - e.clientY) < c.hitRadius() + R * 0.3) c.squash();
      t.squash();
    }
  } else if (t instanceof Creature) {
    const cur = world.cursor;
    t.vx = clamp(cur.vx, -3000, 3000); t.vy = clamp(cur.vy, -3000, 3000);
    t.turnVel = rand(-8, 8) * Math.min(1, Math.hypot(t.vx, t.vy) / 800);
    t.state = 'thrown';
  } else { t.held = false; t.sliding = true; }
  press = null;
  updateHover();
});
addEventListener('contextmenu', (e) => e.preventDefault());
// lăn chuột trên một con: đổi cỡ riêng con đó
addEventListener('wheel', (e) => {
  const t = pick(e.clientX, e.clientY);
  if (!(t instanceof Creature)) return;
  t.setScale(t.scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
  toast(t.spec.name + ': ' + Math.round(t.scale * 100) + '%');
});

// ---------------- danh sách con vật (cho trang Cài đặt) ----------------
const DISPLAY = new URLSearchParams(location.search).get('display');
window.__list = () => world.creatures.filter(c => !c.removed && !c.dead).map(c => ({ d: DISPLAY, id: c.id, key: c.key, name: c.spec.name, scale: Math.round(c.scale * 100) / 100 }));
// op: { all } | { key } | { d, id }  +  { scale } | { remove } | { highlight }
function creatureOp(op) {
  if (op.d != null && op.d !== DISPLAY) return;
  const list = world.creatures.filter(c => !c.dead && (op.all || (op.key && c.key === op.key) || c.id === op.id));
  for (const c of list) {
    if (op.remove) removeCreature(c);
    else if (op.highlight) c.hl = performance.now() + 900;
    else if (op.scale) c.setScale(op.scale);
  }
  if (op.remove) world.creatures = world.creatures.filter(c => !c.removed);
}

// ---------------- lệnh từ main ----------------
api.on('cmd', (c) => {
  if (c.type === 'spawn') spawn(c.species, c.count || 1, c.scale);
  else if (c.type === 'creature-op') creatureOp(c);
  else if (c.type === 'clear') clearAll();
  else if (c.type === 'clear-effects') { world.effects = []; world.leaks = []; }
  else if (c.type === 'mod') { world.mod = c.down; updateHover(); }
  else if (c.type === 'toast') toast(c.msg);
  else if (c.type === 'effect') c.center ? placeEffect(c.kind, world.w * rand(0.3, 0.7), world.h * rand(0.3, 0.6)) : placeEffect(c.kind, c.x, c.y);
  else if (c.type === 'pause') { world.paused = c.value; toast(c.value ? 'Tạm dừng' : 'Tiếp tục'); }
  else if (c.type === 'visible') { world.visible = c.value; if (!c.value) setIgnore(true); }
});
api.on('config', (cfg) => {
  const followChanged = world.cfg && world.cfg.followCursor !== cfg.followCursor;
  const sizeChanged = world.cfg && (world.cfg.sizeScale !== cfg.sizeScale || world.cfg.monitorInches !== cfg.monitorInches);
  const keyChanged = world.cfg && world.cfg.effectKey !== cfg.effectKey;
  world.cfg = cfg; computeScale();
  if (sizeChanged) for (const c of world.creatures) if (!c.dead) c.setScale(c.scale);
  if ((cfg.effectTool || null) !== world.tool || (keyChanged && cfg.effectTool)) {
    world.tool = cfg.effectTool || null;
    toast(world.tool ? toolHint() : 'Đã thôi đặt hiệu ứng');
    updateHover();
  }
  if (followChanged) toast(cfg.followCursor ? 'Bò theo con trỏ: BẬT' : 'Bò theo con trỏ: TẮT');
});

// ---------------- vòng lặp ----------------
let last = performance.now();
let rainT = 2;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const W = world;
  if (!W.paused && W.visible) {
    for (const c of W.creatures) c.update(dt);
    for (const d of W.drops) d.update(dt);
    for (const l of W.leaks) l.update(dt);
    for (const f of W.effects) f.update(dt);
    // gộp giọt nước chạm nhau
    const ds = W.drops;
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const a = ds[i], b = ds[j]; if (a.dead || b.dead) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * W.ppm * 0.85) {
        const [big, small] = a.r >= b.r ? [a, b] : [b, a];
        big.r = Math.cbrt(big.r ** 3 + small.r ** 3); small.dead = true;
        if (small.held) { big.held = true; if (press && press.target === small) press.target = big; }
      }
    }
    W.drops = ds.filter(d => !d.dead);
    if (W.cfg.splatSeconds > 0) {
      W.creatures = W.creatures.filter(c => { if (c.dead && c.deadAge > W.cfg.splatSeconds + 2) { removeCreature(c); return false; } return true; });
    }
    if (W.cfg.rain && (rainT -= dt) < 0) { rainT = rand(0.8, 3.5); W.drops.push(new Drop(W, rand(0.03, 0.97) * W.w, rand(0.02, 0.6) * W.h, rand(0.6, 2.6))); }
    if (sound.ac) sound.buzzUpdate();
  }
  // vẽ
  ctx.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
  ctx.clearRect(0, 0, W.w, W.h);
  if (W.visible) {
    // Windows cho chuột đi xuyên qua điểm ảnh trong suốt hoàn toàn -> phủ một lớp gần như vô hình khi đang đặt hiệu ứng
    if (aiming()) { ctx.fillStyle = 'rgba(0,0,0,0.012)'; ctx.fillRect(0, 0, W.w, W.h); }
    // hỏng LCD (dưới lớp kính) -> vết nứt kính -> giọt nước -> côn trùng bò trên kính
    for (const l of W.leaks) l.draw(ctx);
    for (const f of W.effects) if (f.kind !== 'crack') f.draw(ctx);
    for (const f of W.effects) if (f.kind === 'crack') f.draw(ctx);
    for (const d of W.drops) d.draw(ctx);
    for (const c of W.creatures) if (c.dead) c.draw(ctx);
    for (const c of W.creatures) if (!c.dead && c.alt < 0.05) c.draw(ctx);
    for (const c of W.creatures) if (!c.dead && c.alt >= 0.05) c.draw(ctx);
    for (const c of W.creatures) if (c.hl > now) { // khoanh con đang được chỉ trong danh sách
      ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(18, c.pxLen * 0.75), 0, TAU); ctx.stroke();
    }
  }
  if (W.three) W.three.render(W.paused ? 0 : dt, W.ppm);
  if (!press) { if ((frame.n = (frame.n || 0) + 1) % 3 === 0) updateHover(); }
  requestAnimationFrame(frame);
}

// ---------------- khởi động ----------------
(async () => {
  world.cfg = await api.getConfig();
  world.tool = world.cfg.effectTool || null;
  const st = await api.getState();
  world.paused = st.paused; world.visible = !st.hidden;
  resize();
  // chỉ màn hình chính thả sẵn ban đầu
  const params = new URLSearchParams(location.search);
  if (screenLeft === 0 && screenTop === 0) {
    for (const [k, n] of Object.entries(world.cfg.startupSpawn || {})) if (n > 0) spawn(k, n);
  }
  requestAnimationFrame(frame);
  void params;
})();
