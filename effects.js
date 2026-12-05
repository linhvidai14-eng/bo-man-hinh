// Hiệu ứng hỏng màn hình: kính vỡ, sọc ngang/dọc, điểm chết, mực LCD tràn, nhiễu glitch.
// Phần tĩnh được vẽ sẵn ra canvas phụ, mỗi khung hình chỉ dán lại nên rất nhẹ.
import { rand, clamp, TAU } from './species.js';

export const EFFECTS = {
  crack: 'Màn hình vỡ (kính nứt)',
  hlines: 'Sọc ngang',
  vlines: 'Sọc dọc',
  leak: 'Vệt loang nước trong màn',
  ink: 'Mực LCD tràn (mảng đen)',
  pixels: 'Điểm chết / kẹt màu',
  glitch: 'Nhiễu chớp (glitch)',
};

const LINE_COLORS = ['#ff00ff', '#00ffff', '#ffff00', '#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000', '#ff80ff', '#80ff80'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function offscreen(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr));
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, x];
}

// ================= Kính vỡ =================
export class Crack {
  constructor(world, x, y, opts = {}) {
    this.world = world; this.kind = 'crack'; this.x = x; this.y = y;
    const ppm = world.ppm;
    this.R = rand(60, 170) * ppm * (opts.scale || 1);
    this.build();
    if (opts.lcd !== false && Math.random() < 0.75) {
      // vết va đập thường làm hỏng cả tấm LCD bên dưới
      world.effects.push(new InkBleed(world, x + rand(-6, 6) * ppm, y + rand(-6, 6) * ppm, { max: rand(6, 30), grow: rand(0.4, 2), lines: Math.random() < 0.7 }));
    }
  }
  build() {
    const R = this.R, ppm = this.world.ppm, dpr = this.world.dpr;
    const W = this.world;
    const [cv, g] = offscreen(W.w, W.h, dpr);
    this.cv = cv;
    g.translate(this.x, this.y);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const radials = [];
    const n = Math.floor(rand(11, 20));
    const walk = (x, y, ang, len, depth, out) => {
      const pts = [[x, y]];
      let d = 0;
      while (d < len) {
        const step = rand(2, 7) * ppm;
        ang += rand(-0.22, 0.22);
        x += Math.cos(ang) * step; y += Math.sin(ang) * step; d += step;
        pts.push([x, y]);
        if (depth < 2 && Math.random() < 0.09) walk(x, y, ang + rand(0.35, 0.9) * (Math.random() < 0.5 ? -1 : 1), (len - d) * rand(0.3, 0.7), depth + 1, out);
      }
      out.push({ pts, depth });
      return pts;
    };
    const lines = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rand(-0.25, 0.25);
      const pts = walk(Math.cos(a) * 2, Math.sin(a) * 2, a, R * rand(0.45, 1.25), 0, lines);
      radials.push(pts);
    }
    // vài vết nứt dài chạy xa, có khi tới tận mép màn hình
    const runners = Math.floor(rand(1, 5));
    for (let i = 0; i < runners; i++) walk(0, 0, rand(0, TAU), R * rand(1.6, 4.5), 1, lines);
    // vòng nứt đồng tâm nối các tia (hình mạng nhện)
    const rings = Math.floor(rand(2, 5));
    for (let k = 1; k <= rings; k++) {
      const rr = R * k / (rings + 1.5) * rand(0.8, 1.1);
      for (let i = 0; i < radials.length; i++) {
        if (Math.random() > 0.62) continue;
        const A = radials[i], B = radials[(i + 1) % radials.length];
        const pa = A.find(p => Math.hypot(p[0], p[1]) >= rr), pb = B.find(p => Math.hypot(p[0], p[1]) >= rr * rand(0.85, 1.15));
        if (!pa || !pb) continue;
        const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
        const bow = rand(0.0, 0.18);
        lines.push({ pts: [pa, [mx * (1 + bow) + rand(-2, 2), my * (1 + bow) + rand(-2, 2)], pb], depth: 1, ring: true });
        // mảnh kính hơi lệch sáng/tối
        if (Math.random() < 0.35) {
          const ia = A.indexOf(pa), ib = B.indexOf(pb);
          g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
          g.beginPath(); g.moveTo(0, 0);
          for (let j = 0; j <= ia; j++) g.lineTo(A[j][0], A[j][1]);
          for (let j = ib; j >= 0; j--) g.lineTo(B[j][0], B[j][1]);
          g.closePath(); g.fill();
        }
      }
    }
    // vẽ đường nứt: viền tối + ánh sáng mép kính lệch một chút
    for (const pass of [0, 1]) {
      for (const l of lines) {
        const w = l.depth === 0 ? 1.7 : 1.1;
        g.beginPath();
        l.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        const far = Math.hypot(l.pts[l.pts.length - 1][0], l.pts[l.pts.length - 1][1]) / R;
        const a = clamp(1.1 - far * 0.35, 0.45, 1);
        if (pass === 0) { g.strokeStyle = `rgba(10,10,12,${0.8 * a})`; g.lineWidth = w; }
        else { g.save(); g.translate(-0.8, -0.8); g.strokeStyle = `rgba(255,255,255,${0.85 * a})`; g.lineWidth = w * 0.65; }
        g.stroke();
        if (pass === 1) g.restore();
      }
    }
    // tâm va đập: kính vụn
    const core = rand(3, 7) * ppm;
    const cg = g.createRadialGradient(0, 0, 0, 0, 0, core * 1.4);
    cg.addColorStop(0, 'rgba(255,255,255,0.55)'); cg.addColorStop(0.5, 'rgba(220,225,230,0.25)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, core * 1.4, 0, TAU); g.fill();
    for (let i = 0; i < 70; i++) {
      const a = rand(0, TAU), r0 = rand(0, core), r1 = r0 + rand(1, 4) * ppm;
      g.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)';
      g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + rand(-0.4, 0.4)) * r1, Math.sin(a + rand(-0.4, 0.4)) * r1); g.stroke();
    }
  }
  update() {}
  draw(ctx) { ctx.drawImage(this.cv, 0, 0, this.world.w, this.world.h); }
}

// ================= Sọc ngang / dọc =================
export class Lines {
  constructor(world, x, y, vertical) {
    this.world = world; this.kind = vertical ? 'vlines' : 'hlines'; this.vertical = vertical;
    this.x = x; this.y = y; this.t = 0;
    const len = vertical ? world.h : world.w;
    const n = Math.floor(rand(1, 7));
    const band = rand(2, 40);
    this.items = [];
    for (let i = 0; i < n; i++) {
      const full = Math.random() < 0.75;
      const a = full ? 0 : rand(0, len * 0.6), b = full ? len : a + rand(len * 0.2, len);
      this.items.push({
        off: rand(-band, band), w: Math.random() < 0.7 ? 1 : Math.floor(rand(2, 4)), col: pick(LINE_COLORS),
        a, b: Math.min(b, len), flick: Math.random() < 0.3 ? rand(4, 30) : 0, alpha: 1,
      });
    }
    // dải nhiễu điểm ảnh rộng
    if (Math.random() < 0.3) this.noise = { off: rand(-band, band), w: Math.floor(rand(6, 30)), seed: Math.random() };
    this.buildNoise();
  }
  buildNoise() {
    if (!this.noise) return;
    const W = this.world, len = this.vertical ? W.h : W.w;
    const dpr = W.dpr;
    const cw = this.vertical ? this.noise.w : len, ch = this.vertical ? len : this.noise.w;
    const c = document.createElement('canvas'); c.width = Math.ceil(cw * dpr); c.height = Math.ceil(ch * dpr);
    const g = c.getContext('2d'); const id = g.createImageData(c.width, c.height);
    const d = id.data;
    const cols = [[255, 0, 255], [0, 255, 255], [255, 255, 0], [255, 255, 255], [0, 0, 0], [0, 255, 0]];
    for (let i = 0; i < c.width * c.height; i++) {
      // sọc lặp theo chu kỳ điểm ảnh như lỗi đường tín hiệu
      const x = i % c.width, y = (i / c.width) | 0;
      const k = this.vertical ? x : y;
      const col = cols[(k + ((this.vertical ? y : x) >> 3) % 2) % cols.length];
      d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 200;
    }
    g.putImageData(id, 0, 0);
    this.noiseCv = c;
  }
  update(dt) {
    this.t += dt;
    for (const it of this.items) if (it.flick) it.alpha = Math.random() < it.flick * dt ? rand(0, 0.4) : Math.min(1, it.alpha + dt * 8);
  }
  draw(ctx) {
    const dpr = this.world.dpr;
    for (const it of this.items) {
      ctx.globalAlpha = it.alpha; ctx.fillStyle = it.col;
      const w = it.w / dpr;
      if (this.vertical) ctx.fillRect(Math.round((this.x + it.off) * dpr) / dpr, it.a, w, it.b - it.a);
      else ctx.fillRect(it.a, Math.round((this.y + it.off) * dpr) / dpr, it.b - it.a, w);
    }
    ctx.globalAlpha = 1;
    if (this.noiseCv) {
      const n = this.noise;
      if (this.vertical) ctx.drawImage(this.noiseCv, this.x + n.off, 0, n.w, this.world.h);
      else ctx.drawImage(this.noiseCv, 0, this.y + n.off, this.world.w, n.w);
    }
  }
}

// ================= Điểm chết / kẹt màu =================
export class DeadPixels {
  constructor(world, x, y) {
    this.world = world; this.kind = 'pixels'; this.x = x; this.y = y;
    const n = Math.floor(rand(1, 14));
    const spread = rand(2, 25);
    this.px = Array.from({ length: n }, () => ({
      dx: n === 1 ? 0 : rand(-spread, spread), dy: n === 1 ? 0 : rand(-spread, spread),
      col: pick(['#000', '#000', '#000', '#fff', '#f00', '#0f0', '#00f']), s: Math.random() < 0.8 ? 1 : 2,
    }));
  }
  update() {}
  draw(ctx) {
    const dpr = this.world.dpr;
    for (const p of this.px) {
      ctx.fillStyle = p.col;
      ctx.fillRect(Math.round((this.x + p.dx) * dpr) / dpr, Math.round((this.y + p.dy) * dpr) / dpr, p.s / dpr, p.s / dpr);
    }
  }
}

// ================= Mực LCD tràn =================
export class InkBleed {
  constructor(world, x, y, o = {}) {
    this.world = world; this.kind = 'ink'; this.x = x; this.y = y;
    this.R = 0.3; this.max = o.max || rand(10, 45); this.grow = o.grow || rand(0.8, 3); this.t = 0;
    // mép răng cưa: nhiều hoạ âm + vài gai nhọn loang ra
    this.h = Array.from({ length: 34 }, (_, i) => ({ k: i + 2, a: rand(0.02, 0.16) / Math.pow(i + 1, 0.75), p: rand(0, TAU) }));
    this.spikes = Array.from({ length: Math.floor(rand(3, 9)) }, () => ({ a: rand(0, TAU), w: rand(0.04, 0.15), len: rand(0.3, 1.4) }));
    this.lines = [];
    if (o.lines !== false) {
      const n = Math.floor(rand(1, 5));
      for (let i = 0; i < n; i++) this.lines.push({ dx: rand(-1, 1), col: pick(LINE_COLORS), w: Math.random() < 0.6 ? 1 : 2, up: Math.random() < 0.8, down: Math.random() < 0.8 });
    }
  }
  rAt(a) {
    let f = 1;
    for (const q of this.h) f += q.a * Math.sin(q.k * a + q.p);
    for (const s of this.spikes) { const d = Math.abs(Math.atan2(Math.sin(a - s.a), Math.cos(a - s.a))); if (d < s.w) f += s.len * (1 - d / s.w) ** 2; }
    return this.R * Math.max(0.2, f);
  }
  update(dt) { this.t += dt; if (this.R < this.max) this.R += this.grow * dt * (1 - this.R / this.max * 0.9); }
  draw(ctx) {
    const W = this.world, ppm = W.ppm, dpr = W.dpr, R = this.R * ppm;
    for (const l of this.lines) {
      ctx.fillStyle = l.col;
      const x = Math.round((this.x + l.dx * R * 0.7) * dpr) / dpr;
      if (l.up) ctx.fillRect(x, 0, l.w / dpr, this.y);
      if (l.down) ctx.fillRect(x, this.y, l.w / dpr, W.h - this.y);
    }
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.beginPath();
    for (let i = 0; i <= 360; i++) { const a = i / 360 * TAU, r = this.rAt(a) * ppm; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0); }
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.3);
    g.addColorStop(0, 'rgba(0,0,0,0.98)'); g.addColorStop(0.7, 'rgba(4,2,10,0.96)'); g.addColorStop(0.92, 'rgba(25,10,45,0.75)'); g.addColorStop(1, 'rgba(60,30,90,0.2)');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  }
}

// ================= Nhiễu chớp =================
export class Glitch {
  constructor(world, x, y) {
    this.world = world; this.kind = 'glitch'; this.x = x; this.y = y;
    this.w = rand(180, 520); this.h = rand(50, 220); this.next = rand(0.2, 1.5); this.on = 0; this.bars = [];
  }
  update(dt) {
    this.next -= dt;
    if (this.on > 0) this.on -= dt;
    if (this.next <= 0) {
      this.on = rand(0.04, 0.22); this.next = rand(0.3, 2.5);
      const n = Math.floor(rand(2, 9));
      this.bars = Array.from({ length: n }, () => ({
        y: rand(-0.5, 0.5) * this.h, h: rand(1, 14), x: rand(-0.6, 0.4) * this.w, w: rand(0.2, 1) * this.w,
        col: Math.random() < 0.5 ? pick(LINE_COLORS) : `rgba(${rand(0, 255) | 0},${rand(0, 255) | 0},${rand(0, 255) | 0},0.85)`,
      }));
    }
  }
  draw(ctx) {
    if (this.on <= 0) return;
    for (const b of this.bars) {
      ctx.fillStyle = b.col; ctx.globalAlpha = rand(0.5, 1);
      ctx.fillRect(this.x + b.x, this.y + b.y, b.w, b.h);
    }
    ctx.globalAlpha = 1;
  }
}
