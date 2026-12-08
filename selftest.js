// Chạy bằng: electron . --selftest   (kiểm tra logic đập / kéo / ném / bò theo chuột)
(async () => {
  const W = window.__world, out = [];
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const ev = (type, x, y) => window.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true }));
  W.testing = true;
  W.cfg.fear = false; W.cfg.spawnFrom = 'random';
  W.creatures.length = 0;
  window.__demo_spawn = true;
  // 1) đập
  const { Creature } = await import('./creature.js');
  const { SPECIES } = await import('./species.js');
  const r = new Creature(W, SPECIES.roach, 'roach', 500, 400, 0); r.state = 'pause'; r.timer = 99; W.creatures.push(r);
  ev('mousedown', 501, 401); ev('mouseup', 501, 401);
  out.push('squash: ' + (r.dead ? 'OK' : 'FAIL'));
  // 2) kéo + ném
  const a = new Creature(W, SPECIES.ant, 'ant', 800, 400, 0); a.state = 'pause'; a.timer = 99; W.creatures.push(a);
  ev('mousedown', 800, 400);
  for (let i = 1; i <= 10; i++) { ev('mousemove', 800 + i * 20, 400 + i * 5); await sleep(16); }
  out.push('drag: ' + (a.state === 'dragged' && Math.abs(a.x - 1000) < 2 ? 'OK' : 'FAIL ' + a.state + ' ' + a.x.toFixed(0)));
  ev('mouseup', 1000, 450);
  out.push('release: ' + (['thrown', 'walk', 'run'].includes(a.state) && !a.dead ? 'OK (' + a.state + ')' : 'FAIL ' + a.state));
  // 3) bò theo chuột
  W.cfg.followCursor = true;
  W.cursor.x = 300; W.cursor.y = 300; W.cursor.inside = true;
  const f = new Creature(W, SPECIES.ant, 'ant', 900, 700, 0); W.creatures.push(f);
  const d0 = Math.hypot(f.x - 300, f.y - 300);
  await sleep(2500);
  const d1 = Math.hypot(f.x - 300, f.y - 300);
  out.push(`follow: ${d1 < d0 - 60 ? 'OK' : 'FAIL'} (${d0.toFixed(0)}px -> ${d1.toFixed(0)}px)`);
  W.cfg.followCursor = false;
  // 4) tốc độ thật của kiến (mm/s)
  out.push(`ppm=${W.ppm.toFixed(2)} px/mm, ant len=${(4 * W.ppm).toFixed(1)}px, roach len=${(13 * W.ppm).toFixed(1)}px`);
  // 5) giọt nước bị đập -> văng
  const { Drop } = await import('./creature.js');
  const dr = new Drop(W, 1200, 300, 3); W.drops.push(dr);
  ev('mousedown', 1200, 300); ev('mouseup', 1200, 300);
  await sleep(50);
  out.push('drop splash: ' + (dr.dead && W.drops.length > 3 ? 'OK' : 'FAIL'));
  return out.join('\n');
})();
