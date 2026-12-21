import * as T from 'three';
import { canvasTexture, glow } from './shapes.js';

const ink = 0x090e19,
  shadow = 0x141b29,
  carbon = 0x232937,
  satin = 0x434e64,
  silver = 0xabb7c9,
  white = 0xf4f8ff,
  gold = 0xffaf28,
  ice = 0x99f4ff;
const marks = new Map();

// The four corners follow the actual surface of each panel, starting at top left.
export function decal(frame, word, ...corners) {
  if (!marks.has(word)) {
    const map = canvasTexture(512, 192, (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.transform(1, -0.012, -0.24, 1, 0, 0);
      ctx.textAlign = 'center';
      ctx.font = '900 178px Arial';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#070c16';
      ctx.strokeText(word, 0, 62, 439);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(word, 0, 62, 439);
    });
    marks.set(word, new T.MeshBasicMaterial({ map, alphaTest: 0.42, side: T.DoubleSide }));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  frame.add(new T.Mesh(geometry, marks.get(word)));
}

// Curve the windscreen and front fender over a series of cross sections.
function screen(p) {
  const at = (u, t) => [
    u * (0.186 + 0.022 * Math.sin(t * Math.PI) - 0.026 * t),
    1.005 + 0.268 * t - u * u * (0.036 + 0.022 * t),
    -0.985 + 0.397 * t + u * u * (0.133 - 0.03 * t) - 0.039 * Math.sin(Math.PI * t),
  ];
  for (let k = 0; k < 16; k++) {
    const u = k / 8 - 1,
      v = u + 0.125;
    for (let j = 0; j < 6; j++) {
      const a = j / 6,
        b = (j + 1) / 6;
      const c =
        Math.abs(u + 0.0625) > 0.85
          ? ink
          : j < 2
            ? 0x0d1625
            : [0x111e32, 0x152336, 0x21344d, 0x304760][j - 2];
      p.quad(at(u, a), at(v, a), at(v, b), at(u, b), c);
    }
    p.rod(at(u, 1), at(v, 1), 0.004, 0x7f96ac, 5);
  }
  for (const s of [-1, 1]) {
    p.rod(at(s, 0.13), at(s, 1), 0.009, shadow);
    p.tri(at(s * 0.69, 0.52), at(s * 0.66, 0.985), at(s * 0.76, 0.98), 0x55718a);
    for (const t of [0.22, 0.49, 0.77]) p.ball(...at(s * 0.94, t), 0.014, 0.014, 0.014, silver, 0, 0, 0, 8);
  }
}

export function mudguard(p, paint) {
  const point = (a, x, r) => [x, 0.331 + Math.cos(a) * r, -0.74 + Math.sin(a) * r];
  for (let k = 0; k < 18; k++) {
    const a = -0.84 + k * 0.126,
      b = a + 0.126;
    for (const s of [-1, 1]) {
      const profiles = [
        [0, 0.378],
        [s * 0.057, 0.37],
        [s * 0.097, 0.344],
        [s * 0.097, 0.322],
      ];
      for (let i = 0; i < 3; i++) {
        const [x, r] = profiles[i],
          [y, q] = profiles[i + 1];
        p.quad(
          point(a, x, r),
          point(b, x, r),
          point(b, y, q),
          point(a, y, q),
          i === 2 ? ink : k > 11 ? carbon : i === 0 ? paint.color : paint.shade,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = 0.149 * s;
    p.quad([x, 0.662, -0.808], [x, 0.606, -0.662], [x, 0.389, -0.677], [x, 0.389, -0.741], carbon);
    p.tri([x * 1.02, 0.627, -0.784], [x * 1.02, 0.566, -0.725], [x * 1.02, 0.443, -0.72], paint.color);
    p.rod([s * 0.112, 0.332, -0.74], [s * 0.112, 0.49, -0.679], 0.041, shadow, 12);
    p.rod([s * 0.112, 0.487, -0.679], [s * 0.112, 0.764, -0.574], 0.029, silver, 12);
    p.rod([s * 0.112, 0.626, -0.626], [s * 0.112, 1.008, -0.479], 0.037, gold, 12);
    for (const y of [0.629, 0.69, 0.712])
      p.ring(s * 0.112, y, -0.626 + (y - 0.626) * 0.385, 0.037, 0.004, ink, 0.37, 0, 0, 14);
    p.rod([s * 0.162, 0.352, -0.743], [s * 0.17, 0.352, -0.743], 0.014, silver);
  }
}

// A sharp central ram-air intake separates the two swept projector housings.
function nose(frame, p, l, paint) {
  const { color, shade } = paint;
  screen(p);
  p.shell(
    [
      [-1.087, 0.814, 0.904, 0.052, 0.078],
      [-0.933, 0.77, 1.04, 0.237, 0.194],
      [-0.727, 0.723, 1.068, 0.264, 0.224],
      [-0.47, 0.676, 0.993, 0.205, 0.172],
    ],
    shadow,
  );
  p.shell(
    [
      [-1.101, 0.893, 0.913, 0.073, 0.09],
      [-0.954, 0.96, 1.048, 0.148, 0.16],
      [-0.791, 0.99, 1.084, 0.196, 0.216],
    ],
    color,
  );
  p.shell(
    [
      [-1.102, 0.808, 0.89, 0.049, 0.084],
      [-1.046, 0.784, 0.92, 0.092, 0.119],
    ],
    ink,
  );
  for (let j = 0; j < 4; j++) p.box(0, 0.824 + j * 0.016, -1.104, 0.086 + j * 0.012, 0.004, 0.005, satin);
  p.box(0, 0.85, -1.108, 0.009, 0.073, 0.008, carbon);
  decal(
    frame,
    '16',
    [0.103, 1.038, -0.977],
    [-0.103, 1.038, -0.977],
    [-0.088, 0.955, -1.068],
    [0.088, 0.955, -1.068],
  );
  for (const s of [-1, 1]) {
    const A = (x, y, z) => [s * x, y, z];
    const a = A(0.075, 0.899, -1.111),
      b = A(0.189, 0.931, -1.035),
      c = A(0.328, 1.023, -0.839);
    const d = A(0.291, 0.887, -0.904),
      e = A(0.14, 0.825, -1.047),
      f = A(0.069, 0.827, -1.099);
    const crown = A(0.204, 1.074, -0.797),
      tip = A(0.354, 0.955, -0.745);
    const cheek = A(0.334, 0.819, -0.765),
      chin = A(0.052, 0.789, -1.066);
    p.quad(a, b, e, f, ink);
    p.quad(b, c, d, e, ink);
    p.tri(a, b, A(0.127, 0.994, -1.024), color);
    p.tri(a, A(0.127, 0.994, -1.024), A(0.074, 0.926, -1.095), color);
    p.quad(A(0.127, 0.994, -1.024), b, c, crown, color);
    p.quad(A(0.074, 0.926, -1.095), A(0.127, 0.994, -1.024), crown, A(0.144, 1.044, -0.928), color);
    p.quad(crown, c, tip, A(0.237, 1.044, -0.576), color);
    p.quad(c, d, cheek, tip, shade);
    p.quad(f, e, A(0.17, 0.787, -1.009), chin, color);
    p.quad(e, d, cheek, A(0.17, 0.787, -1.009), color);
    p.quad(chin, A(0.17, 0.787, -1.009), cheek, A(0.211, 0.745, -0.767), ink);
    p.tri(chin, [0, 0.81, -1.102], [0, 0.767, -0.982], carbon);
    p.tri(A(0.134, 0.99, -1.035), A(0.224, 1.058, -0.883), A(0.173, 0.991, -1.003), carbon);
    p.tri(A(0.151, 0.98, -1.031), A(0.298, 1.024, -0.884), A(0.185, 0.972, -1.009), white);
    // Tapered LED running lights over recessed twin lenses.
    const line = [A(0.084, 0.889, -1.117), A(0.191, 0.918, -1.05), A(0.31, 0.995, -0.897)];
    const low = [A(0.1, 0.873, -1.11), A(0.197, 0.901, -1.045), A(0.31, 0.992, -0.897)];
    for (let j = 0; j < 2; j++) {
      l.quad(line[j], line[j + 1], low[j + 1], low[j], 0xf1ffff);
      l.rod(low[j], low[j + 1], 0.004, ice, 6);
    }
    l.tri(line[2], A(0.26, 0.929, -0.978), A(0.27, 0.929, -0.973), ice);
    p.ball(...A(0.171, 0.87, -1.039), 0.092, 0.074, 0.052, 0x344968, 0, -s * 0.57, 0, 16);
    p.ring(...A(0.171, 0.87, -1.063), 0.031, 0.006, satin, 0, -s * 0.57);
    l.ring(...A(0.171, 0.87, -1.071), 0.022, 0.004, ice, 0, -s * 0.57);
    l.ball(...A(0.171, 0.87, -1.073), 0.032, 0.029, 0.02, white, 0, -s * 0.57);
    frame.add(glow(...A(0.173, 0.885, -1.098), 0.28, 0.15, 0x6bdfff, 0.55));
    // Carbon winglets with a return fin and a painted leading edge.
    p.quad(
      A(0.185, 0.806, -1.006),
      A(0.387, 0.837, -0.832),
      A(0.408, 0.852, -0.733),
      A(0.264, 0.79, -0.786),
      carbon,
    );
    p.quad(
      A(0.185, 0.806, -1.006),
      A(0.387, 0.837, -0.832),
      A(0.391, 0.818, -0.82),
      A(0.218, 0.775, -0.921),
      ink,
    );
    p.quad(
      A(0.387, 0.837, -0.832),
      A(0.408, 0.852, -0.733),
      A(0.425, 0.902, -0.733),
      A(0.409, 0.875, -0.823),
      shadow,
    );
    p.rod(A(0.389, 0.838, -0.832), A(0.413, 0.884, -0.8), 0.005, color);
    p.rod(A(0.195, 0.802, -1.001), A(0.388, 0.835, -0.834), 0.004, silver);
    // Angular mirrors with integrated turn indicators.
    p.rod(A(0.202, 1.056, -0.763), A(0.357, 1.159, -0.75), 0.022, ink, 6, 0.013);
    p.shell(
      [
        [-0.805, 1.148, 1.187, 0.058, 0.071, 0.42 * s],
        [-0.75, 1.134, 1.211, 0.105, 0.094, 0.425 * s],
        [-0.705, 1.143, 1.212, 0.091, 0.086, 0.428 * s],
      ],
      ink,
    );
    p.ball(...A(0.426, 1.178, -0.701), 0.151, 0.055, 0.019, 0x7795a8, 0, 0, s * 0.07);
    l.rod(A(0.38, 1.165, -0.81), A(0.468, 1.178, -0.81), 0.006, 0xffa632, 5);
  }
}

function fairing(frame, p, paint) {
  const { color, shade } = paint;
  // Exposed radiator and engine sit behind the fork and inside the side vents.
  p.shell(
    [
      [-0.388, 0.246, 0.75, 0.146, 0.22],
      [-0.29, 0.172, 0.859, 0.224, 0.232],
      [0.132, 0.205, 0.802, 0.191, 0.195],
      [0.3, 0.406, 0.707, 0.117, 0.153],
    ],
    ink,
  );
  for (let j = 0; j < 15; j++) p.box(0, 0.422 + j * 0.019, -0.393, 0.349, 0.006, 0.016, 0x394454);
  p.shell(
    [
      [-0.59, 0.754, 0.889, 0.149],
      [-0.349, 0.702, 1.031, 0.233, 0.223],
      [-0.176, 0.722, 1.052, 0.235, 0.198],
      [0.063, 0.745, 0.863, 0.158],
    ],
    color,
    0.31,
  );
  p.shell(
    [
      [-0.39, 0.19, 0.295, 0.208],
      [-0.225, 0.149, 0.24, 0.232],
      [0.274, 0.15, 0.22, 0.164],
      [0.442, 0.223, 0.238, 0.115],
    ],
    shadow,
  );
  for (const s of [-1, 1]) {
    const A = (x, y, z) => [s * x, y, z];
    p.rod(A(0.211, 0.451, -0.043), A(0.279, 0.451, -0.043), 0.166, carbon, 16);
    p.rod(A(0.273, 0.451, -0.043), A(0.284, 0.451, -0.043), 0.129, 0x706254, 16);
    p.rod(A(0.283, 0.451, -0.043), A(0.292, 0.451, -0.043), 0.096, shadow, 16);
    for (let i = 0; i < 10; i++)
      p.ball(
        ...A(0.286, 0.451 + 0.112 * Math.sin(i * 0.628), -0.043 + 0.112 * Math.cos(i * 0.628)),
        0.014,
        0.015,
        0.015,
        silver,
        0,
        0,
        0,
        6,
      );
    p.rod(A(0.186, 0.839, -0.39), A(0.202, 0.443, 0.111), 0.051, satin, 5);
    p.rod(A(0.188, 0.539, 0.098), A(0.187, 0.762, 0.336), 0.036, satin, 5);
    // Shell panels follow the fork rake and leave daylight over the front tire.
    const front = A(0.354, 0.955, -0.745),
      top = A(0.237, 1.044, -0.576),
      nose = A(0.334, 0.819, -0.765);
    const shoulder = A(0.328, 0.887, -0.414),
      rear = A(0.261, 0.891, -0.087);
    const tip = A(0.326, 0.706, -0.347),
      cut = A(0.295, 0.635, -0.488);
    p.quad(front, top, shoulder, nose, color);
    p.tri(shoulder, top, rear, shade);
    p.quad(nose, shoulder, rear, tip, color);
    p.tri(nose, tip, cut, shade);
    p.quad(A(0.216, 0.755, -0.697), nose, cut, A(0.211, 0.628, -0.434), shadow);
    p.quad(cut, tip, A(0.294, 0.455, -0.197), A(0.294, 0.543, -0.386), ink);
    p.tri(A(0.3, 0.603, -0.439), A(0.326, 0.666, -0.358), A(0.299, 0.506, -0.25), satin);
    p.tri(A(0.301, 0.572, -0.412), A(0.323, 0.62, -0.341), A(0.299, 0.485, -0.25), carbon);
    p.quad(
      A(0.294, 0.543, -0.386),
      A(0.294, 0.455, -0.197),
      A(0.253, 0.302, 0.041),
      A(0.283, 0.267, -0.305),
      color,
    );
    p.tri(A(0.294, 0.543, -0.386), A(0.283, 0.267, -0.305), A(0.172, 0.303, -0.407), shade);
    p.quad(
      A(0.283, 0.267, -0.305),
      A(0.253, 0.302, 0.041),
      A(0.184, 0.224, 0.324),
      A(0.237, 0.152, -0.261),
      shade,
    );
    p.tri(A(0.294, 0.292, -0.302), A(0.301, 0.35, -0.308), A(0.266, 0.24, 0.231), white);
    p.tri(A(0.337, 0.778, -0.611), A(0.323, 0.697, -0.486), A(0.309, 0.677, -0.341), white);
    p.tri(A(0.337, 0.913, -0.523), A(0.337, 0.875, -0.57), A(0.274, 0.892, -0.128), ink);
    // Panel-mounted race identification, readable from either side.
    const edge = [
      A(0.363, 0.901, -0.691),
      A(0.326, 0.88, -0.359),
      A(0.336, 0.765, -0.359),
      A(0.353, 0.785, -0.691),
    ];
    decal(frame, 'R-16', ...(s === -1 ? edge : [edge[1], edge[0], edge[3], edge[2]]));
  }
}
export function r16(frame, parts, lights, paint) {
  mudguard(parts, paint);
  fairing(frame, parts, paint);
  nose(frame, parts, lights, paint);
  parts.box(0, 0.905, 0.958, 0.214, 0.083, 0.019, ink, 0.32);
  decal(frame, 'R-16', [-0.1, 0.936, 0.985], [0.1, 0.936, 0.985], [0.1, 0.869, 0.963], [-0.1, 0.869, 0.963]);
  for (const s of [-1, 1]) {
    const A = (x, y, z) => [s * x, y, z];
    parts.rod(A(0.096, 0.927, 0.97), A(0.096, 0.927, 0.981), 0.006, silver);
    parts.quad(
      A(0.265, 0.937, 0.519),
      A(0.204, 1.05, 0.861),
      A(0.208, 1.005, 0.836),
      A(0.258, 0.893, 0.547),
      shadow,
    );
    parts.tri(A(0.267, 0.962, 0.519), A(0.214, 1.059, 0.837), A(0.264, 0.932, 0.563), white);
    parts.tri(A(0.267, 0.922, 0.541), A(0.217, 1.018, 0.815), A(0.267, 0.901, 0.555), paint.shade);
    parts.rod(A(0.306, 0.403, 0.515), A(0.311, 0.412, 0.545), 0.099, ink, 12);
    parts.rod(A(0.315, 0.434, 0.623), A(0.318, 0.444, 0.65), 0.101, silver, 12);
    parts.rod(A(0.318, 0.444, 0.65), A(0.321, 0.449, 0.668), 0.1, paint.color, 12);
  }
}
