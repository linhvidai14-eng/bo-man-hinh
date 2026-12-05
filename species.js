// Định nghĩa loài + cách vẽ. Đơn vị: milimet, trục x = hướng đầu, trục y = bên phải.
// Số liệu kích thước/tốc độ lấy theo loài thật:
//  - Kiến đen vườn (Lasius niger) thợ ~4 mm, đi 15–35 mm/s, bước chân ~10 Hz.
//  - Kiến lửa / kiến Pharaoh ~2–2.5 mm, đi 10–25 mm/s.
//  - Gián Đức (Blattella germanica) 13 mm, đi 40–120 mm/s, chạy ~350 mm/s.
//  - Gián Mỹ (Periplaneta americana) 35 mm, đi 60–200 mm/s, chạy tới ~1 m/s.
//  - Ruồi nhà (Musca domestica) 7 mm, đi 15–40 mm/s, bay 1–2 m/s.
//  - Bọ rùa 7 chấm 7 mm, đi 8–18 mm/s.
//  - Nhện nhà (Tegenaria) thân 9 mm, sải chân ~35 mm, lao 200–500 mm/s rồi đứng im.

export const TAU = Math.PI * 2;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- bố cục chân (theo phần độ dài thân L), chỉ khai báo bên phải, tự nhân đôi sang trái ----
function legsFrom(list) {
  const legs = [];
  list.forEach((l, i) => {
    for (const side of [1, -1]) {
      const hip = [l.hip[0], l.hip[1] * side];
      const rest = [l.rest[0], l.rest[1] * side];
      const reach = Math.hypot(rest[0] - hip[0], rest[1] - hip[1]) * (l.reach || 1.22);
      legs.push({ pair: i, side, hip, rest, a: reach * (l.femur || 0.47), b: reach * (1 - (l.femur || 0.47)) });
    }
  });
  return legs;
}
export const LAYOUT = {
  ant: legsFrom([
    { hip: [0.24, 0.05], rest: [0.56, 0.36] },
    { hip: [0.15, 0.06], rest: [0.10, 0.48] },
    { hip: [0.07, 0.06], rest: [-0.36, 0.44] },
  ]),
  roach: legsFrom([
    { hip: [0.20, 0.09], rest: [0.46, 0.36] },
    { hip: [0.06, 0.11], rest: [0.02, 0.50] },
    { hip: [-0.06, 0.11], rest: [-0.48, 0.46], reach: 1.18 },
  ]),
  fly: legsFrom([
    { hip: [0.16, 0.07], rest: [0.42, 0.27] },
    { hip: [0.09, 0.08], rest: [0.06, 0.38] },
    { hip: [0.02, 0.08], rest: [-0.30, 0.32] },
  ]),
  ladybug: legsFrom([
    { hip: [0.16, 0.10], rest: [0.36, 0.36] },
    { hip: [0.04, 0.12], rest: [0.02, 0.44] },
    { hip: [-0.06, 0.12], rest: [-0.28, 0.40] },
  ]),
  spider: legsFrom([
    { hip: [0.22, 0.09], rest: [1.05, 0.62], femur: 0.5 },
    { hip: [0.16, 0.12], rest: [0.42, 1.05], femur: 0.5 },
    { hip: [0.10, 0.12], rest: [-0.22, 1.02], femur: 0.5 },
    { hip: [0.04, 0.10], rest: [-0.95, 0.68], femur: 0.5 },
  ]),
  quad: legsFrom([
    { hip: [0.15, 0.12], rest: [0.40, 0.42] },
    { hip: [-0.15, 0.12], rest: [-0.40, 0.42] },
  ]),
};
// nhóm dáng đi: tripod (côn trùng 6 chân) — L1,R2,L3 / R1,L2,R3 ; tetrapod (nhện)
export function gaitGroup(leg) {
  return (leg.pair + (leg.side > 0 ? 0 : 1)) % 2;
}

// ---- tiện ích vẽ ----
function ell(ctx, x, y, rx, ry, light, c0, c1, c2, rot = 0) {
  const g = ctx.createRadialGradient(x + light[0] * rx * 0.55, y + light[1] * ry * 0.55, 0, x, y, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, c0); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
function spec(ctx, x, y, rx, ry, light, a = 0.5) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath(); ctx.ellipse(x + light[0] * rx * 0.45, y + light[1] * ry * 0.45, rx * 0.28, ry * 0.16, Math.atan2(light[1], light[0]) + Math.PI / 2, 0, TAU); ctx.fill();
}

// ===== thân các loài (vẽ ở kích thước chuẩn rồi scale) =====
function drawAnt(ctx, c, light, col) {
  const k = c.spec.length / 4; ctx.scale(k, k);
  // bụng (gaster)
  ell(ctx, -1.12, 0, 1.0, 0.74, light, col.hi, col.base, col.dark);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.05;
  for (const sx of [-0.75, -1.15, -1.55]) { ctx.beginPath(); ctx.ellipse(sx, 0, 0.12, 0.62 - Math.abs(sx + 1.15) * 0.4, 0, -1.3, 1.3); ctx.stroke(); }
  spec(ctx, -1.12, 0, 1.0, 0.74, light, 0.35);
  // cuống bụng (petiole)
  ell(ctx, -0.22, 0, 0.17, 0.14, light, col.hi, col.mid, col.dark);
  // ngực (mesosoma)
  ell(ctx, 0.36, 0, 0.56, 0.24, light, col.hi, col.mid, col.dark);
  ell(ctx, 0.62, 0, 0.26, 0.27, light, col.hi, col.mid, col.dark);
  // đầu
  ell(ctx, 1.25, 0, 0.47, 0.44, light, col.hi, col.headMid || col.mid, col.dark);
  spec(ctx, 1.25, 0, 0.47, 0.44, light, 0.3);
  // mắt
  ctx.fillStyle = 'rgba(70,70,70,0.9)';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(1.3, s * 0.36, 0.1, 0.07, 0, 0, TAU); ctx.fill(); }
  // hàm
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.09; ctx.lineCap = 'round';
  const m = Math.sin(c.t * 9) * 0.1 * (c.state === 'dragged' ? 3 : 1);
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(1.62, s * 0.18); ctx.quadraticCurveTo(1.85, s * (0.24 + m), 1.86, s * (0.04 + m * 0.5)); ctx.stroke(); }
}

function drawRoach(ctx, c, light, col) {
  const k = c.spec.length / 13; ctx.scale(k, k);
  // râu đuôi (cerci)
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.22; ctx.lineCap = 'round';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(-5.8, s * 0.5); ctx.lineTo(-6.9, s * 0.95); ctx.stroke(); }
  // bụng lộ ra một chút ở đuôi
  ell(ctx, -3.0, 0, 2.6, 1.9, light, col.belly, col.belly, col.dark);
  // hai cánh trước (tegmina)
  for (const s of [1, -1]) {
    const g = ctx.createLinearGradient(0, 0, 0, s * 2.4);
    g.addColorStop(0, col.wingIn); g.addColorStop(0.75, col.wing); g.addColorStop(1, col.wingEdge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(3.4, s * 0.15);
    ctx.bezierCurveTo(3.0, s * 2.45, -2.8, s * 2.6, -5.9, s * 0.55);
    ctx.bezierCurveTo(-6.0, s * 0.2, -5.7, -s * 0.25, -5.2, -s * 0.35);
    ctx.lineTo(3.2, -s * 0.05);
    ctx.closePath(); ctx.fill();
  }
  // gân cánh
  ctx.strokeStyle = 'rgba(40,20,5,0.28)'; ctx.lineWidth = 0.06;
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(2.6, s * (0.4 + i * 0.35)); ctx.quadraticCurveTo(-1, s * (0.9 + i * 0.4), -4.8 + i * 0.6, s * (0.5 + i * 0.25)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,8,2,0.55)'; ctx.lineWidth = 0.1;
  ctx.beginPath(); ctx.moveTo(3.2, 0); ctx.quadraticCurveTo(-1, -0.05, -5.4, -0.3); ctx.stroke();
  // độ bóng cánh
  ctx.save(); ctx.globalAlpha = 0.5; spec(ctx, -0.8, 0, 5.2, 2.3, light, 0.32); ctx.restore();
  // khiên ngực (pronotum)
  ell(ctx, 4.35, 0, 1.75, 2.25, light, col.pronHi, col.pron, col.pronEdge);
  if (col.stripes) {
    ctx.fillStyle = col.stripes;
    for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(4.3, s * 0.62, 1.2, 0.33, 0, 0, TAU); ctx.fill(); }
  }
  if (col.pronCenter) {
    // hoa văn sẫm hình hai thuỳ giữa khiên ngực (đặc trưng gián Mỹ)
    ctx.fillStyle = col.pronCenter;
    for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(4.15, s * 0.5, 1.05, 0.62, s * 0.35, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(4.6, 0, 0.7, 0.5, 0, 0, TAU); ctx.fill();
  }
  spec(ctx, 4.35, 0, 1.75, 2.25, light, 0.38);
  // đầu (thò ra dưới khiên)
  ell(ctx, 6.05, 0, 0.72, 0.85, light, col.pronHi, col.head, col.dark);
  ctx.fillStyle = 'rgba(15,8,4,0.9)';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(6.0, s * 0.58, 0.25, 0.18, 0.4 * s, 0, TAU); ctx.fill(); }
}

function drawFly(ctx, c, light, flying) {
  const k = c.spec.length / 7; ctx.scale(k, k);
  // cánh
  if (flying) {
    for (const s of [1, -1]) {
      const g = ctx.createRadialGradient(0.6, s * 0.6, 0.2, 0.6, s * 2.2, 3.4);
      g.addColorStop(0, 'rgba(220,225,235,0.35)'); g.addColorStop(1, 'rgba(220,225,235,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0.4, s * 2.3, 2.6, 3.3, 0, 0, TAU); ctx.fill();
    }
  } else {
    for (const s of [1, -1]) {
      ctx.save(); ctx.translate(0.7, s * 0.3); ctx.rotate(Math.PI + s * 0.32);
      const g = ctx.createLinearGradient(0, 0, 5.4, 0);
      g.addColorStop(0, 'rgba(200,205,215,0.55)'); g.addColorStop(1, 'rgba(210,215,225,0.28)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(2.6, 0, 2.8, 0.95, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(40,35,30,0.45)'; ctx.lineWidth = 0.05;
      for (const v of [-0.45, -0.1, 0.3, 0.6]) { ctx.beginPath(); ctx.moveTo(0.2, v * 0.4); ctx.quadraticCurveTo(2.6, v, 5.1, v * 0.7); ctx.stroke(); }
      ctx.restore();
    }
  }
  // bụng: ô caro vàng-xám
  ell(ctx, -1.25, 0, 1.85, 1.45, light, '#9a9070', '#5c5642', '#22201a');
  ctx.fillStyle = 'rgba(20,18,12,0.55)';
  for (const [x, y] of [[-0.7, 0.45], [-0.7, -0.45], [-1.6, 0.5], [-1.6, -0.5], [-2.4, 0]]) { ctx.beginPath(); ctx.ellipse(x, y, 0.32, 0.4, 0, 0, TAU); ctx.fill(); }
  // ngực xám có 4 sọc đen
  ell(ctx, 0.85, 0, 1.35, 1.25, light, '#8c8c86', '#55544f', '#24231f');
  ctx.fillStyle = 'rgba(15,15,12,0.75)';
  for (const y of [-0.62, -0.2, 0.2, 0.62]) { ctx.beginPath(); ctx.ellipse(0.85, y, 1.1, 0.1, 0, 0, TAU); ctx.fill(); }
  spec(ctx, 0.85, 0, 1.35, 1.25, light, 0.25);
  // đầu + mắt kép đỏ nâu
  ell(ctx, 2.35, 0, 0.72, 1.2, light, '#a09a88', '#6b665a', '#2a2822');
  for (const s of [1, -1]) {
    ell(ctx, 2.35, s * 0.62, 0.62, 0.58, light, '#c0503a', '#7a2618', '#3a0f08');
    spec(ctx, 2.35, s * 0.62, 0.62, 0.58, light, 0.35);
  }
}

function drawLadybug(ctx, c, light) {
  const k = c.spec.length / 7; ctx.scale(k, k);
  ell(ctx, 3.25, 0, 0.62, 0.85, light, '#444', '#111', '#000');
  ell(ctx, 2.35, 0, 1.15, 1.85, light, '#3a3a3a', '#121212', '#000');
  ctx.fillStyle = '#efeadf';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(2.5, s * 1.3, 0.45, 0.38, 0, 0, TAU); ctx.fill(); }
  // cánh cứng đỏ
  ell(ctx, -0.45, 0, 3.0, 2.7, light, '#ff7a52', '#d42a10', '#6e0f02');
  ctx.fillStyle = '#0d0705';
  const spots = [[1.0, 0], [0.2, 1.25], [0.2, -1.25], [-1.0, 0.8], [-1.0, -0.8], [-2.2, 1.0], [-2.2, -1.0]];
  for (const [x, y] of spots) { ctx.beginPath(); ctx.ellipse(x, y, 0.52, 0.48, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(30,5,0,0.7)'; ctx.lineWidth = 0.08;
  ctx.beginPath(); ctx.moveTo(1.4, 0); ctx.lineTo(-3.4, 0); ctx.stroke();
  spec(ctx, -0.45, 0, 3.0, 2.7, light, 0.55);
}

function drawSpider(ctx, c, light) {
  const k = c.spec.length / 9; ctx.scale(k, k);
  ell(ctx, -2.3, 0, 2.9, 2.05, light, '#8a6a48', '#5a4026', '#1e140a');
  ctx.fillStyle = 'rgba(35,22,10,0.6)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-0.8 - i * 0.95, 0); ctx.lineTo(-1.4 - i * 0.95, 0.9 - i * 0.12); ctx.lineTo(-1.25 - i * 0.95, 0); ctx.lineTo(-1.4 - i * 0.95, -0.9 + i * 0.12); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(200,170,130,0.35)';
  ctx.beginPath(); ctx.ellipse(-1.4, 0, 1.1, 0.22, 0, 0, TAU); ctx.fill();
  ell(ctx, 1.65, 0, 1.85, 1.55, light, '#9a7a56', '#5e4428', '#22160a');
  ctx.strokeStyle = 'rgba(30,18,8,0.6)'; ctx.lineWidth = 0.18;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(0.4, s * 0.9); ctx.quadraticCurveTo(1.7, s * 1.05, 2.9, s * 0.5); ctx.stroke(); }
  // răng nanh + chân xúc giác
  ctx.fillStyle = '#2a1a0c';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(3.45, s * 0.3, 0.42, 0.26, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#3b2814'; ctx.lineWidth = 0.28; ctx.lineCap = 'round';
  const w = Math.sin(c.t * 7) * 0.15;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(3.2, s * 0.6); ctx.quadraticCurveTo(4.0, s * (1.1 + w), 4.5, s * (0.8 + w)); ctx.stroke(); }
  ctx.fillStyle = '#080402';
  for (const [x, y] of [[3.0, 0.22], [3.0, -0.22], [2.85, 0.55], [2.85, -0.55]]) { ctx.beginPath(); ctx.arc(x, y, 0.13, 0, TAU); ctx.fill(); }
}

// ===== râu =====
function antennaAnt(ctx, c, col) {
  const k = c.spec.length / 4; const fast = c.state === 'dragged' ? 3 : 1;
  ctx.strokeStyle = col.dark; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of [1, -1]) {
    const ph = c.seed * 7 + (s > 0 ? 0 : 2.1);
    const a1 = s * (0.75 + Math.sin(c.t * 5.3 * fast + ph) * 0.25);
    const a2 = s * (-0.25 + Math.sin(c.t * 7.1 * fast + ph * 1.3) * 0.35);
    const x0 = 1.55 * k, y0 = s * 0.2 * k;
    const x1 = x0 + Math.cos(a1) * 1.0 * k, y1 = y0 + Math.sin(a1) * 1.0 * k;
    const x2 = x1 + Math.cos(a2) * 1.2 * k, y2 = y1 + Math.sin(a2) * 1.2 * k;
    ctx.lineWidth = 0.08 * k;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
}
function antennaLong(ctx, c, col, lenK, startX, width) {
  const L = c.spec.length; const fast = c.state === 'dragged' ? 3 : c.state === 'run' ? 0.4 : 1;
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = width;
  for (const s of [1, -1]) {
    const ph = c.seed * 5 + (s > 0 ? 0 : 1.7);
    const sw = Math.sin(c.t * 2.2 * fast + ph) * 0.35 + Math.sin(c.t * 5.3 * fast + ph * 2) * 0.12;
    const a = s * (0.35 + sw * 0.5);
    const len = L * lenK;
    const x0 = startX * L, y0 = s * 0.04 * L;
    const cx = x0 + Math.cos(a) * len * 0.5, cy = y0 + Math.sin(a) * len * 0.5;
    const b = a + s * (0.25 + sw * 0.6);
    const ex = cx + Math.cos(b) * len * 0.55, ey = cy + Math.sin(b) * len * 0.55;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  }
}

// ===== danh sách loài =====
const ANT_BLACK = { hi: '#6a5a4c', base: '#2a211a', mid: '#1f1813', dark: '#0a0705' };
const ANT_RED = { hi: '#e0905a', base: '#7a2e0e', mid: '#a8471a', headMid: '#a8471a', dark: '#3a1404' };
const ROACH_DE = { dark: '#2c1806', belly: '#6b4420', wingIn: '#b07a3e', wing: '#9a6428', wingEdge: '#6a3d12', pronHi: '#e3c18e', pron: '#c49a5e', pronEdge: '#8a6232', stripes: 'rgba(40,20,4,0.85)', head: '#a07a48' };
const ROACH_US = { dark: '#200c02', belly: '#4a2008', wingIn: '#9a4a1c', wing: '#7e3510', wingEdge: '#4c1c06', pronHi: '#f0d090', pron: '#d0a050', pronEdge: '#8a5a20', pronCenter: '#6a2e0c', head: '#7a3a14' };

export const SPECIES = {
  ant: {
    name: 'Kiến đen', length: 4, layout: 'ant', walk: [15, 35], run: 45, accel: 300,
    turnJitter: 7, turnRate: 9, pauseRate: 0.35, pause: [0.15, 1.2], walkTime: [0.6, 4],
    stepThr: 0.28, swing: 0.05, legW: 0.09, legColor: '#1a120c', fearR: 0, flee: null,
    shadow: 0.35, splat: ['rgba(70,60,25,0.55)', 'rgba(30,25,15,0.7)'], hitPad: 7,
    draw(ctx, c, light) { drawAnt(ctx, c, light, ANT_BLACK); },
    antenna(ctx, c) { antennaAnt(ctx, c, ANT_BLACK); },
  },
  redant: {
    name: 'Kiến lửa siêu nhỏ', length: 2.4, layout: 'ant', walk: [10, 25], run: 32, accel: 260,
    turnJitter: 8, turnRate: 10, pauseRate: 0.4, pause: [0.1, 0.9], walkTime: [0.5, 3],
    stepThr: 0.28, swing: 0.045, legW: 0.07, legColor: '#5a200a', fearR: 0, flee: null,
    shadow: 0.25, splat: ['rgba(140,70,20,0.5)', 'rgba(60,25,5,0.6)'], hitPad: 7,
    draw(ctx, c, light) { drawAnt(ctx, c, light, ANT_RED); },
    antenna(ctx, c) { antennaAnt(ctx, c, ANT_RED); },
  },
  roach: {
    name: 'Gián Đức', length: 13, layout: 'roach', walk: [40, 120], run: 350, accel: 2500,
    turnJitter: 2.5, turnRate: 10, pauseRate: 0.45, pause: [0.8, 6], walkTime: [0.4, 2.5],
    stepThr: 0.2, swing: 0.035, legW: 0.3, legColor: '#5a3814', fearR: 70, flee: 'run', hairy: true,
    shadow: 1.0, splat: ['rgba(230,220,175,0.85)', 'rgba(120,85,30,0.75)'], hitPad: 4,
    draw(ctx, c, light) { drawRoach(ctx, c, light, ROACH_DE); },
    antenna(ctx, c) { antennaLong(ctx, c, '#4a2c10', 1.05, 0.5, 0.11); },
  },
  bigroach: {
    name: 'Gián Mỹ (to)', length: 35, layout: 'roach', walk: [60, 200], run: 950, accel: 5000,
    turnJitter: 2, turnRate: 9, pauseRate: 0.4, pause: [1, 8], walkTime: [0.4, 2],
    stepThr: 0.2, swing: 0.03, legW: 0.55, legColor: '#4a1e08', fearR: 110, flee: 'run', hairy: true,
    shadow: 2.2, splat: ['rgba(235,225,180,0.9)', 'rgba(110,60,20,0.8)'], hitPad: 2,
    draw(ctx, c, light) { drawRoach(ctx, c, light, ROACH_US); },
    antenna(ctx, c) { antennaLong(ctx, c, '#3a1606', 1.1, 0.5, 0.25); },
  },
  fly: {
    name: 'Ruồi nhà', length: 7, layout: 'fly', walk: [15, 40], run: 60, accel: 800,
    turnJitter: 4, turnRate: 12, pauseRate: 0.6, pause: [0.5, 5], walkTime: [0.2, 1.2],
    stepThr: 0.2, swing: 0.05, legW: 0.13, legColor: '#121110', fearR: 55, flee: 'fly',
    canFly: true, flyRate: 0.04, flySpeed: [500, 1400], groom: true,
    shadow: 0.6, splat: ['rgba(120,20,12,0.85)', 'rgba(50,40,30,0.7)'], hitPad: 5,
    draw(ctx, c, light) { drawFly(ctx, c, light, c.alt > 0.05); },
  },
  ladybug: {
    name: 'Bọ rùa', length: 7, layout: 'ladybug', walk: [8, 18], run: 22, accel: 200,
    turnJitter: 2.2, turnRate: 6, pauseRate: 0.15, pause: [0.5, 3], walkTime: [1.5, 6],
    stepThr: 0.17, swing: 0.08, legW: 0.15, legColor: '#0c0c0c', fearR: 0, flee: null,
    shadow: 0.7, splat: ['rgba(235,170,30,0.8)', 'rgba(150,20,5,0.7)'], hitPad: 5,
    draw(ctx, c, light) { drawLadybug(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, '#111', 0.22, 0.5, 0.12); },
  },
  spider: {
    name: 'Nhện nhà', length: 9, layout: 'spider', walk: [0, 0], run: 420, burst: [200, 480], accel: 4000,
    turnJitter: 3, turnRate: 14, pauseRate: 0.95, pause: [1.5, 9], walkTime: [0.25, 0.9],
    stepThr: 0.2, swing: 0.04, legW: 0.34, legColor: '#4a3018', fearR: 80, flee: 'run', hairy: true,
    shadow: 1.2, splat: ['rgba(90,110,60,0.7)', 'rgba(50,35,20,0.8)'], hitPad: 3,
    draw(ctx, c, light) { drawSpider(ctx, c, light); },
  },
};

// Tạo loài từ nhân vật tự tạo
export function customSpecies(def) {
  const legs = Number(def.legs || 0);
  const s = Number(def.speed || 20);
  return {
    name: def.name, custom: def, length: Number(def.length || 12),
    layout: legs === 6 ? 'ant' : legs === 8 ? 'spider' : legs === 4 ? 'quad' : null,
    walk: [s * 0.6, s * 1.2], run: s * 3.5, accel: s * 20,
    turnJitter: 3, turnRate: 7, pauseRate: 0.25, pause: [0.5, 3], walkTime: [1, 4],
    stepThr: 0.22, swing: 0.06, legW: Number(def.legWidth || 0.06) * Number(def.length || 12),
    legColor: def.legColor || '#222', fearR: def.fearful ? 60 : 0, flee: def.fearful ? 'run' : null,
    shadow: Number(def.length || 12) * 0.08, splat: [def.splatColor || 'rgba(160,30,20,0.75)', 'rgba(40,30,20,0.6)'], hitPad: 3,
    three: def.kind === 'glb' || def.kind === 'inflate' || def.kind === 'ai3d',
  };
}
