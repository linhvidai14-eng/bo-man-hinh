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
  hopper: legsFrom([
    { hip: [0.24, 0.06], rest: [0.42, 0.22] },
    { hip: [0.13, 0.07], rest: [0.12, 0.28] },
    { hip: [-0.02, 0.07], rest: [-0.42, 0.24], reach: 1.55, femur: 0.52 },
  ]),
  mantis: legsFrom([
    { hip: [0.04, 0.04], rest: [0.18, 0.40], femur: 0.5 },
    { hip: [-0.08, 0.04], rest: [-0.46, 0.38], femur: 0.5 },
  ]),
  dragonfly: legsFrom([
    { hip: [0.17, 0.03], rest: [0.30, 0.14] },
    { hip: [0.13, 0.04], rest: [0.14, 0.17] },
    { hip: [0.09, 0.04], rest: [-0.02, 0.15] },
  ]),
  moth: legsFrom([
    { hip: [0.16, 0.07], rest: [0.42, 0.30] },
    { hip: [0.10, 0.08], rest: [0.08, 0.40] },
    { hip: [0.02, 0.08], rest: [-0.30, 0.34] },
  ]),
  roachvn: legsFrom([
    { hip: [0.31, 0.12], rest: [0.36, 0.43] },
    { hip: [0.17, 0.17], rest: [-0.03, 0.53] },
    { hip: [-0.06, 0.18], rest: [-0.52, 0.40], reach: 1.18 },
  ]),
  mosquito: legsFrom([
    { hip: [0.16, 0.06], rest: [0.66, 0.55], femur: 0.5 },
    { hip: [0.10, 0.07], rest: [0.08, 0.80], femur: 0.5 },
    { hip: [0.03, 0.06], rest: [-0.80, 0.62], femur: 0.5 },
  ]),
  cricket: legsFrom([
    { hip: [0.25, 0.09], rest: [0.46, 0.30] },
    { hip: [0.14, 0.11], rest: [0.08, 0.38] },
    { hip: [-0.04, 0.12], rest: [-0.46, 0.34], reach: 1.5, femur: 0.52 },
  ]),
  beetle: legsFrom([
    { hip: [0.22, 0.12], rest: [0.46, 0.36] },
    { hip: [0.05, 0.15], rest: [0.00, 0.48] },
    { hip: [-0.10, 0.15], rest: [-0.44, 0.40] },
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
  const col = c.col || { hi: '#ff7a52', base: '#d42a10', dark: '#6e0f02' };
  ell(ctx, -0.45, 0, 3.0, 2.7, light, col.hi, col.base, col.dark);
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

// ===== các loài bổ sung =====
function drawNymph(ctx, c, light) { // gián đen con: chưa có cánh, thân phân đốt, có dải sáng ở ngực
  const k = c.spec.length / 10; ctx.scale(k, k);
  ctx.strokeStyle = '#120b07'; ctx.lineWidth = 0.18; ctx.lineCap = 'round';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(-4.3, s * 0.5); ctx.lineTo(-5.3, s * 0.95); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { // đốt bụng, đốt sau chồng dưới đốt trước
    const x = -3.6 + i * 0.78, w = 1.25 + Math.sin((i + 1) / 7 * Math.PI) * 1.25;
    ell(ctx, x, 0, 0.82, w, light, '#5a4a40', '#241a14', '#080504');
  }
  ell(ctx, 1.7, 0, 1.0, 2.15, light, '#5a4a40', '#201610', '#070403');
  ctx.fillStyle = 'rgba(215,200,170,0.75)';
  ctx.beginPath(); ctx.ellipse(1.5, 0, 0.28, 1.9, 0, 0, TAU); ctx.fill();
  ell(ctx, 3.0, 0, 1.2, 1.85, light, '#66544a', '#241812', '#080504');
  spec(ctx, 3.0, 0, 1.2, 1.85, light, 0.4);
  ell(ctx, 4.25, 0, 0.6, 0.72, light, '#5a4636', '#2a1a10', '#0a0604');
  ctx.save(); ctx.globalAlpha = 0.5; spec(ctx, -1.2, 0, 3.4, 2.2, light, 0.3); ctx.restore();
}

function drawGrasshopper(ctx, c, light) {
  const col = c.col, k = c.spec.length / 40; ctx.scale(k, k);
  // bụng
  ell(ctx, -8, 0, 11, 3.2, light, col.hi, col.base, col.dark);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.25;
  for (let x = -16; x < -2; x += 2.6) { ctx.beginPath(); ctx.ellipse(x, 0, 0.7, 2.7, 0, -1.4, 1.4); ctx.stroke(); }
  // cánh gấp dọc lưng
  ctx.fillStyle = col.wing;
  ctx.beginPath(); ctx.moveTo(6, -2); ctx.quadraticCurveTo(-8, -3.4, -23, -0.4); ctx.quadraticCurveTo(-8, 3.4, 6, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.16;
  for (const y of [-1.2, 0, 1.2]) { ctx.beginPath(); ctx.moveTo(5, y * 0.6); ctx.quadraticCurveTo(-8, y * 1.2, -21, y * 0.2); ctx.stroke(); }
  // khiên ngực + đầu
  ell(ctx, 9, 0, 5, 3.4, light, col.hi, col.base, col.dark);
  ctx.strokeStyle = col.stripe; ctx.lineWidth = 0.55;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(5, s * 1.9); ctx.quadraticCurveTo(10, s * 2.5, 13.5, s * 1.7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(4.5, 0); ctx.lineTo(13.5, 0); ctx.stroke();
  ell(ctx, 15.8, 0, 3.4, 2.9, light, col.hi, col.base, col.dark);
  for (const s of [1, -1]) { ell(ctx, 16.6, s * 2.3, 1.5, 1.05, light, '#9a7a40', '#4a3014', '#140c04'); spec(ctx, 16.6, s * 2.3, 1.5, 1.05, light, 0.55); }
  spec(ctx, 9, 0, 5, 3.4, light, 0.3);
}

function drawMantis(ctx, c, light) {
  const col = c.col, k = c.spec.length / 60; ctx.scale(k, k);
  const sway = Math.sin(c.t * 2.4 + c.seed * 9) * (c.speed > 0.5 ? 1.1 : 0.35);
  // bụng + cánh lá
  ell(ctx, -17, sway * 0.4, 13, 4.2, light, col.hi, col.base, col.dark);
  ctx.fillStyle = col.wing;
  ctx.beginPath(); ctx.moveTo(-4, -2.6); ctx.quadraticCurveTo(-18, -5.2, -31, sway * 0.4); ctx.quadraticCurveTo(-18, 5.2, -4, 2.6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.18;
  for (const y of [-2.4, -1, 0, 1, 2.4]) { ctx.beginPath(); ctx.moveTo(-5, y * 0.5); ctx.quadraticCurveTo(-18, y * 1.5, -29, sway * 0.4); ctx.stroke(); }
  // ngực trước dài, mảnh
  ctx.strokeStyle = col.base; ctx.lineCap = 'round'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(6, sway, 19, sway * 0.6); ctx.stroke();
  ctx.strokeStyle = col.hi; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(-5, -0.4); ctx.quadraticCurveTo(6, sway - 0.4, 18, sway * 0.6 - 0.4); ctx.stroke();
  // hai càng (chân bắt mồi) gập lại, thỉnh thoảng vung ra
  const phase = (c.t + c.seed * 20) % 7, strike = phase < 0.35 ? Math.sin(phase / 0.35 * Math.PI) : 0;
  for (const s of [1, -1]) {
    const ex = 19 + strike * 5, ey = s * (9 - strike * 3), hx = 24 + strike * 12, hy = s * (4 - strike * 1.5);
    ctx.strokeStyle = col.base; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(15, s * 1.2); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = col.dark; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - 1, s * 7.5, hx - 5 + strike * 3, s * 7); ctx.stroke();
    for (let i = 1; i < 6; i++) { const px = ex + (hx - ex) * i / 6, py = ey + (hy - ey) * i / 6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 0.6, py - s * 1.8); ctx.stroke(); }
  }
  // đầu tam giác quay nhìn con trỏ
  const W = c.world, cur = W.cursor;
  let look = Math.sin(c.t * 0.7 + c.seed * 5) * 0.5;
  if (cur.inside) { let a = Math.atan2(cur.y - c.y, cur.x - c.x) - c.h; a = Math.atan2(Math.sin(a), Math.cos(a)); look = clamp(a, -1.1, 1.1); }
  ctx.save(); ctx.translate(20.5, sway * 0.6); ctx.rotate(look);
  ctx.fillStyle = col.base;
  ctx.beginPath(); ctx.moveTo(5, 0); ctx.quadraticCurveTo(1, 2, -0.5, 4.4); ctx.quadraticCurveTo(-1.5, 0, -0.5, -4.4); ctx.quadraticCurveTo(1, -2, 5, 0); ctx.fill();
  for (const s of [1, -1]) { ell(ctx, 0.7, s * 3.4, 1.55, 1.45, light, col.eyeHi, col.eye, col.dark); spec(ctx, 0.7, s * 3.4, 1.55, 1.45, light, 0.5); }
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.25;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(3.2, s * 0.8); ctx.quadraticCurveTo(11, s * 3, 17, s * (6 + Math.sin(c.t * 3 + s))); ctx.stroke(); }
  ctx.restore();
}

function dragonWing(ctx, col, len, wid) {
  ctx.fillStyle = col.wing;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(wid, len * 0.3, wid * 1.2, len * 0.9, 0, len); ctx.bezierCurveTo(-wid, len * 0.85, -wid * 0.6, len * 0.3, 0, 0); ctx.fill();
  ctx.strokeStyle = col.vein; ctx.lineWidth = 0.18;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(wid * 0.9, len * 0.5, 0, len); ctx.stroke();
  for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(wid * 0.55 * Math.sin(i / 7 * Math.PI), len * i / 7); ctx.lineTo(-wid * 0.55 * Math.sin(i / 7 * Math.PI), len * (i / 7 + 0.06)); ctx.stroke(); }
  ctx.fillStyle = col.dark; ctx.beginPath(); ctx.ellipse(wid * 0.35, len * 0.84, 0.55, 2.2, -0.15, 0, TAU); ctx.fill();
}
function drawDragonfly(ctx, c, light) {
  const col = c.col, k = c.spec.length / 55; ctx.scale(k, k);
  const flying = c.alt > 0.05;
  for (const s of [1, -1]) for (const [x, back, len] of [[7, 0.06, 36], [1, 0.3, 33]]) {
    for (let g = 0; g < (flying ? 3 : 1); g++) { // đang bay: vẽ nhiều vị trí mờ để tạo cảm giác đập cánh
      ctx.save(); ctx.translate(x, s * 1.6);
      ctx.scale(1, s);
      const beat = flying ? Math.sin(c.t * 55 + (x > 3 ? 0 : 2.2) + g * 2.1) * 0.28 : 0;
      ctx.rotate(back + beat);
      if (flying) ctx.globalAlpha *= 0.42;
      dragonWing(ctx, col, len, 5.2);
      ctx.restore();
    }
  }
  // bụng dài phân đốt
  const bend = Math.sin(c.t * 1.7 + c.seed * 8) * 1.2;
  for (let i = 0; i < 9; i++) {
    const x = -2 - i * 3.6, y = bend * (i / 9) ** 2;
    ell(ctx, x, y, 2.4, 1.75 - i * 0.09, light, col.hi, i % 2 ? col.base : col.mid, col.dark);
  }
  ell(ctx, 6, 0, 6, 3.4, light, col.hi, col.base, col.dark);
  spec(ctx, 6, 0, 6, 3.4, light, 0.4);
  ell(ctx, 13, 0, 2.6, 3, light, col.hi, col.base, col.dark);
  for (const s of [1, -1]) { ell(ctx, 14, s * 2.5, 2.7, 2.6, light, col.eyeHi, col.eye, col.dark); spec(ctx, 14, s * 2.5, 2.7, 2.6, light, 0.6); }
}

function mothWing(ctx, col, s, c) {
  // cánh sau
  ctx.fillStyle = col.hind;
  ctx.beginPath(); ctx.moveTo(-1, s * 1); ctx.bezierCurveTo(-2, s * 12, -12, s * 17, -15, s * 10); ctx.bezierCurveTo(-17, s * 5, -9, s * 1, -4, s * 0.5); ctx.fill();
  // cánh trước
  const g = ctx.createLinearGradient(4, 0, -6, s * 22);
  g.addColorStop(0, col.dark); g.addColorStop(0.45, col.base); g.addColorStop(1, col.edge);
  ctx.fillStyle = g;
  const fore = () => { ctx.beginPath(); ctx.moveTo(4, s * 1); ctx.bezierCurveTo(9, s * 10, 5, s * 21, -1, s * 24); ctx.bezierCurveTo(-8, s * 20, -11, s * 8, -7, s * 1); ctx.closePath(); };
  fore(); ctx.fill();
  ctx.save(); fore(); ctx.clip();
  ctx.strokeStyle = col.band; ctx.lineWidth = 1.1;
  for (const r of [9, 15.5]) { ctx.beginPath(); for (let i = 0; i <= 14; i++) { const x = 8 - i * 1.3, y = s * (r + Math.sin(i * 1.9) * 1.1); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
  ctx.fillStyle = col.spot; ctx.beginPath(); ctx.ellipse(-0.5, s * 12.5, 1.7, 2.1, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = col.dark; ctx.beginPath(); ctx.ellipse(-0.5, s * 12.5, 0.75, 0.95, 0, 0, TAU); ctx.fill();
  // bụi phấn trên cánh
  ctx.fillStyle = col.dust;
  for (let i = 0; i < 40; i++) { const u = (i * 0.618) % 1, v = (i * 0.377) % 1; ctx.fillRect(6 - u * 15, s * (2 + v * 20), 0.5, 0.5); }
  ctx.restore();
}
function drawMoth(ctx, c, light) {
  const col = c.col, k = c.spec.length / 22; ctx.scale(k, k);
  const flying = c.alt > 0.05;
  const flap = flying ? 0.28 + 0.72 * Math.abs(Math.sin(c.t * 24 + c.seed * 9)) : c.state === 'dragged' ? 0.4 + 0.6 * Math.abs(Math.sin(c.t * 30)) : 1;
  for (const s of [1, -1]) { ctx.save(); ctx.scale(1, flap); mothWing(ctx, col, s, c); ctx.restore(); }
  // thân lông
  ell(ctx, -5, 0, 6.5, 2.1, light, col.fur, col.base, col.dark);
  ell(ctx, 3, 0, 3.8, 2.8, light, col.fur, col.base, col.dark);
  ctx.strokeStyle = col.fur; ctx.lineWidth = 0.2;
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; ctx.beginPath(); ctx.moveTo(3 + Math.cos(a) * 3, Math.sin(a) * 2.2); ctx.lineTo(3 + Math.cos(a) * 4.4, Math.sin(a) * 3.4); ctx.stroke(); }
  ell(ctx, 7.2, 0, 1.8, 1.9, light, col.fur, col.base, col.dark);
  for (const s of [1, -1]) ell(ctx, 7.8, s * 1.5, 0.9, 0.9, light, '#888', '#222', '#000');
  // râu hình lông chim
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.3;
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(8.2, s * 0.8); ctx.quadraticCurveTo(13, s * 2, 16, s * 7); ctx.stroke();
    for (let i = 2; i < 9; i++) { const u = i / 9, x = (1 - u) * (1 - u) * 8.2 + 2 * u * (1 - u) * 13 + u * u * 16, y = s * ((1 - u) * (1 - u) * 0.8 + 2 * u * (1 - u) * 2 + u * u * 7); ctx.beginPath(); ctx.moveTo(x - 0.9, y + s * 0.7); ctx.lineTo(x, y); ctx.lineTo(x + 0.9, y - s * 0.7); ctx.stroke(); }
  }
}

// ===== mẫu màu đổi được =====
export const VARIANTS = {
  ladybug: [
    { name: 'Đỏ', hi: '#ff7a52', base: '#d42a10', dark: '#6e0f02' },
    { name: 'Cam', hi: '#ffc266', base: '#e87408', dark: '#7a3402' },
    { name: 'Vàng', hi: '#fff080', base: '#e6bc08', dark: '#7a6002' },
  ],
  grasshopper: [
    { name: 'Xanh lá', hi: '#b6dc72', base: '#6a9a30', dark: '#2c4610', wing: 'rgba(110,150,50,0.88)', stripe: '#d8e8a0', leg: '#5c8428' },
    { name: 'Nâu đất', hi: '#c8a878', base: '#8a6838', dark: '#3c2a12', wing: 'rgba(130,100,60,0.9)', stripe: '#e0cca0', leg: '#7a5a30' },
    { name: 'Vàng lúa', hi: '#eede8a', base: '#b89c34', dark: '#554408', wing: 'rgba(176,150,56,0.9)', stripe: '#fff0b0', leg: '#9c842c' },
  ],
  mantis: [
    { name: 'Xanh lá', hi: '#bfe87a', base: '#6fa82e', dark: '#2e5010', wing: 'rgba(104,160,44,0.9)', eye: '#7aa030', eyeHi: '#d8f0a0', leg: '#66982c' },
    { name: 'Nâu lá khô', hi: '#cdaa76', base: '#8c6434', dark: '#3c240c', wing: 'rgba(130,92,48,0.92)', eye: '#7a5628', eyeHi: '#e0c090', leg: '#80582c' },
    { name: 'Hồng hoa lan', hi: '#fff0f4', base: '#e8a0b8', dark: '#8a3c5c', wing: 'rgba(240,184,204,0.92)', eye: '#b86a86', eyeHi: '#ffe0ea', leg: '#e0a0b6' },
  ],
  dragonfly: [
    { name: 'Đỏ ớt', hi: '#ff9a70', base: '#c8301a', mid: '#a02010', dark: '#400802', eye: '#8a1c0c', eyeHi: '#ff8c68', wing: 'rgba(255,200,170,0.28)', vein: 'rgba(110,30,10,0.55)' },
    { name: 'Xanh lam', hi: '#9ad8ff', base: '#1c78c0', mid: '#0c3c68', dark: '#04162c', eye: '#106098', eyeHi: '#90e0ff', wing: 'rgba(190,225,255,0.28)', vein: 'rgba(20,50,90,0.55)' },
    { name: 'Xanh ngọc', hi: '#b0ffd0', base: '#209a68', mid: '#0c4a34', dark: '#022014', eye: '#2c8850', eyeHi: '#c0ffb0', wing: 'rgba(200,255,225,0.26)', vein: 'rgba(20,80,50,0.55)' },
    { name: 'Vàng kim', hi: '#ffe890', base: '#c8981c', mid: '#30240a', dark: '#201402', eye: '#8a6a14', eyeHi: '#ffe070', wing: 'rgba(255,230,150,0.3)', vein: 'rgba(100,70,10,0.55)' },
  ],
  moth: [
    { name: 'Nâu xám', base: '#8a7a68', dark: '#40342a', edge: '#b0a08a', hind: '#a89880', band: 'rgba(52,40,30,0.65)', spot: '#d8c8a8', dust: 'rgba(235,225,200,0.5)', fur: '#c0b098' },
    { name: 'Vàng đất', base: '#c09040', dark: '#5a3810', edge: '#e0bc70', hind: '#d8a850', band: 'rgba(110,56,10,0.65)', spot: '#fff0b8', dust: 'rgba(255,240,180,0.55)', fur: '#e8c880' },
    { name: 'Trắng ngà', base: '#e4e0d4', dark: '#9a948a', edge: '#faf8f0', hind: '#eeeae0', band: 'rgba(120,112,100,0.45)', spot: '#8a8278', dust: 'rgba(90,84,76,0.35)', fur: '#ffffff' },
    { name: 'Xanh trăng (luna)', base: '#a8dcb0', dark: '#5a8a70', edge: '#d8f4c8', hind: '#bce8c0', band: 'rgba(90,60,110,0.4)', spot: '#f4e080', dust: 'rgba(255,255,255,0.55)', fur: '#f0fff0' },
    { name: 'Đỏ tía', base: '#8c3440', dark: '#340c18', edge: '#c06860', hind: '#e0703c', band: 'rgba(30,5,10,0.7)', spot: '#ffd890', dust: 'rgba(255,180,150,0.45)', fur: '#c05860' },
  ],
};

Object.assign(SPECIES, {
  blacknymph: {
    name: 'Gián đen con', length: 8, layout: 'roach', walk: [30, 90], run: 250, accel: 2000,
    turnJitter: 4, turnRate: 12, pauseRate: 0.45, pause: [0.4, 3], walkTime: [0.3, 1.8],
    stepThr: 0.2, swing: 0.032, legW: 0.2, legColor: '#1c100a', fearR: 55, flee: 'run', hairy: true,
    shadow: 0.6, widthRatio: 0.34, splat: ['rgba(215,205,160,0.8)', 'rgba(50,35,20,0.75)'], hitPad: 5,
    draw(ctx, c, light) { drawNymph(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, '#1c100a', 0.95, 0.46, 0.08); },
  },
  grasshopper: {
    name: 'Châu chấu', length: 40, layout: 'hopper', walk: [10, 30], run: 70, accel: 300,
    turnJitter: 1.4, turnRate: 4, pauseRate: 0.7, pause: [1, 7], walkTime: [0.6, 2.5],
    stepThr: 0.14, swing: 0.1, legW: 0.75, legColor: '#5c8428', fearR: 90, flee: 'jump', jumpRate: 0.09, jumpDist: [90, 260],
    shadow: 2.0, widthRatio: 0.2, hitK: 0.45, splatK: 0.55, splat: ['rgba(170,190,70,0.8)', 'rgba(80,90,20,0.75)'], hitPad: 3, variants: VARIANTS.grasshopper,
    draw(ctx, c, light) { drawGrasshopper(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, c.col.dark, 0.5, 0.45, 0.28); },
  },
  mantis: {
    name: 'Bọ ngựa', length: 60, layout: 'mantis', walk: [6, 22], run: 80, accel: 150,
    turnJitter: 1.2, turnRate: 2.5, pauseRate: 0.65, pause: [1.5, 8], walkTime: [1, 4],
    stepThr: 0.12, swing: 0.16, legW: 0.85, legColor: '#66982c', fearR: 0, flee: null,
    shadow: 2.6, widthRatio: 0.14, hitK: 0.36, splatK: 0.35, splat: ['rgba(170,200,80,0.8)', 'rgba(80,90,20,0.75)'], hitPad: 3, variants: VARIANTS.mantis,
    draw(ctx, c, light) { drawMantis(ctx, c, light); },
  },
  dragonfly: {
    name: 'Chuồn chuồn', length: 55, layout: 'dragonfly', walk: [0, 0], run: 40, accel: 2000,
    turnJitter: 1, turnRate: 6, pauseRate: 1, pause: [1.5, 6], walkTime: [0.2, 0.6],
    stepThr: 0.2, swing: 0.06, legW: 0.6, legColor: '#1c140c', fearR: 80, flee: 'fly',
    canFly: true, flyRate: 0.3, flyStyle: 'dart', flySpeed: [350, 800], flyTime: [5, 14],
    shadow: 2.0, widthRatio: 0.12, hitK: 0.38, splatK: 0.35, splat: ['rgba(190,200,120,0.7)', 'rgba(60,50,20,0.7)'], hitPad: 4, variants: VARIANTS.dragonfly,
    draw(ctx, c, light) { drawDragonfly(ctx, c, light); },
  },
  moth: {
    name: 'Bướm đêm', length: 22, layout: 'moth', walk: [4, 12], run: 30, accel: 200,
    turnJitter: 2, turnRate: 6, pauseRate: 0.85, pause: [2, 12], walkTime: [0.3, 1.5],
    stepThr: 0.2, swing: 0.09, legW: 0.35, legColor: '#3a2c20', fearR: 55, flee: 'fly',
    canFly: true, flyRate: 0.12, flyStyle: 'flutter', flySpeed: [120, 320], flyTime: [3, 9],
    shadow: 1.2, widthRatio: 0.7, splat: ['rgba(220,200,150,0.75)', 'rgba(110,90,60,0.7)'], hitPad: 4, variants: VARIANTS.moth,
    draw(ctx, c, light) { drawMoth(ctx, c, light); },
  },
});
SPECIES.ladybug.variants = VARIANTS.ladybug;

// ===== Gián Việt Nam: khiên ngực cam hai đốm đen, cánh dài nâu đen bóng, đuôi cánh vàng nhạt =====
function drawRoachVN(ctx, c, light) {
  const k = c.spec.length / 100; ctx.scale(k, k); // toạ độ theo % chiều dài thân
  // gai đuôi + bụng lộ dưới đuôi cánh
  ctx.strokeStyle = '#8a3a0c'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(-45, s * 7); ctx.quadraticCurveTo(-49, s * 11, -52, s * 9.5); ctx.stroke(); }
  ell(ctx, -24, 0, 21, 13, light, '#7a2c0c', '#4a1606', '#1c0602');
  // hai cánh
  const wing = (s) => {
    ctx.beginPath();
    ctx.moveTo(29, s * 1);
    ctx.bezierCurveTo(31, s * 13, 24, s * 17.5, 12, s * 19);
    ctx.bezierCurveTo(-8, s * 21, -32, s * 17, -45, s * 9);
    ctx.bezierCurveTo(-52, s * 4, -50, -s * 1, -44, -s * 2);
    ctx.bezierCurveTo(-20, -s * 4, 10, -s * 2, 29, s * 1);
    ctx.closePath();
  };
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(30, 0, -52, 0);
    g.addColorStop(0, '#2a100c'); g.addColorStop(0.45, '#1a0a0a'); g.addColorStop(0.72, '#3a140a');
    g.addColorStop(0.86, '#8a3a10'); g.addColorStop(0.93, '#d29a4a'); g.addColorStop(1, '#ecd29a');
    ctx.save(); ctx.globalAlpha *= s > 0 ? 0.93 : 1; ctx.fillStyle = g; wing(s); ctx.fill(); ctx.restore();
    ctx.save(); wing(s); ctx.clip();
    // mép cánh ửng nâu đỏ
    const e = ctx.createLinearGradient(0, 0, 0, s * 20);
    e.addColorStop(0.5, 'rgba(140,50,20,0)'); e.addColorStop(1, 'rgba(160,70,30,0.55)');
    ctx.fillStyle = e; ctx.fillRect(-55, -24, 90, 48);
    // gân dọc và gân nhánh xiên
    ctx.lineWidth = 0.35; ctx.strokeStyle = s > 0 ? 'rgba(215,200,200,0.38)' : 'rgba(200,180,175,0.2)';
    for (let i = 1; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(27, s * i * 1.1); ctx.bezierCurveTo(10, s * i * 3.1, -20, s * i * 3.0, -46, s * i * 1.2); ctx.stroke();
    }
    ctx.lineWidth = 0.25;
    for (let x = 18; x > -40; x -= 4.2) { ctx.beginPath(); ctx.moveTo(x, s * 3); ctx.quadraticCurveTo(x - 6, s * 9, x - 13, s * 19); ctx.stroke(); }
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(230,215,210,0.45)'; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(26, 0.5); ctx.bezierCurveTo(8, 3.5, -10, -2, -42, -1); ctx.stroke();
  // vệt bóng loáng trên cánh
  ctx.save(); ctx.globalAlpha *= 0.55; spec(ctx, 0, 0, 34, 17, light, 0.3); ctx.restore();
  // đầu đen thò ra trước khiên
  ell(ctx, 46, 0, 5.2, 6.4, light, '#6a4030', '#240c06', '#0a0302');
  spec(ctx, 46, 0, 5.2, 6.4, light, 0.5);
  // khiên ngực: hình chuông, cam, viền sẫm, hai đốm đen
  const shield = () => {
    ctx.beginPath();
    ctx.moveTo(46, 0);
    ctx.bezierCurveTo(46.5, 11, 41, 15.5, 32, 16);
    ctx.bezierCurveTo(26, 16.5, 25, 8, 25.5, 0);
    ctx.bezierCurveTo(25, -8, 26, -16.5, 32, -16);
    ctx.bezierCurveTo(41, -15.5, 46.5, -11, 46, 0);
    ctx.closePath();
  };
  const g = ctx.createRadialGradient(37 + light[0] * 6, light[1] * 6, 1, 36, 0, 19);
  g.addColorStop(0, '#ffb446'); g.addColorStop(0.55, '#e8730f'); g.addColorStop(0.85, '#b04206'); g.addColorStop(1, '#4a1402');
  ctx.fillStyle = g; shield(); ctx.fill();
  ctx.save(); shield(); ctx.clip();
  for (const s of [1, -1]) {
    const d = ctx.createRadialGradient(36.5, s * 6, 0.5, 36.5, s * 6, 5.4);
    d.addColorStop(0, '#120504'); d.addColorStop(0.62, 'rgba(30,8,4,0.95)'); d.addColorStop(1, 'rgba(90,30,5,0)');
    ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(36.5, s * 6, 5.6, 4.2, s * 0.3, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,20,3,0.85)'; ctx.lineWidth = 0.8; shield(); ctx.stroke();
  spec(ctx, 37, 0, 9, 14, light, 0.25);
}

// ===== Rết: thân nhiều đốt đi theo vệt đầu, chân đạp theo sóng =====
function drawCentipede(ctx, c, fade) {
  const col = c.col, N = 21, gap = c.pxLen / (N + 1);
  const pts = c.segments(N + 2, gap);
  const flail = c.state === 'dragged' || c.state === 'thrown';
  const phase = flail ? c.t * 22 : c.travel / (gap * 1.1);
  // uốn lượn ngang
  const body = pts.map((p, i) => {
    const w = c.dead ? 0 : Math.sin(phase * 0.55 - i * 0.55) * gap * 0.28 * Math.min(1, i / 4);
    return [p[0] - Math.sin(p[2]) * w, p[1] + Math.cos(p[2]) * w, p[2]];
  });
  ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!c.dead) { ctx.fillStyle = 'rgba(0,0,0,0.13)'; for (const [x, y] of body) { ctx.beginPath(); ctx.arc(x + gap * 0.35, y + gap * 0.6, gap * 0.85, 0, TAU); ctx.fill(); } }
  else { ctx.fillStyle = c.spec.splat[0]; for (let i = 1; i < body.length; i += 3) { ctx.beginPath(); ctx.ellipse(body[i][0], body[i][1], gap * 1.6, gap * 1.0, body[i][2] + i, 0, TAU); ctx.fill(); } }
  // chân
  ctx.strokeStyle = col.leg;
  for (let i = 1; i < N; i++) {
    const [x, y, h] = body[i];
    for (const s of [1, -1]) {
      const swing = c.dead ? Math.sin(i * 7.3 + s) * 0.6 : Math.sin(phase - i * 0.8 + (s > 0 ? 0 : Math.PI)) * 0.45;
      const long = i > N - 3 ? 1.5 : 1;
      const a1 = h + s * (Math.PI / 2 - 0.1) - s * swing * 0.6, a2 = h + s * (Math.PI / 2 + 0.45 + (i / N - 0.5)) - s * swing;
      const kx = x + Math.cos(a1) * gap * 1.15, ky = y + Math.sin(a1) * gap * 1.15;
      ctx.lineWidth = gap * 0.24; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.stroke();
      ctx.lineWidth = gap * 0.14; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(a2) * gap * 1.25 * long, ky + Math.sin(a2) * gap * 1.25 * long); ctx.stroke();
    }
  }
  // đốt thân, vẽ từ đuôi lên đầu
  for (let i = N; i >= 1; i--) {
    const [x, y, h] = body[i];
    const w = gap * (0.95 - Math.max(0, i - N + 5) * 0.08) * (c.dead ? 1.35 : 1);
    const g = ctx.createRadialGradient(x - w * 0.3, y - w * 0.4, 0, x, y, w);
    g.addColorStop(0, col.hi); g.addColorStop(0.5, i % 2 ? col.base : col.mid); g.addColorStop(1, col.dark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, gap * 0.68, w, h, 0, TAU); ctx.fill();
  }
  // đuôi: đôi chân dài; đầu: đầu tròn, càng nọc, râu
  const t = body[N], hd = body[0];
  ctx.strokeStyle = col.leg; ctx.lineWidth = gap * 0.28;
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(t[0], t[1]);
    ctx.quadraticCurveTo(t[0] - Math.cos(t[2] - s * 0.8) * gap * 2, t[1] - Math.sin(t[2] - s * 0.8) * gap * 2, t[0] - Math.cos(t[2] - s * 0.35) * gap * 3.6, t[1] - Math.sin(t[2] - s * 0.35) * gap * 3.6);
    ctx.stroke();
  }
  ctx.translate(hd[0], hd[1]); ctx.rotate(hd[2]);
  ctx.strokeStyle = col.dark; ctx.lineWidth = gap * 0.35;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(0, s * gap * 0.7); ctx.quadraticCurveTo(gap * 1.5, s * gap * 1.1, gap * 1.4, s * gap * 0.2); ctx.stroke(); }
  const hg = ctx.createRadialGradient(-gap * 0.3, -gap * 0.3, 0, 0, 0, gap);
  hg.addColorStop(0, col.hi); hg.addColorStop(0.55, col.head); hg.addColorStop(1, col.dark);
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, 0, gap * 0.9, gap * 0.95, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = col.leg; ctx.lineWidth = gap * 0.18;
  for (const s of [1, -1]) { const w = Math.sin(c.t * 6 + s * 2) * gap; ctx.beginPath(); ctx.moveTo(gap * 0.6, s * gap * 0.4); ctx.quadraticCurveTo(gap * 3, s * gap * 1.4 + w * 0.4, gap * 4.8, s * gap * 2.6 + w); ctx.stroke(); }
  ctx.restore();
}

function drawMosquito(ctx, c, light) {
  const k = c.spec.length / 7; ctx.scale(k, k);
  const flying = c.alt > 0.05;
  for (const s of [1, -1]) for (let g = 0; g < (flying ? 3 : 1); g++) {
    ctx.save(); ctx.translate(0.5, s * 0.3);
    ctx.rotate(s * (flying ? 1.45 + Math.sin(c.t * 60 + g * 2.1) * 0.45 : 2.93));
    ctx.globalAlpha *= flying ? 0.3 : 0.75;
    ctx.fillStyle = 'rgba(190,200,210,0.55)'; ctx.beginPath(); ctx.ellipse(2.4, 0, 2.5, 0.55, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,60,65,0.6)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4.8, 0); ctx.stroke();
    ctx.restore();
  }
  ell(ctx, -1.6, 0, 2.0, 0.55, light, '#6a625a', '#1c1814', '#050403');
  ctx.strokeStyle = '#e8e4da'; ctx.lineWidth = 0.2;
  for (const x of [-2.9, -2.1, -1.3, -0.5]) { ctx.beginPath(); ctx.moveTo(x, -0.4); ctx.lineTo(x, 0.4); ctx.stroke(); }
  ell(ctx, 0.75, 0, 0.9, 0.72, light, '#6a625a', '#201a16', '#050403');
  ctx.beginPath(); ctx.lineWidth = 0.12; ctx.moveTo(0.1, 0); ctx.lineTo(1.5, 0); ctx.stroke();
  ell(ctx, 1.85, 0, 0.5, 0.52, light, '#555', '#151210', '#000');
  ctx.strokeStyle = '#17120e'; ctx.lineCap = 'round';
  ctx.lineWidth = 0.14; ctx.beginPath(); ctx.moveTo(2.2, 0); ctx.lineTo(4.4, 0); ctx.stroke(); // vòi
  ctx.lineWidth = 0.07;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(2.1, s * 0.3); ctx.quadraticCurveTo(3.1, s * 1.0, 3.8, s * 1.5); ctx.stroke(); }
}

function drawCricket(ctx, c, light) {
  const col = c.col, k = c.spec.length / 24; ctx.scale(k, k);
  ctx.strokeStyle = col.dark; ctx.lineCap = 'round'; ctx.lineWidth = 0.45;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(-10, s * 1.6); ctx.quadraticCurveTo(-13, s * 3, -17, s * 3.6); ctx.stroke(); }
  ell(ctx, -6.5, 0, 6, 3.7, light, col.hi, col.base, col.dark);
  ctx.fillStyle = col.wing;
  ctx.beginPath(); ctx.moveTo(3.5, -3.2); ctx.bezierCurveTo(-3, -4.6, -9, -3, -10.5, 0); ctx.bezierCurveTo(-9, 3, -3, 4.6, 3.5, 3.2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col.vein; ctx.lineWidth = 0.18;
  for (const y of [-2.2, -0.8, 0.8, 2.2]) { ctx.beginPath(); ctx.moveTo(3, y); ctx.quadraticCurveTo(-4, y * 1.5, -9.6, y * 0.3); ctx.stroke(); }
  for (const x of [0.5, -2.5, -5.5]) { ctx.beginPath(); ctx.moveTo(x, -3.4); ctx.quadraticCurveTo(x - 2, 0, x, 3.4); ctx.stroke(); }
  ell(ctx, 5.4, 0, 3.0, 3.8, light, col.hi, col.base, col.dark);
  spec(ctx, 5.4, 0, 3.0, 3.8, light, 0.4);
  ell(ctx, 9.4, 0, 2.9, 3.3, light, col.hi, col.base, col.dark);
  spec(ctx, 9.4, 0, 2.9, 3.3, light, 0.5);
  for (const s of [1, -1]) ell(ctx, 10.4, s * 2.5, 1.0, 0.85, light, '#555', '#141010', '#000');
  ctx.strokeStyle = col.dark; ctx.lineWidth = 0.55;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(11.6, s * 1); ctx.quadraticCurveTo(13.6, s * 1.9, 13.4, s * (0.7 + Math.sin(c.t * 8) * 0.2)); ctx.stroke(); }
}

function drawBeetle(ctx, c, light) {
  const col = c.col, k = c.spec.length / 40; ctx.scale(k, k);
  // cánh cứng
  ell(ctx, -6.5, 0, 13.5, 10, light, col.hi, col.base, col.dark);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 0.35;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-19.8, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.3;
  for (const s of [1, -1]) for (const y of [2.6, 5, 7.2]) { ctx.beginPath(); ctx.moveTo(5, s * y * 0.7); ctx.quadraticCurveTo(-8, s * y * 1.22, -18, s * y * 0.4); ctx.stroke(); }
  if (col.dots) {
    ctx.fillStyle = col.dots;
    for (const [x, y] of [[0, 5], [-6, 3], [-11, 6.5], [-4, 7.5], [-14, 2.5]]) for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(x, s * y, 1.3, 1.0, 0.5, 0, TAU); ctx.fill(); }
  }
  spec(ctx, -6.5, 0, 13.5, 10, light, col.gloss);
  // ngực, đầu
  ell(ctx, 9, 0, 5.6, 8, light, col.hi, col.base, col.dark);
  spec(ctx, 9, 0, 5.6, 8, light, col.gloss);
  ell(ctx, 15.4, 0, 3.2, 3.8, light, col.hi, col.mid, col.dark);
  for (const s of [1, -1]) ell(ctx, 15.8, s * 3.4, 1.2, 1.1, light, '#666', '#181410', '#000');
  if (col.horn) { // sừng kiến vương: sừng đầu dài chẻ đôi + sừng ngực ngắn
    ctx.strokeStyle = col.dark; ctx.lineCap = 'round'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(16.5, 0); ctx.quadraticCurveTo(23, 0, 27, 0); ctx.stroke();
    ctx.lineWidth = 1.3;
    for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(26.5, 0); ctx.quadraticCurveTo(28.5, s * 0.8, 29.5, s * 2.8); ctx.stroke(); }
    ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(15, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(17, -0.6); ctx.lineTo(26, -0.5); ctx.stroke();
  }
}

Object.assign(VARIANTS, {
  centipede: [
    { name: 'Rết lửa (nâu đỏ)', hi: '#d8703a', base: '#8a2a08', mid: '#701e04', head: '#b03a0a', dark: '#2a0a02', leg: '#d89028' },
    { name: 'Rết đen chân vàng', hi: '#6a6a58', base: '#26261a', mid: '#18180e', head: '#701c06', dark: '#060604', leg: '#c8a020' },
    { name: 'Rết nâu xanh', hi: '#9a9a60', base: '#4c4a20', mid: '#3a3814', head: '#6a4a14', dark: '#161404', leg: '#b0782c' },
  ],
  cricket: [
    { name: 'Dế than (đen)', hi: '#5a4a40', base: '#1e1410', dark: '#050302', wing: 'rgba(40,24,14,0.95)', vein: 'rgba(170,140,100,0.45)', leg: '#241812' },
    { name: 'Dế lửa (nâu đỏ)', hi: '#d88a48', base: '#8a3c10', dark: '#2e1004', wing: 'rgba(130,60,20,0.95)', vein: 'rgba(255,200,130,0.45)', leg: '#7a3810' },
    { name: 'Dế cơm (vàng nâu)', hi: '#dcbc78', base: '#9a7430', dark: '#3c2808', wing: 'rgba(150,116,56,0.95)', vein: 'rgba(70,45,10,0.5)', leg: '#8a6428' },
  ],
  beetle: [
    { name: 'Kiến vương (có sừng)', hi: '#8a5030', base: '#34160a', mid: '#240e06', dark: '#0a0302', gloss: 0.6, horn: true, leg: '#26100a' },
    { name: 'Cánh cam (xanh ánh kim)', hi: '#c8ffa0', base: '#2c9a48', mid: '#1c6430', dark: '#06301a', gloss: 0.75, leg: '#1c4a28' },
    { name: 'Đen đốm trắng', hi: '#565660', base: '#16161a', mid: '#101012', dark: '#000000', gloss: 0.6, dots: 'rgba(235,235,225,0.9)', leg: '#18181c' },
    { name: 'Bọ hung (đen bóng)', hi: '#6a6a74', base: '#18181e', mid: '#101014', dark: '#000004', gloss: 0.8, leg: '#141418' },
  ],
});

Object.assign(SPECIES, {
  taroach: {
    name: 'Gián Việt Nam (cánh đen)', length: 35, layout: 'roachvn', walk: [55, 180], run: 900, accel: 4800,
    turnJitter: 2, turnRate: 9, pauseRate: 0.42, pause: [1, 7], walkTime: [0.4, 2],
    stepThr: 0.2, swing: 0.03, legW: 0.72, legColor: '#8c300a', fearR: 110, flee: 'run', spiny: true,
    shadow: 2.2, widthRatio: 0.36, splat: ['rgba(235,225,180,0.9)', 'rgba(110,55,18,0.8)'], hitPad: 2,
    draw(ctx, c, light) { drawRoachVN(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, '#4a1c0a', 0.92, 0.49, 0.22); },
  },
  centipede: {
    name: 'Rết', length: 80, layout: null, worm: true, walk: [35, 100], run: 260, accel: 900,
    turnJitter: 3, turnRate: 7, pauseRate: 0.3, pause: [0.5, 4], walkTime: [0.8, 3],
    stepThr: 0.2, swing: 0.05, legW: 0.6, legColor: '#d89028', fearR: 70, flee: 'run',
    shadow: 1.5, hitK: 0.12, splat: ['rgba(150,170,70,0.75)', 'rgba(90,60,20,0.75)'], hitPad: 6, variants: VARIANTS.centipede,
    drawWorld: drawCentipede,
  },
  mosquito: {
    name: 'Muỗi vằn', length: 7, layout: 'mosquito', walk: [3, 10], run: 20, accel: 200,
    turnJitter: 3, turnRate: 8, pauseRate: 0.9, pause: [1, 6], walkTime: [0.2, 0.8],
    stepThr: 0.2, swing: 0.07, legW: 0.1, legColor: '#1a1410', fearR: 40, flee: 'fly',
    canFly: true, flyRate: 0.35, flyStyle: 'flutter', flySpeed: [90, 260], flyTime: [3, 10], attracted: 0.65, buzzFreq: 560,
    shadow: 0.6, widthRatio: 0.2, splat: ['rgba(150,10,8,0.9)', 'rgba(40,30,25,0.7)'], hitPad: 7,
    draw(ctx, c, light) { drawMosquito(ctx, c, light); },
  },
  cricket: {
    name: 'Dế', length: 24, layout: 'cricket', walk: [15, 50], run: 120, accel: 600,
    turnJitter: 2.2, turnRate: 7, pauseRate: 0.6, pause: [1, 7], walkTime: [0.5, 2.5], chirps: true,
    stepThr: 0.17, swing: 0.07, legW: 0.55, legColor: '#241812', fearR: 80, flee: 'jump', jumpRate: 0.06, jumpDist: [40, 140],
    shadow: 1.2, widthRatio: 0.3, splat: ['rgba(200,190,120,0.8)', 'rgba(70,45,15,0.8)'], hitPad: 3, variants: VARIANTS.cricket,
    draw(ctx, c, light) { drawCricket(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, c.col.dark, 1.15, 0.46, 0.14); },
  },
  beetle: {
    name: 'Bọ cánh cứng', length: 40, layout: 'beetle', walk: [10, 32], run: 55, accel: 150,
    turnJitter: 1.5, turnRate: 3.5, pauseRate: 0.35, pause: [1, 6], walkTime: [1, 5],
    stepThr: 0.15, swing: 0.12, legW: 1.1, legColor: '#26100a', fearR: 0, flee: null, spiny: true,
    shadow: 2.4, widthRatio: 0.45, hitK: 0.45, splat: ['rgba(200,190,110,0.85)', 'rgba(90,70,20,0.8)'], hitPad: 3, variants: VARIANTS.beetle,
    draw(ctx, c, light) { drawBeetle(ctx, c, light); },
    antenna(ctx, c) { antennaLong(ctx, c, c.col.dark, 0.22, 0.4, 0.5); },
  },
});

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
