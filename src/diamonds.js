import * as T from 'three';
import { Parts, lit, glow, shade } from './shapes.js';

function createJewel() {
  const faces = new Parts();
  const lower = [0x037fea, 0x0cdfff, 0x176aff, 0x49eaff, 0x0397fd, 0x195aff, 0x47faff, 0x069cff];
  const upper = [0x6affff, 0xecffff, 0x42faff, 0xf7ffff, 0x3feaff, 0xbaffff, 0x88eaff, 0xffffff];
  function ring(i, r, y) {
    const a = (Math.PI * i) / 4;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  }
  for (let i = 0; i < 8; i++) {
    const left = ring(i, 0.47, 0.11),
      right = ring(i + 1, 0.47, 0.11);
    const a = ring(i + 0.5, 0.299, 0.327),
      b = ring(i + 1.5, 0.299, 0.327);
    faces.tri(left, right, [0, -0.45, 0], lower[i]);
    faces.tri(left, right, a, upper[i]);
    faces.tri(a, right, b, lower[(i + 1) % 8]);
    faces.tri(a, b, [0, 0.327, 0], 0xdfffff);
    faces.rod(left, right, 0.012, 0xf3ffff, 4);
    faces.rod(left, [0, -0.45, 0], 0.009, 0x8cfaff, 4);
  }
  const jewel = faces.mesh(lit, false);
  const glint = new Parts();
  for (let i = 0; i < 4; i++) {
    const tip = ring(i * 2, 0.16, 0);
    glint.tri([0, 0, 0], [tip[0], tip[2], 0], [tip[2] * 0.21, -tip[0] * 0.21, 0], 0xffffff);
    glint.tri([0, 0, 0], [tip[0], tip[2], 0], [-tip[2] * 0.21, tip[0] * 0.21, 0], 0xffffff);
  }
  const sparkle = glint.mesh(lit, false);
  sparkle.position.set(0.29, 0.27, 0.29);
  const aura = glow(0, 0, -0.04, 1.84, 1.84, 0x27dfff, 0.73);
  const pool = glow(0, 0.035, 0, 1.74, 0.27, 0x13efff, 0.84);
  const base = new T.Group();
  base.add(jewel, sparkle, aura, pool, shade(1.68, 1.25));
  return base;
}

// The closest two trails and their effects share geometry and materials.
export function makeDiamonds(scene) {
  const model = createJewel();
  const pool = Array.from({ length: 9 }, () => {
    const group = model.clone();
    scene.add(group);
    return group;
  });
  return (ride) => {
    for (let i = 0; i < pool.length; i++) {
      const group = pool[i],
        gem = ride.diamonds[ride.nextDiamond + i];
      group.visible = !!gem && gem.d - ride.d < 155;
      if (!group.visible) continue;
      const [jewel, sparkle, aura] = group.children;
      const phase = ride.time * 3.1 + gem.d * 0.08;
      group.position.set(ride.route.center(gem.d) + gem.x, 0, -gem.d);
      const y = 0.91 + 0.075 * Math.sin(phase);
      jewel.rotation.y = phase * 0.61;
      jewel.position.y = aura.position.y = y;
      sparkle.position.y = y + 0.27;
      sparkle.scale.setScalar(0.67 + 0.49 * Math.cos(phase * 1.9));
    }
  };
}
