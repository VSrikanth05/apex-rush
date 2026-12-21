import * as T from 'three';

export const metal = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x353341,
  shininess: 26,
  side: T.DoubleSide,
});
export const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const shapes = new Map(),
  colors = new Map();
function primitive(key, make) {
  if (!shapes.has(key)) {
    let g = make();
    if (g.index) g = g.toNonIndexed();
    shapes.set(key, g.getAttribute('position'));
  }
  return shapes.get(key);
}
const pos = new T.Vector3(),
  rot = new T.Quaternion(),
  scale = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  v = new T.Vector3();
function tint(color) {
  if (!colors.has(color)) colors.set(color, new T.Color(color).toArray());
  return colors.get(color);
}
// Batch all fixed parts of each model into a single vertex-colored mesh.
export class Parts {
  p = [];
  c = [];
  add(g, x, y, z, w, h, l, color, rx = 0, ry = 0, rz = 0) {
    if (rx instanceof T.Quaternion) rot.copy(rx);
    else rot.setFromEuler(new T.Euler(rx, ry, rz));
    pos.set(x, y, z);
    scale.set(w, h, l);
    let col = tint(color);
    for (let i = 0; i < g.count; i++) {
      v.fromBufferAttribute(g, i).multiply(scale).applyQuaternion(rot).add(pos);
      this.p.push(v.x, v.y, v.z);
      this.c.push(...col);
    }
  }
  box(...args) {
    this.add(
      primitive('box', () => new T.BoxGeometry()),
      ...args,
    );
  }
  ball(x, y, z, w, h, l, c, rx, ry, rz, n = 12) {
    this.add(
      primitive('round' + n, () => new T.SphereGeometry(0.5, n, Math.max(5, n / 1.5))),
      x,
      y,
      z,
      w,
      h,
      l,
      c,
      rx,
      ry,
      rz,
    );
  }
  rod(a, b, r, c, n = 8, r2 = r) {
    let dir = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = dir.length();
    const ratio = Math.round((r2 / r) * 100) / 100;
    this.add(
      primitive('rod' + n + ':' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n)),
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      c,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
  }
  ring(x, y, z, r, t, c, rx = 0, ry = 0, rz = 0, n = 24) {
    this.add(
      primitive('ring' + n + ':' + t / r, () => new T.TorusGeometry(1, t / r, 8, n)),
      x,
      y,
      z,
      r,
      r,
      r,
      c,
      rx,
      ry,
      rz,
    );
  }
  tri(a, b, d, c) {
    const rgb = tint(c);
    this.p.push(...a, ...b, ...d);
    this.c.push(...rgb, ...rgb, ...rgb);
  }
  quad(a, b, d, e, c) {
    this.tri(a, b, d, c);
    this.tri(a, d, e, c);
  }
  // Sections run nose to tail [z, base, roof, half width, roof half width, center x].
  shell(sections, c, bevel = 0.15) {
    let prev;
    sections.forEach(([z, b, t, w, u = w, x = 0], i) => {
      const d = (t - b) * bevel;
      const row = [
        [w * 0.88, b],
        [w, b + d],
        [u, t - d],
        [u * 0.84, t],
        [-u * 0.84, t],
        [-u, t - d],
        [-w, b + d],
        [-w * 0.88, b],
      ].map(([a, h]) => [x + a, h, z]);
      if (prev)
        for (let j = 0; j < 8; j++) this.quad(prev[j], prev[(j + 1) % 8], row[(j + 1) % 8], row[j], c);
      if (!i || i === sections.length - 1)
        for (let j = 1; j < 7; j++) this.tri(row[0], row[j], row[j + 1], c);
      prev = row;
    });
  }
  mesh(mat = matte, cast = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = mat !== lit;
    return m;
  }
}
export function canvasTexture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const halo = canvasTexture(128, 128, (ctx) => {
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.18, 0.65],
    [0.5, 0.2],
    [1, 0],
  ])
    grad.addColorStop(p, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
});
export function glow(x, y, z, w, h, color, opacity) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  s.scale.set(w, h, 1);
  s.position.set(x, y, z);
  return s;
}
const shadowMat = new T.MeshBasicMaterial({
  map: halo,
  color: 0x08091b,
  depthWrite: false,
  transparent: true,
  opacity: 0.96,
});
export function shade(w, l) {
  let m = new T.Mesh(new T.PlaneGeometry(w, l), shadowMat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}
export { random } from './random.js';
