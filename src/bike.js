import * as T from 'three';
import { customBody } from './models.js';
import { r16 } from './r16.js';
import { Parts, metal, lit, glow, shade } from './shapes.js';

export const paints = [
  { name: 'Racing Red', color: 0xff1624, shade: 0xab0318, points: 0 },
  { name: 'Arctic Blue', color: 0x00baff, shade: 0x1251be, points: 0 },
  { name: 'Volt Green', color: 0xadff24, shade: 0x3a8c23, points: 100 },
  { name: 'Ultraviolet', color: 0xae50ff, shade: 0x5023aa, points: 300 },
  { name: 'Apex Gold', color: 0xffc332, shade: 0xd47107, points: 750 },
];
const rubber = 0x10111b,
  leather = 0x202132,
  black = 0x090a12,
  steel = 0x8892a4,
  alloy = 0x41495e,
  white = 0xfff5e6;
const sides = [-1, 1];
function wheel(back, red, model) {
  const p = new Parts(),
    width = back ? 0.265 : 0.159;
  const path = [
    [0.18, -0.43],
    [0.26, -0.5],
    [0.294, -0.47],
    [0.318, -0.34],
    [0.33, -0.15],
    [0.331, 0.15],
    [0.318, 0.34],
    [0.294, 0.47],
    [0.26, 0.5],
    [0.18, 0.43],
  ];
  const point = ([r, x], a) => [x * width, 0.002 + r * Math.sin(a), r * Math.cos(a)];
  for (let i = 0; i < 48; i++) {
    let a = (i * Math.PI) / 24,
      b = a + Math.PI / 24;
    for (let j = 1; j < path.length; j++)
      p.quad(
        point(path[j - 1], a),
        point(path[j], a),
        point(path[j], b),
        point(path[j - 1], b),
        j === 5 ? 0x22212a : rubber,
      );
    if (i % 2 === 0)
      for (const s of sides) {
        const f = (x, r, k) => point([r, x * s], a + k * s);
        p.quad(f(0.05, 0.332, 0), f(0.35, 0.32, 0.11), f(0.35, 0.32, 0.14), f(0.05, 0.332, 0.024), black);
      }
  }
  for (const s of sides) {
    const x = width * 0.43 * s;
    p.ring(x, 0, 0, 0.211, 0.012, red, 0, Math.PI / 2);
    p.ring(x, 0, 0, 0.19, 0.018, leather, 0, Math.PI / 2);
    const rotor = back ? 0.117 : 0.148;
    for (let i = 0; i < 32; i++) {
      const at = (r, j) => [
        x + s * 0.014,
        r * Math.cos((j * Math.PI) / 16),
        r * Math.sin((j * Math.PI) / 16),
      ];
      p.quad(
        at(rotor + 0.012, i),
        at(rotor + 0.012, i + 1),
        at(rotor - 0.02, i + 1),
        at(rotor - 0.02, i),
        steel,
      );
      const bolt = at(rotor, i);
      bolt[0] += s * 0.002;
      p.rod(bolt, [bolt[0] + s * 0.003, bolt[1], bolt[2]], 0.005, rubber, 5);
    }
    const count = model === 'comet' ? 9 : model === 'viper' ? 3 : 5;
    if (model === 'phantom') {
      p.rod([0, 0, 0], [x, 0, 0], 0.194, leather, 32);
      p.ring(x * 1.02, 0, 0, 0.177, 0.006, 0x00ffff, 0, Math.PI / 2);
    }
    for (let i = 0; i < count; i++) {
      let a = (i * Math.PI * 2) / count;
      const at = (r, t) => [x, r * Math.cos(t), r * Math.sin(t)];
      p.rod(at(0, 0), at(0.093, a), 0.019, leather, 5);
      for (const k of sides)
        p.rod(at(0.087, a), at(0.19, a + k * (1.2 / count)), 0.012, model === 'viper' ? 0xed9322 : alloy, 5);
      p.rod(at(0.046, a), at(rotor, a + 0.21), 0.014, 0x917557, 6);
    }
  }
  p.rod([-width * 0.7, 0, 0], [width * 0.7, 0, 0], 0.052, steel);
  const mesh = p.mesh();
  mesh.position.set(0, 0.331, back ? 0.74 : -0.74);
  return mesh;
}
function rider({ color: red, shade: cherry }) {
  let p = new Parts();
  // Tucked racing posture, segmented leather, knee sliders and boots.
  p.ball(0, 0.902, 0.198, 0.49, 0.3, 0.42, black, -0.2);
  p.ball(0, 1.119, -0.098, 0.527, 0.437, 0.865, leather, 0.64, 0, 0, 18);
  p.ball(0, 1.23, -0.24, 0.63, 0.35, 0.428, rubber, 0.58);
  p.ball(0, 1.295, -0.061, 0.263, 0.175, 0.43, rubber, 0.62);
  p.ball(0, 1.328, -0.033, 0.186, 0.133, 0.365, leather, 0.62);
  for (let k of [0, 0.052])
    for (let s of sides) {
      p.rod(
        [0, 1.262 + k, 0.119 - k * 0.66],
        [s * 0.079, 1.316 + k, 0.062 - k * 0.66],
        0.017,
        k ? white : red,
        5,
      );
    }
  p.ball(0, 1.034, 0.127, 0.496, 0.235, 0.331, black, 0.54);
  for (let s of sides) {
    const A = (x, y, z) => [s * x, y, z];
    p.rod(A(0.144, 0.915, 0.18), A(0.268, 0.686, -0.214), 0.134, leather, 12, 0.1);
    p.ball(...A(0.258, 0.761, -0.094), 0.123, 0.186, 0.41, red, 0.54, s * -0.19);
    p.ball(...A(0.289, 0.67, -0.211), 0.143, 0.17, 0.175, rubber);
    p.rod(A(0.267, 0.64, -0.18), A(0.258, 0.485, 0.269), 0.084, rubber, 12, 0.069);
    p.rod(A(0.264, 0.62, -0.096), A(0.261, 0.534, 0.176), 0.091, alloy, 10, 0.073);
    p.rod(A(0.264, 0.582, 0.026), A(0.261, 0.551, 0.121), 0.093, red, 10, 0.085);
    p.ball(...A(0.257, 0.455, 0.18), 0.162, 0.151, 0.331, black, 0.19);
    p.rod(A(0.263, 0.612, -0.124), A(0.262, 0.5, 0.202), 0.087, rubber, 10, 0.068);
    p.rod(A(0.269, 0.476, 0.26), A(0.269, 0.445, 0.073), 0.069, leather, 10, 0.06);
    p.box(...A(0.258, 0.447, 0.329), 0.108, 0.049, 0.015, steel);
    p.ball(...A(0.248, 1.245, -0.246), 0.212, 0.249, 0.276, red, 0.52);
    p.rod(A(0.252, 1.248, -0.243), A(0.402, 1.005, -0.187), 0.108, rubber, 12, 0.078);
    p.rod(A(0.283, 1.2, -0.224), A(0.333, 1.123, -0.21), 0.107, red, 12, 0.096);
    p.rod(A(0.333, 1.123, -0.21), A(0.35, 1.097, -0.201), 0.097, white, 12, 0.094);
    p.ball(...A(0.398, 1.01, -0.18), 0.177, 0.165, 0.181, leather);
    p.rod(A(0.4, 1.006, -0.178), A(0.341, 0.98, -0.575), 0.085, red, 10, 0.052);
    p.ball(...A(0.343, 0.978, -0.573), 0.139, 0.132, 0.187, black);
    p.rod(A(0.22, 1.306, -0.182), A(0.197, 1.116, 0.126), 0.056, red, 10, 0.037);
    p.rod(A(0.192, 1.109, 0.132), A(0.131, 1.001, 0.266), 0.037, cherry, 10, 0.017);
    // Inlaid shoulder chevrons.
    p.rod(A(0.206, 1.296, -0.058), A(0.116, 1.16, 0.164), 0.022, white, 6);
    p.rod(A(0.19, 1.231, 0.062), A(0.083, 1.092, 0.245), 0.016, red, 6);
  }
  for (let k = 0; k < 4; k++)
    p.box(0, 1.018 + k * 0.023, 0.294 - k * 0.019, 0.21 + k * 0.014, 0.014, 0.021, alloy, 0.61);
  p.rod([0, 1.275, -0.347], [0, 1.45, -0.402], 0.12, black);
  // Helmet shell with carbon lower rim, painted crown, vents and rear aero lip.
  p.ball(0, 1.499, -0.409, 0.391, 0.402, 0.449, rubber, 0.16, 0, 0, 24);
  p.ball(0, 1.544, -0.401, 0.4, 0.36, 0.457, red, 0.18, 0, 0, 24);
  p.ball(0, 1.48, -0.483, 0.413, 0.192, 0.359, 0x0c1322, 0.13, 0, 0, 24);
  // Mirrored face shield with a dark chin bar and a reflected strip of sky.
  const visor = (a, h) => [
    (0.212 - h * h * 1.78) * Math.sin(a),
    1.486 + h - 0.018 * Math.cos(a),
    -0.458 - (0.224 - h * h * 2.6) * Math.cos(a),
  ];
  const bands = [
    [-0.076, black],
    [-0.062, 0x121a2e],
    [-0.028, 0x1a3454],
    [0.013, 0x366486],
    [0.035, 0x75b8ce],
    [0.042, 0x396485],
    [0.071, black],
    [0.081],
  ];
  for (let i = 0; i < 24; i++) {
    const a = -1.42 + (i * 2.84) / 24,
      b = a + 2.84 / 24;
    for (let j = 0; j < bands.length - 1; j++) {
      const [h, c] = bands[j],
        t = bands[j + 1][0];
      p.quad(visor(a, h), visor(b, h), visor(b, t), visor(a, t), c);
    }
  }
  p.shell(
    [
      [-0.647, 1.346, 1.394, 0.068, 0.111],
      [-0.57, 1.303, 1.408, 0.138, 0.158],
      [-0.434, 1.324, 1.446, 0.174, 0.185],
    ],
    red,
  );
  p.box(0, 1.369, -0.651, 0.098, 0.026, 0.009, black);
  for (const s of sides) {
    p.rod([s * 0.036, 1.345, -0.646], [s * 0.142, 1.376, -0.575], 0.008, white);
    p.rod([s * 0.198, 1.484, -0.474], [s * 0.217, 1.484, -0.474], 0.029, alloy, 12);
  }
  // Crown stripes share the helmet's curvature from visor to spoiler.
  const cap = (t, x) => {
    const f = Math.sqrt(1 - (x * x) / 0.041);
    const y = 0.185 * Math.cos(t) * f,
      z = 0.234 * Math.sin(t) * f;
    return [
      x,
      1.544 + y * Math.cos(0.18) - z * Math.sin(0.18),
      -0.401 + y * Math.sin(0.18) + z * Math.cos(0.18),
    ];
  };
  const stripes = [[-0.061, white], [-0.043, black], [-0.009, red], [0.009, black], [0.043, white], [0.061]];
  for (let j = 0; j < 32; j++) {
    const a = -1.55 + j * 0.094,
      b = a + 0.094;
    for (let i = 0; i < stripes.length - 1; i++) {
      const [x, c] = stripes[i],
        y = stripes[i + 1][0];
      p.quad(cap(a, x), cap(a, y), cap(b, y), cap(b, x), c);
    }
  }
  p.shell(
    [
      [-0.274, 1.533, 1.596, 0.165],
      [-0.171, 1.547, 1.576, 0.135],
      [-0.146, 1.56, 1.566, 0.097],
    ],
    leather,
  );
  for (let s of sides) {
    p.rod([s * 0.03, 1.421, -0.2], [s * 0.16, 1.469, -0.272], 0.014, white);
    p.box(s * 0.105, 1.501, -0.209, 0.066, 0.022, 0.025, black, 0, s * 0.45, s * 0.12);
  }
  return p.mesh(metal);
}
function jets([x, y, z]) {
  const group = new T.Group();
  const gas = new Parts();
  gas.rod([0, 0, 0], [0, 0, 0.96], 0.068, 0x0488ff, 10, 0.003);
  gas.rod([0, 0, 0], [0, 0, 0.65], 0.081, 0x19dbff, 10, 0.003);
  gas.rod([0, 0, 0], [0, 0, 0.38], 0.085, 0xedffff, 10, 0.004);
  const plume = gas.mesh(lit, false);
  for (const side of sides) {
    const jet = new T.Group();
    jet.position.set(side * x, y, z);
    jet.rotation.set(0.078, side * 0.05, 0);
    jet.add(
      plume.clone(),
      glow(0, 0, 0.12, 0.68, 0.65, 0x14bfff, 1.3),
      glow(0, 0, 0.56, 0.43, 0.64, 0x2577ff, 0.89),
    );
    group.add(jet);
  }
  return group;
}
export function makeBike(paint = paints[0], model = 'r16') {
  const red = paint.color;
  const base = new T.Group(),
    frame = new T.Group(),
    parts = new Parts(),
    lights = new Parts();
  const wheels = [wheel(false, red, model), wheel(true, red, model)];
  base.add(shade(1.6, 3.7), frame);
  const contact = shade(0.6, 1.22);
  contact.position.z = 0.74;
  contact.position.y = 0.016;
  base.add(contact);
  const stock = model === 'r16';
  let outlet = [0.33, 0.518, 0.913];
  if (stock) r16(frame, parts, lights, paint);
  else outlet = customBody(model, frame, parts, lights, paint);
  parts.shell(
    [
      [-0.111, 0.733, 0.855, 0.24],
      [0.296, 0.7, 0.872, 0.245],
      [0.805, 0.91, 1.047, 0.151],
    ],
    black,
  );
  if (stock) {
    parts.shell(
      [
        [0.214, 0.7, 0.863, 0.211],
        [0.509, 0.81, 1.024, 0.262],
        [0.836, 0.93, 1.075, 0.206],
        [0.942, 0.966, 1.064, 0.141],
      ],
      red,
    );
    parts.shell(
      [
        [0.258, 0.859, 0.881, 0.194],
        [0.527, 1.01, 1.045, 0.185],
        [0.814, 1.07, 1.085, 0.123],
      ],
      rubber,
    );
    parts.shell(
      [
        [0.772, 0.92, 1.017, 0.21],
        [0.958, 0.96, 1.047, 0.153],
      ],
      black,
    );
  }
  parts.ball(0, 0.637, 0.496, 0.349, 0.102, 0.484, rubber, 0.195);
  for (let s of sides) {
    const A = (x, y, z) => [s * x, y, z];
    parts.rod(A(0.194, 0.385, 0.189), A(0.348, 0.385, 0.189), 0.022, steel);
    parts.rod(A(0.199, 0.58, 0.238), A(0.244, 0.39, 0.191), 0.023, alloy);
    parts.rod(A(0.084, 0.33, -0.74), A(0.15, 0.33, -0.74), 0.036, alloy);
    parts.rod(A(0.117, 0.362, -0.733), A(0.121, 0.486, -0.679), 0.05, black);
    parts.rod(A(0.133, 0.305, -0.634), A(0.133, 0.379, -0.626), 0.032, red);
    parts.rod(A(0.174, 0.334, 0.777), A(0.172, 0.464, -0.034), 0.059, alloy, 6, 0.106);
    parts.rod(A(0.172, 0.326, 0.764), A(0.175, 0.571, 0.026), 0.041, rubber);
    parts.rod(A(0.13, 0.33, 0.74), A(0.205, 0.33, 0.74), 0.033, steel);
    parts.rod(A(0.147, 0.638, 0.39), A(0.224, 0.816, 0.665), 0.034, alloy);
    parts.rod(A(0.154, 0.914, -0.622), A(0.391, 0.978, -0.575), 0.025, alloy);
    if (!stock) continue;
    parts.rod(A(0.153, 0.301, 0.021), A(0.317, 0.394, 0.544), 0.046, 0x99796b);
    parts.rod(A(0.294, 0.357, 0.379), A(0.328, 0.497, 0.849), 0.09, alloy, 10, 0.095);
    parts.rod(A(0.31, 0.425, 0.614), A(0.328, 0.504, 0.87), 0.098, leather, 10, 0.096);
    parts.rod(A(0.323, 0.488, 0.813), A(0.329, 0.509, 0.885), 0.1, steel, 10, 0.094);
    parts.rod(A(0.329, 0.504, 0.871), A(0.33, 0.518, 0.909), 0.074, black, 12);
    parts.ring(...A(0.33, 0.515, 0.905), 0.071, 0.006, alloy, -0.28);
    parts.rod(A(0.118, 0.926, 0.803), A(0.26, 0.904, 0.79), 0.021, black);
    lights.ball(...A(0.265, 0.903, 0.787), 0.081, 0.032, 0.054, 0xff690b);
    lights.rod(A(0.008, 0.978, 0.964), A(0.151, 1.026, 0.962), 0.024, 0xff0022, 6);
    lights.rod(A(0.012, 0.989, 0.983), A(0.134, 1.029, 0.982), 0.009, 0xffcfad, 6);
    lights.rod(A(0.151, 1.026, 0.96), A(0.214, 1.031, 0.83), 0.018, 0xff1234);
  }
  const flare = glow(0, 1, 1.012, 0.91, 0.41, 0xff0620, 0.68),
    suit = rider(paint),
    exhaust = jets(outlet);
  frame.add(parts.mesh(metal), lights.mesh(lit, false), ...wheels, flare, suit, exhaust);
  return {
    base,
    update(s) {
      exhaust.visible = s.boostEffect > 0.05;
      for (const [i, jet] of exhaust.children.entries()) {
        jet.scale.z = s.boostEffect * (0.94 + 0.16 * Math.sin(s.time * 65 + i * 2));
        jet.scale.x = jet.scale.y = Math.sqrt(s.boostEffect);
      }
      wheels.forEach((w) => (w.rotation.x = -s.d / 0.331));
      frame.rotation.z = -s.lean;
      frame.position.y = 0.016 * Math.abs(s.lean) + 0.002 * Math.sin(s.d * 1.4);
      frame.rotation.x = s.pitch;
      suit.position.x = s.lean * 0.13;
      suit.position.y = -Math.min(0.092, s.speed * 0.0014) + s.pitch * 0.6;
      suit.position.z = -s.speed * 0.0016;
      flare.material.opacity = s.brake ? 1.55 : 0.61;
      flare.scale.x = s.brake ? 1.25 : 0.91;
    },
  };
}
