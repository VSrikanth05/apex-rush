import * as T from 'three';
import { Parts, lit, metal, shade, glow } from './shapes.js';

export const colors = [0x1685ff, 0xf8f3ea, 0xffac09, 0xe63130, 0x65748a, 0x20b8b1, 0xd4dbeb, 0x292e48];
const dark = 0x131830,
  glass = 0x253553;
const templates = new Map();
const indicator = new Parts();
indicator.box(0, 0, 0, 0.217, 0.107, 0.028, 0xffc323);
const blinker = indicator.mesh(lit, false);
function body(type, color) {
  const p = new Parts(),
    l = new Parts(),
    suv = type === 1,
    truck = type === 2;
  const r = suv ? 0.36 : 0.317,
    z = suv ? 2.31 : 2.18,
    w = suv ? 1.005 : 0.958,
    h = suv ? 1.149 : 0.938;
  if (truck) {
    p.box(0, 0.534, 0, 2.16, 0.537, 6.36, dark);
    p.shell(
      [
        [-3.33, 0.26, 1.46, 0.998],
        [-3.2, 0.26, 2.5, 1.045],
        [-1.67, 0.26, 2.54, 1.034],
      ],
      color,
    );
    p.box(0, 1.981, 0.84, 2.38, 2.66, 4.95, 0xdfdfde);
    p.box(0, 1.984, 3.328, 2.27, 2.5, 0.068, 0x8996aa);
    for (let i = 0; i < 12; i++) p.box(0, 0.881 + i * 0.19, 3.37, 2.18, 0.178, 0.04, 0xe2e1db);
    p.box(0, 0.453, 3.26, 2.37, 0.215, 0.181, 0x455066);
    for (const s of [-1, 1]) {
      p.box(s * 1.05, 1.88, -2.57, 0.018, 0.827, 1.008, glass);
      p.box(s * 1.193, 1.1, 0.84, 0.021, 0.415, 4.95, color);
      p.box(s * 0.54, 1.94, 3.405, 0.042, 2.41, 0.046, 0x65748a);
      p.box(s * 0.541, 1.3, 3.439, 0.27, 0.066, 0.052, dark);
      for (const y of [0.805, 3.23]) l.box(s * 0.97, y, 3.423, 0.253, 0.08, 0.032, 0xff4025);
    }
  } else {
    // Sculpted bumpers, sill, wraparound glass and roof pillars.
    p.shell(
      [
        [-z, 0.249, h * 0.805, w * 0.87],
        [-z + 0.34, 0.191, h * 0.956, w],
        [0, 0.206, h, w],
        [z - 0.38, 0.208, h + 0.062, w],
        [z, 0.268, h, w * 0.967],
      ],
      color,
    );
    p.shell(
      [
        [-1.401, h * 0.868, h * 0.921, 0.897],
        [-0.586, h * 0.877, suv ? 1.764 : 1.428, 0.922, 0.745],
        [suv ? 1.54 : 0.738, h, suv ? 1.791 : 1.424, 0.916, 0.75],
        [suv ? 2.16 : 1.701, h, h + 0.06, 0.905],
      ],
      glass,
      0.08,
    );
    p.shell(
      [
        [-0.714, suv ? 1.67 : 1.344, suv ? 1.713 : 1.379, 0.754],
        [-0.48, suv ? 1.736 : 1.402, suv ? 1.814 : 1.473, 0.769],
        [suv ? 1.669 : 0.831, suv ? 1.726 : 1.378, suv ? 1.827 : 1.457, 0.777],
        [suv ? 1.824 : 1.053, suv ? 1.645 : 1.253, suv ? 1.721 : 1.33, 0.803],
      ],
      color,
    );
    p.box(0, 0.288, z - 0.03, w * 1.887, 0.216, 0.151, dark);
    p.box(0, h - 0.199, z - 0.006, w * 1.834, 0.186, 0.036, dark);
    p.box(0, h - 0.394, z + 0.014, 0.463, 0.142, 0.024, 0xffedca);
    p.box(0, h - 0.382, z + 0.029, 0.306, 0.042, 0.005, 0x46506a);
    p.box(0, h - 0.19, z + 0.024, 0.133, 0.055, 0.032, 0xc7c2be);
    l.box(0, suv ? 1.688 : 1.342, suv ? 1.826 : 1.034, 0.482, 0.029, 0.023, 0xff1e29);
    for (let s of [-1, 1]) {
      const a = (x, y, z) => [x * s, y, z];
      p.rod(a(0.899, h, 0.073), a(0.732, suv ? 1.783 : 1.452, 0.073), 0.037, dark);
      p.rod(a(0.874, h, -1.29), a(0.735, suv ? 1.741 : 1.421, -0.58), 0.042, color);
      p.rod(
        a(0.877, h + 0.029, suv ? 2.136 : 1.644),
        a(0.736, suv ? 1.75 : 1.4, suv ? 1.59 : 0.772),
        suv ? 0.092 : 0.064,
        color,
      );
      p.box(...a(w, 0.302, 0), 0.066, 0.136, 2.665, dark);
      p.box(...a(w + 0.047, h + 0.107, -0.881), 0.273, 0.131, 0.17, color);
      p.box(...a(w + 0.057, h + 0.107, -0.793), 0.23, 0.095, 0.012, dark);
      p.box(...a(w, 0.8, 0.061), 0.029, 0.061, 0.224, 0xd3d9e3);
      p.rod(a(0.622, 0.26, z - 0.155), a(0.622, 0.26, z + 0.087), 0.079, 0x9da2ad);
      p.rod(a(0.622, 0.26, z + 0.051), a(0.622, 0.26, z + 0.094), 0.06, 0x101118);
      if (suv) p.box(...a(0.65, 1.841, 0.573), 0.055, 0.075, 2.238, dark);
      l.box(...a(0.643, h - 0.179, z + 0.02), 0.469, 0.094, 0.046, 0xff0921);
      l.box(...a(0.665, h - 0.166, z + 0.046), 0.375, 0.023, 0.01, 0xff9976);
      l.box(...a(0.835, h - 0.225, z + 0.033), 0.075, 0.082, 0.029, 0xff2929);
      l.box(...a(0.716, 0.42, z + 0.006), 0.26, 0.034, 0.028, 0xec142a);
      l.box(...a(0.622, h * 0.64, -z), 0.47, 0.101, 0.06, 0xfff0cd);
    }
  }
  for (const s of [-1, 1])
    for (const d of truck ? [-2.517, 1.41, 2.352] : [-1.402, 1.397]) {
      const x = truck ? 1.11 : w + 0.029,
        rad = truck ? 0.445 : r;
      p.rod([s * (x - 0.276), rad, d], [s * x, rad, d], rad, 0x10111a, 16);
      p.rod([s * x, rad, d], [s * (x + 0.012), rad, d], rad * 0.67, 0x627086, 12);
      p.rod([s * (x + 0.012), rad, d], [s * (x + 0.023), rad, d], rad * 0.48, dark, 10);
    }
  const group = new T.Group();
  group.add(p.mesh(metal), l.mesh(lit, false));
  return group;
}
export function makeCar(c) {
  const key = c.type + '-' + c.color;
  if (!templates.has(key)) templates.set(key, body(c.type, colors[c.color]));
  const model = templates.get(key).clone(),
    truck = c.type === 2;
  const z = truck ? 3.49 : c.type === 1 ? 2.42 : 2.288,
    y = truck ? 0.808 : c.type === 1 ? 0.97 : 0.762;
  const brake = [-1, 1].map((s) => glow(s * (truck ? 0.964 : 0.66), y, z, 1.27, 0.613, 0xff1a0a, 0.86));
  const turn = glow(0, y, z, 1.17, 0.87, 0xffae00, 1.97);
  const bulb = blinker.clone();
  model.add(bulb, shade(truck ? 4.8 : 3.91, truck ? 11.5 : 7.48), turn, ...brake);
  return {
    model,
    show(c, time, night) {
      brake.forEach((b) => {
        b.visible = night || c.braking;
        b.material.opacity = c.braking ? 0.92 : 0.34;
      });
      turn.visible = c.signal !== 0 && time % 0.56 < 0.31;
      turn.position.x = c.signal * (truck ? 1 : 0.816);
      bulb.visible = turn.visible;
      bulb.position.copy(turn.position);
    },
  };
}
