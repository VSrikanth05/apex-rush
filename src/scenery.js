// Roadside details are batched into the same 96 m sections as the guardrails.
const sides = [-1, 1];
function tower(p, l, r, s, z, x, h, w, depth) {
  const edge = x - (s * w) / 2,
    front = z + depth / 2;
  const neon = [0x54f5ff, 0xff48bf, 0x8e81ff, 0xffb472][Math.floor(r() * 4)];
  p.box(x, h / 2 - 3, z, w, h + 6, depth, r() < 0.5 ? 0x182040 : 0x332948);
  p.box(x, h + 1, z, w * 0.66, 2, depth * 0.68, 0x161735);
  if (r() < 0.4) {
    p.box(x, h + 4, z, 0.18, 8, 0.18, 0x414267);
    l.box(x, h + 8, z, 0.28, 0.5, 0.28, 0xff335c);
  }
  l.box(x, h - 0.1, z, w + 0.18, 0.26, depth + 0.18, neon);
  l.box(edge, h / 2, front, 0.2, h, 0.2, neon);
  const tint = r() < 0.55 ? 0xffdb9c : 0x78bff6;
  for (let y = 2; y < h - 2; y += 3.2) {
    const strip = r() < 0.24;
    if (strip) {
      l.box(x, y, z, w + 0.09, 0.24, depth + 0.09, neon);
    } else {
      for (let i = 0; i < 5; i++) {
        const col = r() < 0.36 ? tint : 0x324775;
        const t = (i - 2) * 0.19;
        const a = x + t * w,
          b = z + t * depth;
        l.quad(
          [a - w * 0.064, y, front + 0.04],
          [a + w * 0.064, y, front + 0.04],
          [a + w * 0.064, y + 1.14, front + 0.04],
          [a - w * 0.064, y + 1.14, front + 0.04],
          col,
        );
        l.quad(
          [edge - s * 0.04, y, b - depth * 0.061],
          [edge - s * 0.04, y, b + depth * 0.061],
          [edge - s * 0.04, y + 1.14, b + depth * 0.061],
          [edge - s * 0.04, y + 1.14, b - depth * 0.061],
          col,
        );
      }
    }
  }
}
function city(p, l, r, s, d) {
  const z = -d;
  // Intermittent open viaducts give way to street canyons.
  const open = (d > 810 && d < 1470) || (d > 3100 && d < 3690);
  if (d % 24 === 0) {
    const x = s * (open ? 43 : 19 + r() * 7);
    tower(p, l, r, s, z - 12, x, 12 + r() * 46, 10 + r() * 6, 18);
    if (!open) tower(p, l, r, s, z - 2, s * (44 + r() * 15), 33 + r() * 50, 18, 21);
  }
  const tint = s < 0 ? 0x4bdfff : 0xff4bce;
  l.box(s * 7.01, 0.595, z - 2, 0.06, 0.097, 4.01, tint);
  if (d % 16 === 0) {
    p.box(s * 7.8, 2.3, z, 0.21, 4.6, 0.25, 0x27304a);
    l.box(s * 7.8, 2.6, z + 0.14, 0.138, 3.96, 0.06, tint);
  }
  if (open) p.box(s * 26, -6, z - 2, 52, 0.35, 4.04, 0x0a173a);
  if (!open && d % 24 === 0) {
    p.box(s * 11, 0.04, z - 12, 6.9, 0.32, 24, 0x303451);
    p.box(s * 13, 2.36, z - 12, 4, 4.7, 23.8, 0x1f2a49);
    l.box(s * 10.94, 4.55, z - 12, 0.12, 0.23, 23.8, tint);
    for (let i = 0; i < 8; i++)
      l.box(s * 10.94, 2.3, z - i * 3 - 1.5, 0.12, 2.6, 2.69, i % 4 ? 0x535584 : 0xffc793);
  }
  if (d % 192 === 104) {
    p.box(s * 8.7, 4.1, z, 0.96, 8.2, 2, 0x152340);
    p.box(s * 4.5, 8.6, z, 9, 1.7, 3, 0x273044);
    for (let j = 0; j < 5; j++) l.box(s * 4.5, 8.02 + j * 0.285, z + 1.52, 9, 0.091, 0.05, tint);
  }
}

function desert(p, r, s, d) {
  const z = -d - 2;
  p.box(s * 46, -0.47, z, 78, 0.8, 4.04, 0xe5a465);
  if (d % 8 === 0) {
    const x = s * (10 + r() * 11);
    p.ball(x, 0.04, z, 1 + r() * 2, 0.68 + r(), 2.3, 0xae5e3f, 0.1, r(), 0.14, 6);
    for (let j = 0; j < 4; j++)
      p.rod(
        [x + s * 2, 0, z],
        [x + s * (2 + r() - 0.5), 0.45 + r() * 0.5, z + r() - 0.5],
        0.18,
        0x939134,
        5,
        0.018,
      );
  }
  if (d % 24 === 8) {
    const x = s * (9.6 + r() * 3),
      h = 2.6 + r() * 3.7;
    p.rod([x, -0.31, z], [x, h, z], 0.31, 0x397550, 8, 0.21);
    p.ball(x, h, z, 0.42, 0.48, 0.42, 0x4b8952);
    for (const k of sides) {
      const y = h * (0.32 + r() * 0.27),
        a = x + k * (0.72 + r() * 0.43),
        b = y + h * (0.2 + r() * 0.19);
      p.rod([x, y, z], [a, y + 0.26, z], 0.2, 0x386846);
      p.rod([a, y + 0.18, z], [a, b, z], 0.21, 0x568f54, 7, 0.155);
      p.ball(a, b, z, 0.31, 0.33, 0.31, 0x558e52);
    }
  }
  if (d % 32 === 0) {
    const canyon = (d > 990 && d < 1800) || (d > 2960 && d < 3820);
    const x = s * (canyon ? 32 : 46 + r() * 28),
      h = (canyon ? 24 : 7) + r() * 18,
      a = canyon ? 18 : 12 + r() * 15;
    const bands = [0x9c4935, 0xd06b3f, 0xce5733, 0x963529, 0xe58048, 0xf99f59];
    let y = -1,
      rad = a;
    for (let i = 0; i < bands.length; i++) {
      const top = y + h * [0.32, 0.09, 0.29, 0.051, 0.216, 0.039][i],
        next = rad * (i === 0 ? 0.72 : i === 4 ? 0.86 : 1);
      p.rod([x, y, z], [x, top, z], rad, bands[i], 8, next);
      rad = next;
      y = top;
    }
  }
  if (s === 1 && d % 48 === 0) {
    p.rod([15, -1, z], [15, 7.7, z], 0.16, 0x72453e);
    p.box(15, 7.28, z, 3, 0.145, 0.17, 0x663831);
    for (const x of [13.76, 15, 16.24]) {
      p.box(x, 7.43, z, 0.15, 0.29, 0.15, 0x303c44);
      const wire = (t) => [x, 7.56 - 1.06 * Math.sin(t * Math.PI), z - 48 * t];
      for (let i = 0; i < 8; i++) p.rod(wire(i / 8), wire((i + 1) / 8), 0.023, 0x30283a, 4);
    }
  }
}

function pine(p, x, z, h, base) {
  p.rod([x, base - 1, z], [x, base + h * 0.55, z], 0.19, 0x513f36, 6, 0.1);
  for (let j = 0; j < 3; j++) {
    const y = base + h * (0.16 + 0.206 * j),
      radius = h * (0.218 - 0.039 * j);
    p.rod([x, y, z], [x, y + h * 0.44, z], radius, [0x104440, 0x1d6052, 0x32765b][j], 7, 0.02);
    if (h > 8) p.rod([x, y + h * 0.115, z], [x, y + h * 0.46, z], radius * 0.801, 0xd5f1ff, 7, 0.01);
  }
}
function mountains(p, l, r, s, d, center) {
  const z = -d - 2;
  const viaduct = d >= 2240 && d < 2950;
  const tunnel = (d >= 1040 && d < 1152) || (d >= 3520 && d < 3664);
  if (viaduct) {
    p.box(s * 61, -7.9, z, 124, 0.5, 4.03, 0x2d95bc);
    if (d % 16 === 0) {
      p.box(s * 7.38, 1.29, z, 0.147, 2.54, 0.17, 0x344567);
      l.box(s * 7.38, 2.51, z, 0.184, 0.27, 0.24, 0xffac31);
    }
    p.box(s * 7.38, 2.09, z, 0.08, 0.082, 4.03, 0x45536a);
  } else {
    p.box(s * 43, -0.49, z, 72, 0.85, 4.04, 0xc5dae5);
    if (tunnel) {
      p.box(s * 9.65, 4.8, z, 3.5, 9.6, 4.1, 0x3f4a58);
      p.box(s * 4.6, 9.5, z, 9.3, 2.38, 4.1, 0x323b52);
      p.box(s * 7.46, 7.64, z, 1.74, 2.82, 4.1, 0x535c6a, 0, 0, s * 0.747);
      l.box(s * 7.81, 1.59, z, 0.16, 0.092, 4.01, 0xffb526);
      if (d % 12 === 0) l.box(s * 4.53, 8.29, z, 0.45, 0.17, 2.86, 0xfff4bc);
    } else if (d % 8 === 0) {
      pine(p, s * (11 + r() * 4), z, 4.3 + r() * 7, 0);
      p.ball(s * (9.4 + r() * 2), 0.08, z - 3, 3.4, 1 + r() * 3, 3.4, 0x707e90, 0.23, r(), 0, 6);
    }
  }
  if (d % 16 === 0) {
    const cliff = tunnel || (!viaduct && s * Math.sin(d / 161) > 0.17);
    const x = s * (cliff ? 24 : 51 + r() * 20),
      h = cliff ? 11 + r() * 19 : 15 + r() * 31;
    p.ball(x, -1, z, cliff ? 25 : 44, 2 * h, 33, 0x56647b, 0.12, r() * 0.24, 0.14, 7);
    p.ball(x, h * 0.75, z, cliff ? 16 : 29, h * 0.53, 24, 0xd7e8f1, 0.09, 0.32, 0.15, 7);
    if (!viaduct) for (let i = 0; i < 3; i++) pine(p, s * (16 + r() * 14), z - r() * 12, 7 + r() * 9, 0);
  }
  const turn = center(d + 45) - 2 * center(d + 20) + center(d - 5);
  if (!tunnel && d % 32 === 16 && s * turn < -0.42) {
    p.box(s * 7.77, 1.6, z, 0.11, 3.2, 0.12, 0x33485d);
    p.box(s * 7.77, 2.81, z, 1.05, 1.14, 0.12, 0xffb11d);
    for (const k of sides)
      p.box(s * 7.77, 2.81 + k * 0.192, z + 0.081, 0.58, 0.155, 0.061, 0x151824, 0, 0, k * s * 0.81);
  }
}
export function roadside({ id, center }, p, l, r, s, d) {
  if (id === 'city') city(p, l, r, s, d);
  if (id === 'desert') desert(p, r, s, d);
  if (id === 'mountains') mountains(p, l, r, s, d, center);
}
