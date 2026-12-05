// Nạp ảnh, tách nền (nếu ảnh chưa có nền trong suốt) và cắt sát viền.
export function loadImage(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('Không tải được ảnh ' + url));
    im.src = url;
  });
}

export function keyImage(img, tol = 46) {
  const max = 1024;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const id = ctx.getImageData(0, 0, w, h); const d = id.data;
  let transparent = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] < 250) transparent++;
  if (transparent < d.length / 16 * 0.01) {
    // không có alpha: tô loang từ viền theo màu nền trung bình ở các góc
    let r = 0, g = 0, b = 0, n = 0;
    const corner = (x0, y0) => { for (let y = y0; y < y0 + 6; y++) for (let x = x0; x < x0 + 6; x++) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } };
    corner(0, 0); corner(w - 6, 0); corner(0, h - 6); corner(w - 6, h - 6);
    r /= n; g /= n; b /= n;
    const dist = (i) => Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b);
    const seen = new Uint8Array(w * h); const stack = [];
    for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
    for (let y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
    while (stack.length) {
      const p = stack.pop();
      if (seen[p]) continue; seen[p] = 1;
      const i = p * 4, dd = dist(i);
      if (dd > tol * 1.6) continue;
      d[i + 3] = dd < tol ? 0 : Math.round((dd - tol) / (tol * 0.6) * 255);
      if (dd >= tol) continue;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - w); if (y < h - 1) stack.push(p + w);
    }
    ctx.putImageData(id, 0, 0);
  }
  // cắt sát vùng có hình
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return cv;
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}
