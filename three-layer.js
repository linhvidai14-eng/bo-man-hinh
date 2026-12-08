// Lớp 3D (three.js) cho nhân vật tự tạo: model .glb/.gltf/.obj, hoặc ảnh -> khối 3D "thổi phồng".
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadImage, keyImage } from './imgutil.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- Hoạt ảnh thủ tục: làm model tĩnh (TripoSR, ảnh thổi phồng…) bước đi như thật ----------
// Biến dạng lưới trong vertex shader: phần thấp của model (chân) đánh tới-lui theo nhịp, nhấc chân lên khi
// đưa về trước; 4 chân chạy theo cặp chéo (kiểu "trot"), 2 chân bước luân phiên trái-phải, kiểu trườn thì
// uốn sóng ngang thân, kiểu nhún thì co giãn + lắc. Nhịp bước tính theo quãng đường đi thật -> chân không trượt.
const GAIT_MODE = { quad: 1, biped: 2, crawl: 3, bounce: 4 };
const GAIT_STRIDE = { quad: 0.55, biped: 0.45, crawl: 0.8, bounce: 0.4 }; // độ dài 1 chu kỳ bước / chiều dài thân
const PROC_HEAD = 'uniform float uPhase; uniform float uAmp; uniform int uMode; uniform vec3 uMin; uniform vec3 uSize; uniform vec2 uFwd; uniform mat4 uToRoot; uniform mat3 uFromRoot;\n';
const PROC_GLSL = `
if (uMode > 0 && uAmp > 0.001) {
  vec3 rp = (uToRoot * vec4(transformed, 1.0)).xyz;
  vec3 rel = (rp - uMin) / max(uSize, vec3(1e-5));
  vec2 p2 = rp.xz - (uMin.xz + uSize.xz * 0.5);
  vec2 fw = uFwd; vec2 rt = vec2(fw.y, -fw.x);
  float extF = max(dot(uSize.xz, abs(fw)) * 0.5, 1e-5);
  float extR = max(dot(uSize.xz, abs(rt)) * 0.5, 1e-5);
  float al = dot(p2, fw) / extF;
  float sd = dot(p2, rt) / extR;
  float L = max(uSize.x, uSize.z), H = uSize.y;
  vec3 d = vec3(0.0);
  if (uMode == 1 || uMode == 2) {
    float legH = uMode == 1 ? 0.42 : 0.5;
    float w = clamp((legH - rel.y) / legH, 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
    float sS = tanh(sd * 6.0), sF = tanh(al * 5.0);
    float s = uMode == 1 ? sS * sF : sS;
    d.xz += fw * sin(uPhase) * s * uAmp * (uMode == 1 ? 0.15 : 0.2) * L * w;
    d.y += max(0.0, cos(uPhase) * s) * uAmp * 0.08 * H * w;
    float body = 1.0 - w;
    d.y += (0.5 - 0.5 * cos(2.0 * uPhase)) * uAmp * 0.025 * H * body;
    d.xz += rt * sin(uPhase) * uAmp * 0.018 * L * body * (uMode == 2 ? rel.y : al);
  } else if (uMode == 3) {
    d.xz += rt * sin(al * 6.2832 - uPhase) * uAmp * 0.08 * L;
    d.y += max(0.0, sin(al * 6.2832 - uPhase + 1.57)) * uAmp * 0.03 * H;
  } else if (uMode == 4) {
    float b = 0.5 - 0.5 * cos(2.0 * uPhase);
    d.y += b * uAmp * (0.05 * H * rel.y + 0.03 * H);
    d.xz += fw * sin(uPhase) * uAmp * 0.06 * L * (1.0 - rel.y);
    d.xz += rt * sin(uPhase) * uAmp * 0.03 * L * rel.y;
  }
  transformed += uFromRoot * d;
}
`;
function setupProcedural(obj, t) {
  const inst = { uPhase: { value: Math.random() * 6.28 }, uAmp: { value: 0 }, gait: t.gait };
  const min = new THREE.Vector3().fromArray(t.rootMin), size = new THREE.Vector3().fromArray(t.rootSize);
  obj.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const toRoot = new THREE.Matrix4();
    if (o.userData.toRoot) toRoot.fromArray(o.userData.toRoot);
    const fromRoot = new THREE.Matrix3().setFromMatrix4(toRoot.clone().invert());
    const U = {
      uPhase: inst.uPhase, uAmp: inst.uAmp, uMode: { value: GAIT_MODE[t.gait] || 0 },
      uMin: { value: min }, uSize: { value: size }, uFwd: { value: new THREE.Vector2(t.fwd2[0], t.fwd2[1]) },
      uToRoot: { value: toRoot }, uFromRoot: { value: fromRoot },
    };
    const mats = [].concat(o.material).map(m => {
      const mm = m.clone();
      mm.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = PROC_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PROC_GLSL);
      };
      mm.customProgramCacheKey = () => 'proc-walk-v1';
      return mm;
    });
    o.material = Array.isArray(o.material) ? mats : mats[0];
  });
  return inst;
}

export class ThreeLayer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10000, 10000);
    this.camera.position.z = 5000;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a3a, 1.4));
    const dir = new THREE.DirectionalLight(0xffffff, 2.4);
    dir.position.set(-0.55, 0.8, 1.2);
    this.scene.add(dir);
    this.templates = new Map();
    this.items = new Set();
    this.hadItems = false;
  }
  resize(w, h, dpr) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    Object.assign(this.camera, { left: 0, right: w, top: 0, bottom: -h });
    this.camera.updateProjectionMatrix();
  }

  template(def) {
    const key = def.id + ':' + (def.rev || 0);
    if (!this.templates.has(key)) this.templates.set(key, this.buildTemplate(def));
    return this.templates.get(key);
  }
  async buildTemplate(def) {
    const url = 'bugapp://app/' + def.file;
    const upright = def.view === 'upright';
    if (def.kind === 'inflate') return this.buildInflate(url, Number(def.thickness || 0.35), upright, def);
    let root, anims = [];
    if (/\.obj$/i.test(def.file)) {
      root = await new OBJLoader().loadAsync(url);
      root.traverse(o => { if (o.isMesh && !o.material.map) o.material = new THREE.MeshStandardMaterial({ color: 0x9a8a70, roughness: 0.6 }); });
    } else {
      const g = await new GLTFLoader().loadAsync(url);
      root = g.scene; anims = g.animations || [];
      // file không khai báo vật liệu (TripoSR, nhiều công cụ AI) -> glTF mặc định là kim loại, rất tối
      root.traverse(o => {
        if (!o.isMesh) return;
        for (const m of [].concat(o.material)) {
          if (m && m.metalness === 1 && !m.metalnessMap) { m.metalness = 0; m.roughness = Math.min(m.roughness, 0.8); }
        }
      });
    }
    // ghi lại khung toạ độ gốc của model cho hoạt ảnh thủ tục
    root.updateMatrixWorld(true);
    const rb = new THREE.Box3().setFromObject(root);
    const rs = rb.getSize(new THREE.Vector3());
    root.traverse(o => { if (o.isMesh) o.userData.toRoot = o.matrixWorld.toArray(); });
    const yawR = THREE.MathUtils.degToRad(Number(def.yaw || 0));
    const fwd2 = [-Math.sin(yawR), Math.cos(yawR)]; // hướng mặt trước (+Z sau khi xoay) trong toạ độ gốc
    let gait = def.gait || 'auto';
    if (gait === 'auto') {
      const depth = Math.abs(fwd2[0]) * rs.x + Math.abs(fwd2[1]) * rs.z;
      gait = anims.length ? 'anim' : !upright ? 'quad' : depth > rs.y * 0.75 ? 'quad' : 'biped';
    }
    if (gait === 'anim' && !anims.length) gait = 'none';
    // Chuẩn glTF: +Y hướng lên, +Z là mặt trước.
    const orient = new THREE.Group();
    const yaw = new THREE.Group(); yaw.rotation.y = THREE.MathUtils.degToRad(Number(def.yaw || 0));
    yaw.add(root); orient.add(yaw);
    if (!upright) orient.rotation.x = Math.PI / 2; // nhìn từ trên xuống: lưng hướng về phía người xem
    orient.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orient);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const wrap = new THREE.Group(); wrap.add(orient);
    orient.position.sub(center);
    const norm = 1 / Math.max(upright ? size.y : Math.max(size.x, size.y), 1e-6);
    // hướng "đầu" trong mặt phẳng màn hình (toạ độ thế giới): top-view thì mặt trước +Z -> -Y thế giới
    return { root: wrap, anims: gait === 'anim' ? anims : [], norm, fwd: -Math.PI / 2, upright, kind: 'model',
      gait, rootMin: rb.min.toArray(), rootSize: rs.toArray(), fwd2 };
  }

  async buildInflate(url, thickness, upright, def = {}) {
    const img = await loadImage(url);
    const cv = keyImage(img);
    const aspect = cv.width / cv.height; // rộng / cao
    const N = 120;
    const nx = aspect >= 1 ? N : Math.max(8, Math.round(N * aspect));
    const ny = aspect >= 1 ? Math.max(8, Math.round(N / aspect)) : N;
    const s = document.createElement('canvas'); s.width = nx + 1; s.height = ny + 1;
    const sc = s.getContext('2d', { willReadFrequently: true });
    sc.drawImage(cv, 0, 0, nx + 1, ny + 1);
    const a = sc.getImageData(0, 0, nx + 1, ny + 1).data;
    const W = nx + 1, H = ny + 1, INF = 1e9;
    const dist = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) dist[i] = a[i * 4 + 3] > 110 ? INF : 0;
    // biến đổi khoảng cách (chamfer 2 lượt) -> độ dày tại mỗi điểm
    const D = 1, D2 = 1.4142;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!dist[i]) continue;
      let v = dist[i];
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) v = Math.min(v, 1);
      if (x > 0) v = Math.min(v, dist[i - 1] + D);
      if (y > 0) v = Math.min(v, dist[i - W] + D);
      if (x > 0 && y > 0) v = Math.min(v, dist[i - W - 1] + D2);
      if (x < W - 1 && y > 0) v = Math.min(v, dist[i - W + 1] + D2);
      dist[i] = v;
    }
    let dmax = 1;
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; if (!dist[i]) continue;
      let v = dist[i];
      if (x < W - 1) v = Math.min(v, dist[i + 1] + D);
      if (y < H - 1) v = Math.min(v, dist[i + W] + D);
      if (x < W - 1 && y < H - 1) v = Math.min(v, dist[i + W + 1] + D2);
      if (x > 0 && y < H - 1) v = Math.min(v, dist[i + W - 1] + D2);
      dist[i] = v; if (v > dmax) dmax = v;
    }
    const gw = aspect >= 1 ? 1 : aspect, gh = aspect >= 1 ? 1 / aspect : 1;
    const geo = new THREE.PlaneGeometry(gw, gh, nx, ny);
    const pos = geo.attributes.position;
    for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) {
      const v = iy * (nx + 1) + ix;
      const t = Math.min(1, dist[v] / dmax);
      const hgt = Math.sqrt(1 - (1 - t) * (1 - t)); // mặt cắt tròn như quả bóng
      pos.setZ(v, hgt * thickness * 0.5 * Math.min(gw, gh));
    }
    geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.5, metalness: 0.02, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    const wrap = new THREE.Group(); wrap.add(mesh);
    // ảnh: đỉnh ảnh (+Y) là đầu con vật
    geo.computeBoundingBox();
    const bb = geo.boundingBox, bs = bb.getSize(new THREE.Vector3());
    // ảnh phẳng nằm trong mặt XY: "lên" là +Y, "trước" là +X (lật theo hướng đi)
    let gait = def.gait || 'auto';
    if (gait === 'auto') gait = upright ? 'bounce' : 'none';
    return { root: wrap, anims: [], norm: 1 / Math.max(gw, gh) * (upright ? Math.max(gw, gh) / gh : 1), fwd: Math.PI / 2, upright, kind: 'inflate',
      gait, rootMin: bb.min.toArray(), rootSize: [bs.x, bs.y, Math.max(bs.z, 1e-3)], fwd2: [1, 0] };
  }

  async attach(c, def) {
    const t = await this.template(def);
    if (c.removed) return;
    const obj = t.anims.length ? SkeletonUtils.clone(t.root) : t.root.clone(true);
    const pivot = new THREE.Group(); const yaw = new THREE.Group();
    yaw.add(obj); pivot.add(yaw);
    let mixer = null;
    if (t.anims.length) {
      mixer = new THREE.AnimationMixer(obj);
      const clip = t.anims.find(a => /walk|run|crawl|move/i.test(a.name)) || t.anims[0];
      mixer.clipAction(clip).play();
    }
    const proc = GAIT_MODE[t.gait] ? setupProcedural(obj, t) : null;
    c.three = { pivot, yaw, obj, mixer, t, flip: 1, proc, lastH: c.h, lean: 0 };
    this.scene.add(pivot); this.items.add(c);
    if (def.kind !== 'inflate' && c.spec) c.spec.widthRatio = 0.5;
  }
  detach(c) {
    if (!c.three) return;
    this.scene.remove(c.three.pivot); this.items.delete(c); c.three = null;
  }

  render(dt, ppm) {
    if (!this.items.size) {
      if (this.hadItems) { this.renderer.clear(); this.hadItems = false; }
      return;
    }
    this.hadItems = true;
    for (const c of this.items) {
      const { pivot, yaw, mixer, t } = c.three;
      const lift = 1 + (c.alt || 0) * 0.45;
      const s = c.spec.length * ppm * (c.scale || 1) * t.norm * lift * (c.state === 'dragged' ? 1.12 : 1);
      pivot.position.set(c.x, -c.y, 0);
      let fade = 1;
      if (c.dead && c.world.cfg.splatSeconds > 0) fade = clamp((c.world.cfg.splatSeconds + 2 - c.deadAge) / 2, 0, 1);
      pivot.visible = fade > 0.02;
      if (!t.upright) {
        pivot.rotation.set(0, 0, -c.h - t.fwd);
        yaw.rotation.set(c.state === 'dragged' ? Math.sin(c.t * 9) * 0.3 : 0, 0, 0);
        if (c.dead) pivot.scale.set(s * 1.15, s * 1.4, s * 0.07); else pivot.scale.set(s, s, s);
      } else {
        const moveX = Math.cos(c.h);
        if (t.kind === 'inflate') {
          if (Math.abs(moveX) > 0.25) c.three.flip += (Math.sign(moveX) - c.three.flip) * Math.min(1, dt * 10);
          const walk = c.speed > 1 ? Math.sin(c.t * 9) * 0.1 : 0;
          pivot.rotation.set(0, 0, walk);
          pivot.scale.set(s * c.three.flip, s, s);
        } else {
          pivot.rotation.set(0.38, 0, 0);
          yaw.rotation.set(0, Math.atan2(Math.cos(c.h), Math.sin(c.h)), 0);
          pivot.scale.set(s, s, s);
        }
        if (c.dead) { pivot.scale.set(s * 1.4, s * 0.14, s * 1.2); pivot.position.y -= c.spec.length * ppm * (c.scale || 1) * 0.4; pivot.rotation.set(0, 0, 0); }
        if (c.state === 'dragged') pivot.rotation.z = Math.sin(c.t * 10) * 0.35;
      }
      const proc = c.three.proc;
      if (proc) {
        // nhịp bước theo quãng đường thật: 1 chu kỳ = GAIT_STRIDE × chiều dài thân
        const stride = c.spec.length * (GAIT_STRIDE[proc.gait] || 0.5);
        const moved = c.speed * c.world.cfg.speedScale * dt;
        let target = clamp(c.speed / Math.max(4, (c.spec.walk[0] || 10) * 0.6), 0, 1);
        if (c.state === 'dragged') { proc.uPhase.value += dt * 16; target = 1; }
        else if (c.state === 'thrown') { proc.uPhase.value += dt * 10; target = 0.8; }
        else proc.uPhase.value += moved / stride * Math.PI * 2;
        if (c.dead) target = 0;
        proc.uAmp.value += (target - proc.uAmp.value) * Math.min(1, dt * 6);
        // nghiêng người khi rẽ
        let dh = c.h - c.three.lastH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.three.lastH = c.h;
        c.three.lean += (clamp(dh / Math.max(dt, 1e-3) * 0.04, -0.25, 0.25) * proc.uAmp.value - c.three.lean) * Math.min(1, dt * 5);
        if (t.upright && t.kind !== 'inflate' && !c.dead) pivot.rotation.z += -c.three.lean * Math.sign(Math.cos(c.h) || 1) * 0.5;
      }
      if (mixer && !c.dead) {
        const cruise = Math.max(1, c.spec.walk[1]);
        const rate = c.state === 'dragged' ? 2.5 : c.speed < 0.5 ? 0.05 : clamp(c.speed / cruise, 0.3, 4);
        mixer.update(dt * rate);
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
