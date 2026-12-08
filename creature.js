// Mô phỏng hành vi + chân + vẽ cho từng con vật, giọt nước, vệt nước loang.
import { LAYOUT, gaitGroup, rand, clamp, TAU } from './species.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const LIGHT = [-0.55, -0.8]; // ánh sáng từ góc trên-trái màn hình

export class Creature {
  static nextId = 0;
  constructor(world, spec, key, x, y, h) {
    this.world = world; this.spec = spec; this.key = key;
    this.scale = 1; this.id = ++Creature.nextId; this.travel = 0; this.trail = null; // scale: cỡ riêng của con này
    this.x = x; this.y = y; this.h = h;
    this.speed = 0; this.tgt = 0; this.turnVel = 0;
    this.state = 'walk'; this.timer = rand(...spec.walkTime);
    this.cruise = this.pickCruise();
    this.t = Math.random() * 100; this.seed = Math.random();
    this.alt = 0; this.dead = false; this.deadAge = 0;
    this.vx = 0; this.vy = 0;
    const fr = Math.min(spec.length, 12) * rand(1.5, 5) + 6; // con to không đứng quá xa con trỏ
    const fa = rand(0, TAU);
    this.followOff = [Math.cos(fa) * fr, Math.sin(fa) * fr];
    this.legs = spec.layout ? LAYOUT[spec.layout].map(l => ({ ...l, g: gaitGroup(l), fx: 0, fy: 0, sx: 0, sy: 0, swing: false, st: 0, sd: 0.05 })) : [];
    this.resetLegs();
  }

  pickCruise() { const s = this.spec; return s.burst ? rand(...s.burst) : rand(...s.walk); }
  get L() { return this.spec.length; }
  // mẫu màu: theo lựa chọn trong cài đặt, hoặc ngẫu nhiên cố định cho từng con
  get col() {
    const v = this.spec.variants; if (!v) return null;
    let i = (this.world.cfg.variants || {})[this.key];
    if (i == null || i < 0 || i >= v.length) i = Math.floor(this.seed * v.length) % v.length;
    return v[i];
  }
  get ppm() { return this.world.ppm * this.scale; } // điểm ảnh / mm của riêng con này
  get pxLen() { return this.spec.length * this.ppm; }
  setScale(v) {
    this.scale = clamp(v, 0.25, 8);
    this.trail = null;
    if (!this.dead) this.resetLegs();
  }
  // ---------- thân dài (rết): lưu vệt đầu đã đi để các đốt bò theo ----------
  initTrail() {
    const L = this.pxLen * 1.1;
    this.trail = [];
    for (let d = 0; d <= L; d += 3) this.trail.push([this.x - Math.cos(this.h) * d, this.y - Math.sin(this.h) * d]);
  }
  updateTrail() {
    if (!this.trail) this.initTrail();
    const head = this.trail[0], d = Math.hypot(this.x - head[0], this.y - head[1]);
    if (d < 2.5) return;
    this.travel += d;
    this.trail.unshift([this.x, this.y]);
    let len = 0;
    for (let i = 1; i < this.trail.length; i++) {
      len += Math.hypot(this.trail[i][0] - this.trail[i - 1][0], this.trail[i][1] - this.trail[i - 1][1]);
      if (len > this.pxLen * 1.15) { this.trail.length = i + 1; break; }
    }
  }
  // n điểm cách đều "gap" px dọc theo vệt: [x, y, hướng]
  segments(n, gap) {
    if (!this.trail) this.initTrail();
    const out = [[this.x, this.y, this.h]];
    let px = this.x, py = this.y, need = gap, ang = this.h;
    for (let i = 0; i < this.trail.length && out.length < n; i++) {
      const [qx, qy] = this.trail[i];
      let d = Math.hypot(qx - px, qy - py);
      while (d >= need && out.length < n) {
        const k = need / d;
        ang = Math.atan2(py - qy, px - qx);
        px += (qx - px) * k; py += (qy - py) * k; d -= need; need = gap;
        out.push([px, py, ang]);
      }
      need -= d; px = qx; py = qy;
    }
    while (out.length < n) { px -= Math.cos(ang) * gap; py -= Math.sin(ang) * gap; out.push([px, py, ang]); }
    return out;
  }
  hits(x, y) { // khoảng cách bắt chuột; Infinity nếu trượt
    if (this.spec.worm) {
      const r = Math.max(8, this.pxLen * 0.05 + 4);
      let best = Infinity;
      for (const p of this.segments(23, this.pxLen / 22)) best = Math.min(best, Math.hypot(p[0] - x, p[1] - y));
      return best < r ? best : Infinity;
    }
    const d = Math.hypot(this.x - x, this.y - y);
    return d < this.hitRadius() ? d : Infinity;
  }

  toWorld(bx, by) { // bx,by tính bằng mm theo khung thân
    const p = this.ppm, c = Math.cos(this.h), s = Math.sin(this.h);
    return [this.x + (c * bx - s * by) * p, this.y + (s * bx + c * by) * p];
  }
  resetLegs() {
    const L = this.L;
    for (const g of this.legs) {
      const [fx, fy] = this.toWorld(g.rest[0] * L, g.rest[1] * L);
      g.fx = fx + rand(-0.03, 0.03) * this.pxLen; g.fy = fy + rand(-0.03, 0.03) * this.pxLen; g.swing = false;
    }
  }

  hitRadius() { return Math.max(9, this.pxLen * (this.spec.hitK || (this.spec.layout === 'spider' ? 0.75 : 0.55)) + (this.spec.hitPad || 3)); }

  // ---------- hành vi ----------
  update(dt) {
    this.step(dt);
    if (this.spec.worm && !this.dead) this.updateTrail();
  }
  step(dt) {
    const W = this.world, sp = this.spec, cfg = W.cfg;
    this.t += dt;
    if (this.dead) { this.deadAge += dt; this.twitch(dt); return; }
    if (this.state === 'dragged') { this.flail(dt); return; }
    if (this.state === 'thrown') {
      this.x += this.vx * dt; this.y += this.vy * dt;
      const k = Math.exp(-5 * dt); this.vx *= k; this.vy *= k;
      this.h += this.turnVel * dt; this.turnVel *= k;
      this.keepInside(true);
      this.flail(dt);
      if (Math.hypot(this.vx, this.vy) < 25) { this.state = sp.flee ? 'run' : 'walk'; this.timer = rand(0.6, 1.5); this.fleeFrom = { x: W.cursor.x, y: W.cursor.y }; this.resetLegs(); }
      return;
    }
    if (this.state === 'fly') { this.flyUpdate(dt); this.updateLegs(dt); return; }
    if (this.state === 'jump') { this.jumpUpdate(dt); return; }

    const ppm = W.ppm, cur = W.cursor;
    const dcur = Math.hypot(cur.x - this.x, cur.y - this.y) / ppm;
    let desired = null;

    // sợ con trỏ
    if (cfg.fear && sp.fearR && !cfg.followCursor && cur.inside && this.state !== 'run' &&
        dcur < sp.fearR * (cur.speed > 40 ? 1 : 0.45)) {
      if (sp.flee === 'fly') return this.takeoff(cur);
      if (sp.flee === 'jump') return this.jump(cur);
      this.state = 'run'; this.timer = rand(0.5, 1.6); this.fleeFrom = { x: cur.x, y: cur.y };
    }
    if (sp.canFly && this.state !== 'run' && Math.random() < sp.flyRate * dt) return this.takeoff(null);
    if (sp.jumpRate && Math.random() < sp.jumpRate * dt) return this.jump(null);

    if (cfg.followCursor && cur.inside) {
      const tx = cur.x + this.followOff[0] * ppm, ty = cur.y + this.followOff[1] * ppm;
      const d = Math.hypot(tx - this.x, ty - this.y) / ppm;
      if (d > this.L * 0.8 + 3) {
        desired = Math.atan2(ty - this.y, tx - this.x);
        this.tgt = clamp(d * 1.5, sp.walk[1] || sp.run * 0.4, sp.run);
        this.state = 'walk';
      } else {
        this.tgt = 0; this.state = 'pause';
        this.h += Math.sin(this.t * 2 + this.seed * 9) * 0.6 * dt;
      }
    } else {
      this.timer -= dt;
      if (this.state === 'walk') {
        this.tgt = this.cruise;
        if (this.timer <= 0) {
          if (Math.random() < sp.pauseRate) { this.state = 'pause'; this.timer = rand(...sp.pause); this.groomMode = sp.groom && Math.random() < 0.7 ? (Math.random() < 0.5 ? 1 : 2) : 0; }
          else { this.cruise = this.pickCruise(); this.timer = rand(...sp.walkTime); }
        }
      } else if (this.state === 'pause') {
        this.tgt = 0;
        if (sp.chirps && Math.random() < dt * 0.12) W.sound.chirp();
        if (this.timer <= 0) { this.state = 'walk'; this.cruise = this.pickCruise(); this.timer = rand(...sp.walkTime); this.groomMode = 0; this.h += gauss() * 0.8; }
      } else if (this.state === 'run') {
        this.tgt = sp.run;
        if (this.fleeFrom) desired = Math.atan2(this.y - this.fleeFrom.y, this.x - this.fleeFrom.x) + Math.sin(this.t * 3 + this.seed * 10) * 0.5;
        if (this.timer <= 0) { this.state = 'pause'; this.timer = rand(...sp.pause) * 0.6; this.fleeFrom = null; }
      }
    }

    // lượn ngẫu nhiên (quá trình Ornstein–Uhlenbeck trên vận tốc góc)
    const moving = this.speed / Math.max(1, sp.walk[1] || 50);
    this.turnVel += (-this.turnVel * 4 + gauss() * sp.turnJitter * 4) * dt;
    if (desired === null) this.h += this.turnVel * dt * clamp(moving, 0, 1.2);

    // tránh mép màn hình
    const m = Math.max(24, this.pxLen * 1.5);
    if (this.x < m || this.y < m || this.x > W.w - m || this.y > W.h - m) {
      const toC = Math.atan2(W.h / 2 - this.y, W.w / 2 - this.x);
      const away = desired === null ? toC : desired;
      if (Math.abs(wrap(away - toC)) > 1.2 || desired === null) desired = toC + (this.seed - 0.5) * 1.6;
    }
    if (desired !== null) {
      const diff = wrap(desired - this.h);
      const tr = sp.turnRate * (this.state === 'run' ? 1.4 : 1);
      this.h += clamp(diff, -tr * dt, tr * dt);
    }

    // tăng/giảm tốc
    const a = sp.accel * dt;
    this.speed += clamp(this.tgt - this.speed, -a * 1.5, a);
    const v = this.speed * ppm * cfg.speedScale;
    this.x += Math.cos(this.h) * v * dt;
    this.y += Math.sin(this.h) * v * dt;
    this.keepInside(false);
    this.updateLegs(dt);
  }

  keepInside(bounce) {
    const W = this.world, m = this.pxLen * 0.6;
    if (this.x < -m) { this.x = -m; if (bounce) this.vx = Math.abs(this.vx) * 0.4; }
    if (this.y < -m) { this.y = -m; if (bounce) this.vy = Math.abs(this.vy) * 0.4; }
    if (this.x > W.w + m) { this.x = W.w + m; if (bounce) this.vx = -Math.abs(this.vx) * 0.4; }
    if (this.y > W.h + m) { this.y = W.h + m; if (bounce) this.vy = -Math.abs(this.vy) * 0.4; }
  }

  takeoff(from) {
    const W = this.world, ppm = W.ppm;
    this.state = 'fly'; this.flyT = 0; this.landing = false;
    this.flySpeed = rand(...this.spec.flySpeed);
    this.flyDur = rand(...(this.spec.flyTime || [4, 6])); this.hover = 0;
    let tx, ty;
    for (let i = 0; i < 12; i++) {
      if (from) {
        const a = Math.atan2(this.y - from.y, this.x - from.x) + rand(-1, 1);
        const d = rand(80, 260) * ppm;
        tx = this.x + Math.cos(a) * d; ty = this.y + Math.sin(a) * d;
      } else { tx = rand(0.05, 0.95) * W.w; ty = rand(0.05, 0.95) * W.h; }
      if (tx > 30 && ty > 30 && tx < W.w - 30 && ty < W.h - 30) break;
    }
    if (W.cfg.followCursor && W.cursor.inside) { tx = W.cursor.x + this.followOff[0] * ppm; ty = W.cursor.y + this.followOff[1] * ppm; }
    if (!from && this.spec.attracted && !W.cfg.followCursor) [tx, ty] = this.newFlyTarget();
    this.flyTarget = [clamp(tx, 30, W.w - 30), clamp(ty, 30, W.h - 30)];
    if (!this.spec.flyStyle || this.spec.buzzFreq) W.sound.buzzStart(this);
  }
  newFlyTarget() {
    const W = this.world, ppm = W.ppm;
    if (W.cfg.followCursor && W.cursor.inside) return [W.cursor.x + this.followOff[0] * ppm, W.cursor.y + this.followOff[1] * ppm];
    if (this.spec.attracted && W.cursor.inside && Math.random() < this.spec.attracted) // muỗi lượn quanh "con mồi"
      return [W.cursor.x + rand(-12, 12) * ppm, W.cursor.y + rand(-12, 12) * ppm];
    return [rand(0.06, 0.94) * W.w, rand(0.06, 0.94) * W.h];
  }
  // ---------- nhảy (châu chấu) ----------
  jump(from) {
    const W = this.world, ppm = W.ppm;
    const a = from ? Math.atan2(this.y - from.y, this.x - from.x) + rand(-0.6, 0.6) : this.h + rand(-1.2, 1.2);
    const d = rand(...this.spec.jumpDist) * ppm;
    const tx = clamp(this.x + Math.cos(a) * d, 40, W.w - 40), ty = clamp(this.y + Math.sin(a) * d, 40, W.h - 40);
    const len = Math.hypot(tx - this.x, ty - this.y);
    if (len < 10) return;
    this.state = 'jump'; this.speed = 0;
    this.h = Math.atan2(ty - this.y, tx - this.x);
    this.jp = { x0: this.x, y0: this.y, tx, ty, p: 0, dur: clamp(len / ppm / 600, 0.22, 0.6) };
  }
  jumpUpdate(dt) {
    const j = this.jp, L = this.L;
    j.p = Math.min(1, j.p + dt / j.dur * Math.max(0.3, this.world.cfg.speedScale));
    this.x = j.x0 + (j.tx - j.x0) * j.p; this.y = j.y0 + (j.ty - j.y0) * j.p;
    this.alt = Math.sin(j.p * Math.PI) * 0.9;
    for (const g of this.legs) { // chân sau duỗi thẳng ra sau, chân trước thu lại
      const hind = g.pair === 2;
      [g.fx, g.fy] = this.toWorld((hind ? -0.72 : g.rest[0] * 0.7) * L, g.rest[1] * (hind ? 0.55 : 0.6) * L);
      g.swing = false;
    }
    if (j.p >= 1) { this.alt = 0; this.state = 'pause'; this.timer = rand(0.6, 3); this.resetLegs(); }
  }
  flyUpdate(dt) {
    const W = this.world, ppm = W.ppm;
    this.flyT += dt;
    let [tx, ty] = this.flyTarget;
    const d = Math.hypot(tx - this.x, ty - this.y) / ppm;
    const style = this.spec.flyStyle;
    if (!this.landing && style) {
      this.alt = Math.min(1, this.alt + dt * (style === 'dart' ? 4 : 5));
      const to = Math.atan2(ty - this.y, tx - this.x);
      if (style === 'dart') { // chuồn chuồn: lao thẳng, đứng lơ lửng, rồi lao tiếp
        if (this.hover > 0) {
          this.hover -= dt; this.speed *= Math.exp(-14 * dt);
          this.x += Math.sin(this.t * 13 + this.seed * 30) * 0.5 * ppm * dt * 12; this.y += Math.cos(this.t * 17) * 0.5 * ppm * dt * 10;
          if (this.hover <= 0) { this.flyTarget = this.newFlyTarget(); if (this.flyT > this.flyDur) this.landing = true; }
        } else {
          this.h += clamp(wrap(to - this.h), -9 * dt, 9 * dt);
          this.speed += (Math.min(this.flySpeed, d * 6 + 40) - this.speed) * Math.min(1, dt * 7);
          if (d < 14) this.hover = rand(0.3, 1.6);
          if (this.flyT > this.flyDur + 4) this.landing = true;
        }
      } else { // bướm đêm: bay chập chờn, đổi hướng liên tục
        const desired = to + Math.sin(this.flyT * 5.3 + this.seed * 20) * 1.3 + Math.sin(this.flyT * 2.1 + this.seed * 7) * 0.9;
        this.h += clamp(wrap(desired - this.h), -7 * dt, 7 * dt);
        this.speed += (this.flySpeed * (0.7 + 0.5 * Math.abs(Math.sin(this.flyT * 7))) - this.speed) * Math.min(1, dt * 5);
        if (d < 20) this.flyTarget = this.newFlyTarget();
        if (this.flyT > this.flyDur) { this.landing = true; this.flyTarget = [clamp(this.x + Math.cos(this.h) * 20 * ppm, 30, W.w - 30), clamp(this.y + Math.sin(this.h) * 20 * ppm, 30, W.h - 30)]; }
      }
    } else if (!this.landing) {
      this.alt = Math.min(1, this.alt + dt * 7);
      // bay zigzag gắt kiểu ruồi
      const desired = Math.atan2(ty - this.y, tx - this.x) + Math.sin(this.flyT * 11 + this.seed * 20) * 0.9 + Math.sin(this.flyT * 3.1) * 0.5;
      this.h += clamp(wrap(desired - this.h), -20 * dt, 20 * dt);
      this.speed += (this.flySpeed - this.speed) * Math.min(1, dt * 8);
      if (d < 18 || this.flyT > 6) this.landing = true;
    } else {
      this.speed += (25 - this.speed) * Math.min(1, dt * 10);
      this.alt = Math.max(0, this.alt - dt * 5);
      this.h += clamp(wrap(Math.atan2(ty - this.y, tx - this.x) - this.h), -6 * dt, 6 * dt);
      if (this.alt <= 0) {
        this.state = 'pause'; this.timer = rand(...this.spec.pause); this.speed = 0;
        this.h += rand(-2, 2); this.resetLegs(); W.sound.buzzStop(this);
      }
    }
    const v = this.speed * ppm * W.cfg.speedScale;
    this.x += Math.cos(this.h) * v * dt; this.y += Math.sin(this.h) * v * dt;
    this.keepInside(false);
  }

  // ---------- chân: dáng đi 3 chân luân phiên (tripod) / 4 chân luân phiên (nhện) ----------
  updateLegs(dt) {
    if (!this.legs.length) return;
    const L = this.L, px = this.pxLen, W = this.world;
    const vpx = this.speed * W.ppm * W.cfg.speedScale; // px/s
    const sMm = this.speed;
    const thr = this.spec.stepThr * px * clamp(1 + sMm / (L * 15), 1, 2.2);
    const lead = vpx > 1 ? thr * 0.45 : 0;
    const cx = Math.cos(this.h) * lead, cy = Math.sin(this.h) * lead;
    const tucked = this.state === 'fly';
    const groom = this.state === 'pause' && this.groomMode;
    let anySwing = false;
    let worst = [0, 0];

    for (let i = 0; i < this.legs.length; i++) {
      const g = this.legs[i];
      let bx = g.rest[0] * L, by = g.rest[1] * L;
      if (tucked) { bx = (g.hip[0] + (g.rest[0] - g.hip[0]) * 0.3) * L; by = (g.hip[1] + (g.rest[1] - g.hip[1]) * 0.3) * L; }
      let [ix, iy] = this.toWorld(bx, by);
      ix += cx; iy += cy;
      if (tucked) { g.fx = ix; g.fy = iy; g.swing = false; continue; }
      if (groom && ((this.groomMode === 1 && g.pair === 0) || (this.groomMode === 2 && g.pair === 2))) {
        // ruồi chà chân: chân trước chà vào nhau trước đầu, hoặc chân sau vuốt cánh
        const w = Math.sin(this.t * 16 + (g.side > 0 ? 0 : Math.PI)) ;
        const gx = this.groomMode === 1 ? 0.34 * L + w * 0.05 * L : -0.38 * L + w * 0.1 * L;
        const gy = g.side * (this.groomMode === 1 ? 0.04 * L + Math.abs(w) * 0.03 * L : 0.16 * L);
        [g.fx, g.fy] = this.toWorld(gx, gy); g.swing = false; continue;
      }
      if (g.swing) {
        g.st += dt / g.sd;
        const e = g.st >= 1 ? 1 : 0.5 - Math.cos(g.st * Math.PI) / 2;
        g.fx = g.sx + (ix - g.sx) * e; g.fy = g.sy + (iy - g.sy) * e;
        if (g.st >= 1) g.swing = false; else anySwing = true;
        continue;
      }
      const d = Math.hypot(ix - g.fx, iy - g.fy);
      // chân bị kéo quá tầm -> bước gấp
      const [hx, hy] = this.toWorld(g.hip[0] * L, g.hip[1] * L);
      const over = Math.hypot(g.fx - hx, g.fy - hy) > (g.a + g.b) * L * this.ppm * 1.02;
      if (d > thr * 2.6 || over) { this.startSwing(g, vpx, thr); anySwing = true; continue; }
      if (d > thr && d > worst[g.g]) worst[g.g] = d;
    }
    if (!anySwing) {
      const grp = worst[0] >= worst[1] ? 0 : 1;
      if (worst[grp] > 0) {
        for (const g of this.legs) {
          if (g.g !== grp || g.swing) continue;
          this.startSwing(g, vpx, thr);
        }
      }
    }
  }
  startSwing(g, vpx, thr) {
    g.swing = true; g.st = 0; g.sx = g.fx; g.sy = g.fy;
    g.sd = Math.max(0.012, Math.min(this.spec.swing, vpx > 1 ? 0.8 * thr / vpx : this.spec.swing * 1.5));
  }
  flail(dt) {
    const L = this.L;
    this.legs.forEach((g, i) => {
      const w = Math.sin(this.t * 19 + i * 1.7), w2 = Math.cos(this.t * 23 + i * 2.3);
      [g.fx, g.fy] = this.toWorld((g.rest[0] * 0.8 + w * 0.12) * L, (g.rest[1] * 0.85 + w2 * 0.1) * L);
      g.swing = false;
    });
    this.h += Math.sin(this.t * 6) * 0.4 * dt;
  }

  // ---------- đập bẹp ----------
  squash() {
    if (this.dead) return;
    this.dead = true; this.state = 'dead'; this.deadAge = 0; this.alt = 0; this.speed = 0;
    this.world.sound.buzzStop(this);
    const L = this.L;
    for (const g of this.legs) {
      const ang = Math.atan2(g.rest[1] - g.hip[1], g.rest[0] - g.hip[0]) + rand(-0.7, 0.7);
      const r = (g.a + g.b) * rand(0.55, 1.05);
      [g.fx, g.fy] = this.toWorld((g.hip[0] + Math.cos(ang) * r) * L, (g.hip[1] + Math.sin(ang) * r) * L);
      g.dead = true;
    }
    const blobs = [];
    const S = L * (this.spec.splatK || 1); // côn trùng dài mảnh: vết bẹp nhỏ hơn so với chiều dài
    const n = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) blobs.push({ x: rand(-0.5, 0.4) * S, y: rand(-0.25, 0.25) * S, rx: rand(0.12, 0.35) * S, ry: rand(0.1, 0.25) * S, r: rand(0, TAU), c: i % 3 === 0 ? 1 : 0 });
    for (let i = 0; i < 10; i++) {
      const a = rand(0, TAU), d = rand(0.3, 1.0) * S;
      blobs.push({ x: Math.cos(a) * d * 0.8, y: Math.sin(a) * d * 0.5, rx: rand(0.02, 0.07) * S, ry: rand(0.02, 0.06) * S, r: a, c: 0 });
    }
    this.splatBlobs = blobs;
    this.world.sound.crunch(L);
  }
  twitch(dt) {
    if (this.deadAge > 2.5 || !this.legs.length) return;
    if (Math.random() < dt * 4) {
      const g = this.legs[Math.floor(Math.random() * this.legs.length)];
      const j = this.pxLen * 0.06;
      g.fx += rand(-j, j); g.fy += rand(-j, j);
    }
  }

  // ---------- vẽ ----------
  draw(ctx) {
    const W = this.world, sp = this.spec, ppm = this.ppm;
    const lift = 1 + this.alt * 0.45;
    const c = Math.cos(-this.h), s = Math.sin(-this.h);
    const light = [c * LIGHT[0] - s * LIGHT[1], s * LIGHT[0] + c * LIGHT[1]];
    let fade = 1;
    if (this.dead && W.cfg.splatSeconds > 0) fade = clamp((W.cfg.splatSeconds + 2 - this.deadAge) / 2, 0, 1);
    ctx.globalAlpha = fade;
    if (sp.drawWorld) { sp.drawWorld(ctx, this, fade); ctx.globalAlpha = 1; return; }

    // bóng đổ mềm
    const sh = (sp.shadow * 0.35 + this.alt * 22) * ppm;
    const wr = sp.widthRatio || (sp.layout === 'ladybug' ? 0.75 : sp.layout === 'fly' ? 0.45 : sp.layout === 'ant' ? 0.22 : 0.38);
    if (!this.dead) {
      ctx.save();
      if (sp.custom && sp.custom.view === 'upright') {
        ctx.translate(this.x, this.y + this.pxLen * 0.48);
        ctx.scale(this.pxLen * 0.42, this.pxLen * 0.1);
      } else {
        ctx.translate(this.x + sh * 0.6, this.y + sh);
        ctx.rotate(this.h);
        ctx.scale(this.pxLen * 0.55 * lift, this.pxLen * wr * 0.6 * lift);
      }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      const a = (sp.custom ? 0.3 : 0.32) * (1 - this.alt * 0.6);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // vết bẹp
    if (this.dead && this.splatBlobs) {
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.h); ctx.scale(ppm, ppm);
      for (const b of this.splatBlobs) {
        ctx.fillStyle = sp.splat[b.c];
        ctx.beginPath(); ctx.ellipse(b.x, b.y, b.rx, b.ry, b.r, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // chân
    if (this.legs.length && !(sp.custom && sp.custom.view === 'upright')) this.drawLegs(ctx, lift);

    // thân
    ctx.save();
    ctx.translate(this.x, this.y); ctx.rotate(this.h);
    ctx.scale(ppm * lift, ppm * lift);
    if (this.dead) ctx.scale(1.12, 1.45);
    if (sp.draw) { ctx.save(); sp.draw(ctx, this, light); ctx.restore(); }
    if (sp.antenna && !this.dead) { ctx.save(); sp.antenna(ctx, this); ctx.restore(); }
    if (this.dead && !sp.three) {
      ctx.globalAlpha = fade * 0.35; ctx.fillStyle = sp.splat[1];
      ctx.beginPath(); ctx.ellipse(0, 0, this.L * 0.45 * (sp.splatK || 1), this.L * 0.18 * (sp.splatK || 1), 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawLegs(ctx, lift) {
    const sp = this.spec, L = this.L, ppm = this.ppm;
    const lw = Math.max(0.55, sp.legW * ppm);
    ctx.strokeStyle = (this.col && this.col.leg) || sp.legColor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (lw < 1.1) ctx.globalAlpha *= 0.9;
    for (const g of this.legs) {
      const [hx0, hy0] = this.toWorld(g.hip[0] * L, g.hip[1] * L);
      let fx = g.fx, fy = g.fy;
      if (lift !== 1) { fx = this.x + (fx - this.x) * lift; fy = this.y + (fy - this.y) * lift; }
      const hx = this.x + (hx0 - this.x) * lift, hy = this.y + (hy0 - this.y) * lift;
      const a = g.a * L * ppm * lift, b = g.b * L * ppm * lift;
      // IK 2 khớp, khuỷu chân bẻ ra phía ngoài thân
      let dx = fx - hx, dy = fy - hy;
      let d = Math.hypot(dx, dy);
      const maxd = (a + b) * 0.999;
      if (d > maxd) { fx = hx + dx / d * maxd; fy = hy + dy / d * maxd; dx = fx - hx; dy = fy - hy; d = maxd; }
      d = Math.max(d, Math.abs(a - b) + 0.01);
      const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
      const base = Math.atan2(dy, dx);
      const k1 = [hx + Math.cos(base + A) * a, hy + Math.sin(base + A) * a];
      const k2 = [hx + Math.cos(base - A) * a, hy + Math.sin(base - A) * a];
      const d1 = (k1[0] - this.x) ** 2 + (k1[1] - this.y) ** 2, d2 = (k2[0] - this.x) ** 2 + (k2[1] - this.y) ** 2;
      const [kx, ky] = d1 > d2 ? k1 : k2;
      const up = g.swing ? 1.12 : 1;
      ctx.lineWidth = lw * 1.25 * up;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
      ctx.lineWidth = lw * 0.85 * up;
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy);
      // đốt bàn chân (tarsus)
      const tx = fx + (fx - kx) / b * L * ppm * 0.06, ty = fy + (fy - ky) / b * L * ppm * 0.06;
      ctx.lineTo(tx, ty);
      ctx.stroke();
      if (sp.spiny && lw > 1) { // gai nhọn dọc ống chân
        ctx.lineWidth = Math.max(0.5, lw * 0.3);
        const ux = (fx - kx) / b, uy = (fy - ky) / b;
        for (let i = 1; i < 6; i++) {
          const px = kx + (fx - kx) * i / 6.5, py = ky + (fy - ky) * i / 6.5, s = (i % 2 ? 1 : -1);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (-uy * s * 2.1 + ux * 1.5) * lw, py + (ux * s * 2.1 + uy * 1.5) * lw); ctx.stroke();
        }
      }
      if (sp.hairy && lw > 1.2) {
        ctx.lineWidth = lw * 0.25; ctx.globalAlpha *= 0.6;
        for (let i = 1; i < 5; i++) {
          const px = kx + (fx - kx) * i / 5, py = ky + (fy - ky) * i / 5;
          const nx = -(fy - ky) / b * lw * 1.6, ny = (fx - kx) / b * lw * 1.6;
          ctx.beginPath(); ctx.moveTo(px - nx, py - ny); ctx.lineTo(px + nx, py + ny); ctx.stroke();
        }
        ctx.globalAlpha /= 0.6;
      }
    }
  }
}

// ================= Giọt nước trên kính =================
export class Drop {
  constructor(world, x, y, r) {
    this.world = world; this.kind = 'drop';
    this.x = x; this.y = y; this.r = r; // r: mm
    this.vy = 0; this.vx = 0; this.sliding = false; this.t = 0; this.trail = 0;
    this.seed = Math.random() * 100; this.dead = false; this.held = false;
  }
  hitRadius() { return Math.max(8, this.r * this.world.ppm * 1.1); }
  update(dt) {
    const W = this.world, ppm = W.ppm;
    this.t += dt;
    this.r -= dt * 0.0025; // bay hơi chậm
    if (this.held) { this.sliding = false; this.vy = 0; return; }
    if (this.r > 2.1) {
      if (!this.sliding && Math.random() < dt * (this.r - 2.0) * 0.9) this.sliding = true;
      if (this.sliding) {
        this.vy += ((this.r - 1.9) * 55 - this.vy * 2.2) * dt;
        if (Math.random() < dt * 0.9) { this.sliding = false; }
      }
    } else this.sliding = false;
    if (!this.sliding) this.vy *= Math.exp(-12 * dt);
    this.vx = Math.sin(this.t * 0.9 + this.seed) * 0.15 * this.vy;
    const dy = this.vy * ppm * dt;
    this.y += dy; this.x += this.vx * ppm * dt;
    this.trail += dy;
    if (this.trail > this.r * ppm * 1.3 && this.vy > 2) {
      this.trail = 0;
      const rr = this.r * rand(0.14, 0.28);
      this.r = Math.cbrt(Math.max(0.01, this.r ** 3 - rr ** 3));
      W.drops.push(new Drop(W, this.x + rand(-0.3, 0.3) * this.r * ppm, this.y - this.r * ppm * 0.9, rr));
    }
    if (this.y > W.h + this.r * ppm * 3 || this.r < 0.22) this.dead = true;
  }
  draw(ctx) {
    const ppm = this.world.ppm, R = this.r * ppm;
    const el = 1 + clamp(this.vy / 35, 0, 0.7);
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.beginPath();
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU;
      const rr = R * (1 + 0.06 * Math.sin(a * 3 + this.seed) + 0.04 * Math.sin(a * 5 + this.seed * 2));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      const y2 = py < 0 ? py * el : py * (0.95 + (el - 1) * 0.15);
      const x2 = py < 0 ? px * (1 - (el - 1) * 0.35 * (-py / R)) : px;
      i ? ctx.lineTo(x2, y2) : ctx.moveTo(x2, y2);
    }
    ctx.closePath();
    // bóng mờ phía dưới phải
    ctx.save(); ctx.translate(R * 0.08, R * 0.12); ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fill(); ctx.restore();
    const g = ctx.createRadialGradient(-R * 0.15, -R * 0.2, R * 0.1, 0, 0, R * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.62, 'rgba(210,225,240,0.07)');
    g.addColorStop(0.88, 'rgba(40,55,70,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = g; ctx.fill();
    // viền sáng phía dưới (ánh sáng khúc xạ hội tụ)
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = Math.max(0.6, R * 0.11);
    ctx.beginPath(); ctx.arc(0, R * 0.05, R * 0.72, 0.35, Math.PI - 0.35); ctx.stroke();
    // điểm phản chiếu chói
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.ellipse(-R * 0.36, -R * 0.4 * el, R * 0.2, R * 0.12, -0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(-R * 0.08, -R * 0.55 * el, R * 0.05, 0, TAU); ctx.fill();
    ctx.restore();
  }
  splash() {
    const W = this.world, ppm = W.ppm;
    const n = 5 + Math.floor(this.r * 2);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), d = rand(1.5, 4) * this.r * ppm;
      W.drops.push(new Drop(W, this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, this.r * rand(0.15, 0.4)));
    }
    this.dead = true;
    W.sound.splash(this.r);
  }
}

// ================= Nước loang bên trong màn hình (như LCD bị vào nước) =================
export class Leak {
  constructor(world, x, y) {
    this.world = world; this.kind = 'leak';
    this.x = x; this.y = y; this.R = 0.5; this.Rmax = rand(30, 110); this.grow = rand(0.8, 2.4);
    this.h = Array.from({ length: 8 }, (_, i) => ({ k: i + 2, a: rand(0.02, 0.12) / Math.sqrt(i + 1), p: rand(0, TAU), w: rand(-0.06, 0.06) }));
    this.t = 0; this.hue = rand(0, 360); this.dead = false;
  }
  update(dt) {
    this.t += dt;
    if (this.R < this.Rmax) this.R += this.grow * dt * (1 - this.R / this.Rmax * 0.85);
  }
  radiusAt(a) {
    let f = 1;
    for (const q of this.h) f += q.a * Math.sin(q.k * a + q.p + this.t * q.w);
    return this.R * f;
  }
  path(ctx, ppm, k) {
    ctx.beginPath();
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, r = this.radiusAt(a) * ppm * k;
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0);
    }
    ctx.closePath();
  }
  draw(ctx) {
    const ppm = this.world.ppm, R = this.R * ppm;
    ctx.save(); ctx.translate(this.x, this.y);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.35);
    g.addColorStop(0, 'rgba(6,10,16,0.10)'); g.addColorStop(0.55, 'rgba(10,16,24,0.16)');
    g.addColorStop(0.78, 'rgba(0,0,0,0.26)'); g.addColorStop(1, 'rgba(0,0,0,0.05)');
    this.path(ctx, ppm, 1); ctx.fillStyle = g; ctx.fill();
    // vệt cầu vồng ở mép (giao thoa ánh sáng qua lớp chất lỏng)
    const cg = ctx.createConicGradient(this.t * 0.05, 0, 0);
    for (let i = 0; i <= 6; i++) cg.addColorStop(i / 6, `hsla(${(this.hue + i * 60) % 360},90%,60%,0.22)`);
    ctx.strokeStyle = cg; ctx.lineWidth = Math.max(1.5, R * 0.035);
    this.path(ctx, ppm, 1.015); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = Math.max(1, R * 0.012);
    this.path(ctx, ppm, 0.995); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
    this.path(ctx, ppm, 0.82); ctx.stroke();
    ctx.restore();
  }
}
