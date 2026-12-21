import * as T from 'three';
import { random } from './random.js';

// The bike catches the diamond a metre before its center. Scatter shards beside the rider.
export function pickupEffects(scene) {
  const rng = random(680),
    count = 22;
  const material = new T.MeshBasicMaterial({ color: 0x62faff });
  const mesh = new T.InstancedMesh(new T.OctahedronGeometry(1), material, count);
  mesh.frustumCulled = false;
  const motion = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new T.Color(i % 3 ? 0x35ddff : 0xffffff));
    return {
      dx: (i % 2 ? 1 : -1) * (0.8 + rng() * 3.3),
      dy: 1.6 + rng() * 4.5,
      dz: rng() * 4,
      spin: rng() * 15,
    };
  });
  const m = new T.Object3D();
  scene.add(mesh);
  let start = -10,
    lastCount = 0,
    offset;
  return (s) => {
    if (!s.collected) start = -10;
    if (s.collected > lastCount) {
      offset = s.diamonds[s.nextDiamond - 1].x;
      start = s.time;
    }
    lastCount = s.collected;
    const t = s.time - start;
    mesh.visible = t >= 0 && t < 0.38;
    if (!mesh.visible) return;
    motion.forEach((v, i) => {
      m.position.set(s.route.center(s.d) + offset + v.dx * t, 0.95 + v.dy * t - 8 * t * t, -s.d + v.dz * t);
      m.rotation.set(t * v.spin, t * 6, i + t * 4);
      m.scale.set(0.031, 0.084, 0.032).multiplyScalar(1 - t / 0.38);
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// Streaks stay near the edges of the viewport so the traffic remains legible.
export function makeWind() {
  const ctx = document.getElementById('wind').getContext('2d');
  const rng = random(133);
  const rays = Array.from({ length: 64 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (0.3 + rng() * 0.31),
    y: rng() - 0.43,
    phase: rng(),
    speed: 1 + rng(),
    size: 0.035 + rng() * 0.21,
  }));
  let visible = false;
  return (s) => {
    const intensity = Math.min(1, s.boostEffect * 0.9 + Math.max(0, (s.speed - 61) / 74));
    if (!visible && intensity < 0.02) return;
    const w = innerWidth,
      h = innerHeight;
    if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
      ctx.canvas.width = w;
      ctx.canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    visible = intensity >= 0.02;
    if (!visible) return;
    for (const r of rays) {
      const f = (r.phase + s.time * r.speed * 2) % 1;
      const scale = 0.76 + f * 0.9;
      const x = w * (0.5 + r.x * scale),
        y = h * (0.41 + r.y * scale);
      ctx.strokeStyle = 'rgba(193,244,255,' + 0.51 * intensity * Math.sin(f * Math.PI) + ')';
      ctx.lineWidth = 0.8 + r.size * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * r.x * r.size * intensity, y + h * r.y * r.size * intensity);
      ctx.stroke();
    }
  };
}
