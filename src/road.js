import * as T from 'three';
import { Parts, matte, lit, random, canvasTexture } from './shapes.js';
import { LANE, LENGTH } from './ride.js';
import { roadside } from './scenery.js';

function asphalt() {
  const tex = canvasTexture(1024, 1536, (ctx, w, h) => {
    const r = random(413);
    const image = ctx.createImageData(w, h);
    const streak = Array.from({ length: w }, () => r() * 4);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const u = (x / w - 0.5) * 14.4;
        const tracks = Math.cos((u * 2 * Math.PI) / LANE);
        const value =
          (r() + r() - 1) * 36 +
          Math.sin(y * 0.033 + x * 0.08) * 1.45 +
          streak[x] +
          (Math.abs(u) < 5.8 ? tracks * 3 + Math.cos((u * 4 * Math.PI) / LANE) * 2.7 : -12) -
          Math.max(0, Math.abs(u) - 5.8) * 8;
        image.data.set([85 + value, 84 + value, 101 + value, 255], i);
      }
    ctx.putImageData(image, 0, 0);
    for (let j = 0; j < 1600; j++) {
      ctx.fillStyle = r() < 0.5 ? '#20172812' : '#fff6ce0b';
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 3 + r() * 119);
    }
    for (let j = 0; j < 19; j++) {
      ctx.strokeStyle = '#17182929';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let x = r() * w,
        y = r() * h;
      for (let t = 0; t < 14; t++) {
        ctx.lineTo(x, y);
        x += (r() - 0.46) * 11;
        y += r() * 16;
      }
      ctx.stroke();
    }
  });
  tex.wrapT = T.RepeatWrapping;
  return new T.MeshPhongMaterial({ map: tex, specular: 0x332b33, shininess: 9 });
}
const pole = 0x44445a,
  chrome = 0x989bb2,
  stone = 0xcfb49c;
const panels = new Map();
function panel(name) {
  if (panels.has(name)) return panels.get(name);
  const finish = name === 'FINISH';
  const map = canvasTexture(1024, 288, (ctx, w, h) => {
    ctx.fillStyle = finish ? '#161b30' : '#076357';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'white';
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.font = 'bold 105px Arial';
    if (finish) {
      ctx.font = 'italic 900 142px Arial';
      ctx.fillText(name, 512, 195);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2 === 0) {
            ctx.fillRect(32 + i * 38, 30 + j * 38, 38, 38);
            ctx.fillRect(877 + i * 38, 30 + j * 38, 38, 38);
          }
    } else {
      ctx.fillText(name, 548, 136, 798);
      ctx.fillStyle = '#fcfcff';
      ctx.beginPath();
      ctx.moveTo(47, 60);
      ctx.lineTo(143, 60);
      ctx.lineTo(135, 135);
      ctx.lineTo(95, 158);
      ctx.lineTo(55, 135);
      ctx.fill();
      ctx.font = 'bold 75px Arial';
      ctx.fillStyle = '#124f45';
      ctx.fillText('1', 95, 126);
      for (let x of [207, 512, 817]) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(x, 177);
        ctx.lineTo(x, 248);
        ctx.moveTo(x - 43, 206);
        ctx.lineTo(x, 248);
        ctx.lineTo(x + 43, 206);
        ctx.stroke();
      }
    }
  });
  const mat = new T.MeshBasicMaterial({ map });
  panels.set(name, mat);
  return mat;
}
function sign(g, p, d, route) {
  const name = d === LENGTH ? 'FINISH' : route.signs[d < 1000 ? 0 : d < 2200 ? 1 : d < 3550 ? 2 : 3];
  const w = d === LENGTH ? 12 : 8.6;
  const sign = new T.Mesh(new T.PlaneGeometry(w, (w * 288) / 1024), panel(name));
  sign.position.set(route.center(d), 7.51, -d + 0.19);
  g.add(sign);
  for (const s of [-1, 1]) {
    p.box(7.04 * s, 3.93, -d, 0.257, 7.86, 0.26, pole);
    p.box(7.04 * s, 0.72, -d, 0.44, 1.44, 0.44, chrome);
    p.rod([s * 7.04, 5.65, -d], [s * 5.41, 7.23, -d], 0.081, pole);
  }
  for (let i = -7; i < 7; i++)
    p.rod(
      [i, 7.4 + (i % 2 === 0 ? 0 : 0.65), -d],
      [i + 1, 7.4 + (i % 2 !== 0 ? 0 : 0.65), -d],
      0.044,
      pole,
      4,
    );
  for (let y of [7.4, 8.05]) p.box(0, y, -d, 14.36, 0.133, 0.2, pole);
  p.box(0, 7.51, -d, w + 0.08, (w * 288) / 1024 + 0.08, 0.264, pole);
}
function speedGate(g, p, l, { d, target }, roadX) {
  const z = -d,
    navy = 0x101932,
    aqua = 0x55faff;
  for (const side of [-1, 1]) {
    const x = side * 6.92;
    p.box(x, 3.47, z, 0.42, 6.94, 0.82, navy);
    p.box(x, 1.03, z, 0.71, 2.06, 1.14, 0x344567);
    l.box(x, 3.47, z + 0.59, 0.099, 6.94, 0.06, aqua);
    p.rod([x, 4.25, z], [x - side * 1.96, 6.55, z], 0.185, navy, 5);
    for (let i = 0; i < 4; i++) {
      const y = 1.02 + i * 0.84;
      l.box(x - side * 0.32, y, z + 0.64, 0.35, 0.114, 0.065, aqua, 0, 0, side * 0.64);
    }
  }
  p.box(0, 6.94, z, 14.36, 1.45, 0.93, navy);
  for (const y of [6.25, 7.62]) l.box(0, y, z + 0.484, 14.36, 0.067, 0.055, aqua);
  for (const offset of [0, 1.1]) l.box(0, 0.012, z + offset, 13.65, 0.007, 0.12, aqua);
  if (!panels.has(target)) {
    const map = canvasTexture(2048, 192, (ctx, w, h) => {
      ctx.fillStyle = '#101932';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.font = 'italic 900 104px Arial';
      ctx.fillStyle = '#64fcff';
      ctx.fillText('SPEED GATE', w * 0.365, 135);
      ctx.fillStyle = 'white';
      ctx.fillText(target + ' KM/H', w * 0.681, 135);
      for (let side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const x = w / 2 + side * (750 + i * 70);
          ctx.beginPath();
          ctx.strokeStyle = i < 3 ? '#55faff' : '#2285bb';
          ctx.lineWidth = 26;
          ctx.moveTo(x, 37);
          ctx.lineTo(x - side * 45, 96);
          ctx.lineTo(x, 155);
          ctx.stroke();
        }
    });
    panels.set(target, new T.MeshBasicMaterial({ map }));
  }
  const display = new T.Mesh(new T.PlaneGeometry(13.8, 1.29), panels.get(target));
  display.position.set(roadX(d), 6.94, z + 0.51);
  g.add(display);
}
function streetlight(p, l, s, d) {
  const x = 7.77 * s,
    z = -d;
  p.rod([x, -0.4, z], [x, 8.83, z], 0.116, pole, 8, 0.066);
  p.rod([x, 8.78, z], [x - s * 0.32, 9.131, z], 0.071, pole);
  p.rod([x - s * 0.32, 9.131, z], [x - s * 2.59, 9.271, z], 0.066, pole, 8, 0.045);
  p.box(x - s * 2.64, 9.25, z, 1.25, 0.159, 0.413, pole, 0, 0, -s * 0.056);
  l.box(x - s * 2.65, 9.159, z, 1.17, 0.048, 0.388, 0xffefd1, 0, 0, -s * 0.056);
  p.rod([x, 0, z], [x, 1.021, z], 0.175, chrome);
}
function palm(p, r, x, y, z, h) {
  const dx = r() * 1.9 - 1,
    dz = r() * 1.5 - 0.7;
  const at = (t) => [x + dx * t * t, y + h * t, z + dz * t * t];
  for (let i = 0; i < 8; i++)
    p.rod(at(i / 8), at((i + 1) / 8), 0.249 - i * 0.012, i % 2 ? 0x704339 : 0x805344, 7, 0.212 - i * 0.012);
  const origin = at(1);
  p.rod(at(0.94), origin, 0.252, 0x5c491f);
  const phase = r() * 6.28;
  for (let i = 0; i < 15; i++) {
    let a = i * 2.399 + phase,
      span = (2.77 + r() * 1.38) * Math.min(1, h / 8),
      lift = (i / 15) * 3.8 + 0.25;
    let color = [0x14573e, 0x20704a, 0x338442, 0x438239, 0x689935][Math.floor(i / 3)];
    let side = 0x124a38;
    let center = (t, w = 0, b = 0) => [
      origin[0] + Math.cos(a) * span * t + Math.sin(a) * w,
      origin[1] + lift * t - 2.37 * t * t + b,
      origin[2] + Math.sin(a) * span * t - Math.cos(a) * w,
    ];
    for (let j = 0; j < 7; j++) {
      const t = j / 7,
        u = (j + 1) / 7,
        width = 0.452 * Math.sin(0.25 + t * 2.94);
      for (let k of [-1, 1]) {
        const c = k === 1 ? color : side;
        const tip = center(u + 0.014, width * k, -width * 0.61);
        p.quad(center(t), center(u), tip, center(t + 0.054, width * k * 0.88, -width * 0.49), c);
        p.tri(tip, center(u + 0.11, width * k * 0.86, -width * 0.9), center(u), c);
      }
    }
  }
}
function building(p, r, x, z, h) {
  const w = 6 + r() * 8,
    col = [0xead9ca, 0xe6b79c, 0xa3aaba, 0xffe8cf][Math.floor(r() * 4)];
  p.box(x, h / 2 - 2, z, w, h + 4, 10, col);
  p.box(x, h + 0.54, z, 3.62, 1.26, 4.5, chrome);
  p.box(x, h - 0.12, z, w + 0.41, 0.35, 10.3, stone);
  const side = Math.sign(x),
    facade = x - (side * w) / 2;
  const glass = [0x405668, 0x626182, 0x394961, 0x6b6580][Math.floor(w) % 4];
  for (let j = 2; j < h - 1; j += 3.2) {
    p.box(facade, j, z, 0.12, 1.711, 9.28, glass);
    p.box(x, j, z + 5, w * 0.89, 1.711, 0.1, 0x504969);
    p.box(facade, j - 0.922, z, 0.77, 0.19, 10.211, 0xf4e0cc);
    for (let i = -2; i <= 2; i++) p.box(x + i * w * 0.17, j, z + 5.062, 0.11, 1.78, 0.12, col);
    for (let i = -4; i <= 4; i += 2) p.box(facade - side * 0.089, j, z + i, 0.122, 1.8, 0.139, col);
  }
}
function bridge(p, start) {
  for (let s of [-1, 1]) {
    const x = s * 8.51;
    const color = 0xc14130;
    if ((start - 1248) % 288 === 0) {
      for (let y of [9, 23, 37]) p.box(0, y, -start, 17.2, 1.98, 1.75, color);
      for (let k of [-1, 1]) p.box(x + k * 0.62, 17.91, -start, 1, 45, 2.87, color);
      p.box(x, 17, -start, 1.2, 45, 2.11, 0x9d3027);
    }
    const cable = (d) => [x, 6.7 + 31.6 * ((((d - 1248) % 288) - 144) / 144) ** 2, -d];
    for (let d = start; d < start + 96; d += 8) {
      p.rod(cable(d), cable(d + 8), 0.215, color);
      p.rod([x, -0.33, -d], cable(d), 0.062, color);
    }
  }
}

const CHUNK = 96;
function segment(start, road, route, gates) {
  const roadX = route.center,
    coast = route.id === 'coast';
  const g = new T.Group(),
    p = new Parts(),
    l = new Parts(),
    r = random(879 + start);
  const city = route.id === 'city';
  const way = new T.PlaneGeometry(14.4, CHUNK, city ? 16 : 1, city ? 64 : 32);
  const colors = [];
  way.rotateX(-Math.PI / 2);
  way.translate(0, 0, -start - CHUNK / 2);
  for (let i = 0; i < way.attributes.position.count; i++) {
    const v = way.attributes.position;
    if (city) {
      // Soft neon spill from the two rails and periodic pools of street lighting.
      const x = v.getX(i),
        z = -v.getZ(i);
      const edge = (Math.abs(x) / 7.2) ** 3 * (1.6 + 0.52 * Math.sin(z * 0.38) + 0.24 * Math.cos(z * 0.91));
      const base = 0.95 + 0.72 * (0.5 - 0.5 * Math.cos((z * Math.PI) / 24)) ** 6;
      colors.push(base + (x > 0 ? edge * 2.8 : 0), base + (x < 0 ? edge * 1.38 : 0), base + edge * 1.55);
    }
    v.setX(i, v.getX(i) + roadX(-v.getZ(i)));
    way.attributes.uv.setY(i, way.attributes.uv.getY(i) * 4);
  }
  if (city) way.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const strip = new T.Mesh(way, road);
  strip.receiveShadow = true;
  g.add(strip);
  const span = coast && start >= 1248 && start < 2112;
  for (const gate of gates) if (gate.d >= start && gate.d < start + CHUNK) speedGate(g, p, l, gate, roadX);
  if (span) bridge(p, start);
  if (start <= LENGTH && LENGTH < start + CHUNK) {
    for (let i = 0; i < 26; i++)
      for (let j = 0; j < 3; j++) {
        p.box(
          (i - 12.5) * 0.45,
          0.014,
          -LENGTH + 0.45 * j,
          0.45,
          0.01,
          0.45,
          (i + j) % 2 ? 0xfff6df : 0x1e2235,
        );
      }
  }
  for (let d = start; d < start + CHUNK; d += 4) {
    for (let s of [-1, 1]) {
      const z = -d - 2;
      if (d % 12 === 0) {
        p.box((s * LANE) / 2, 0.003, z, 0.161, 0.005, 4, 0xfff9e4);
        l.box((s * LANE) / 2, 0.021, z - 5, 0.122, 0.027, 0.21, 0xfff6cf);
      }
      p.box(s * 5.92, 0.003, z, 0.157, 0.006, 4.02, s === -1 ? 0xffb82e : 0xfff6df);
      p.box(s * 7.24, 0.074, z, 0.511, 0.221, 4.02, 0xa1999b);
      p.box(s * 7.11, 0.52, z, 0.166, 0.124, 4.02, 0x555769);
      p.box(s * 7.11, 0.653, z, 0.172, 0.171, 4.02, chrome);
      p.box(s * 7.1, 0.756, z, 0.18, 0.041, 4.02, 0xffdbc0);
      p.box(s * 7.226, 0.485, z, 0.143, 0.728, 0.158, pole);
      for (let i = 0; i < 4; i++) p.box(s * 6.27, 0.009, z + i - 1.5, 0.38, 0.011, 0.148, 0x686774);
      if (d % 12 === 0) {
        p.box(s * 7.159, 0.804, z, 0.188, 0.194, 0.103, pole);
        l.box(s * 7.159, 0.815, z + 0.06, 0.144, 0.104, 0.022, 0xff931f);
      }
      if ((coast || route.id === 'city') && d % 48 === 24) streetlight(p, l, s, d);
      if (!coast) {
        roadside(route, p, l, r, s, d);
        continue;
      }
      if (!span && (s === 1 || d > 3600)) {
        p.box(s * 11, -0.296, z, 8, 0.453, 4.03, 0xc59b79);
        p.box(s * 28, -0.625, z, 28, 0.612, 4.023, 0x98915b);
      }
    }
    if (span || !coast) continue;
    if (d % 12 === 0) {
      for (let i = 0; i < 4; i++) {
        const x = 9.6 + r() * 4;
        p.ball(
          x,
          r() - 0.46,
          -d - r() * 12,
          2.2 + r() * 3,
          1.25 + r() * 2.1,
          3 + r() * 2.8,
          [0x2b6943, 0x71823a, 0x376e35, 0x80963c][i],
          0,
          r(),
          0.14,
          7,
        );
      }
    }
    if (d % 24 === 12) {
      palm(p, r, 9.44 + r() * 2.4, -0.2, -d, 7.9 + r() * 6);
      if (d % 48 === 12 && d < 3600)
        palm(p, r, -9.1 - r() * 1.67, -5.6, -d - (d === 12 ? 0.1 : 4), 10.3 + r() * 3.9);
    }
    if (d % 16 === 0) {
      if ((d > 260 && d < 693) || d > 2400) {
        building(p, r, 21 + r() * 6, -d, 5 + r() * (d > 3650 ? 35 : 12));
        if (d > 3600) building(p, r, -24 - r() * 6, -d, 7 + r() * 21);
      } else {
        for (let j = 0; j < 3; j++) {
          const h = 7 + r() * 11 + 6 * Math.sin(d * 0.031);
          p.ball(
            26 + j * 5,
            -2,
            -d + r() * 9,
            23,
            h * 2,
            22,
            [0xbd7255, 0xd98d65, 0xffb379][j],
            r() * 0.5,
            r(),
            0.11,
            6,
          );
          p.ball(26 + j * 5, h * 0.787, -d, 17, h * 0.372, 16, 0x758343, 0.2, r(), 0.1, 6);
        }
      }
      if (d > 3600) {
        palm(p, r, -10.34, -0.21, -d, 8 + r() * 8);
        p.box(-13.5, 0.32, -d, 1.8, 1.48, 15.8, 0x42724a);
        p.box(-15.5, 0.09, -d, 1.1, 1.09, 15.8, 0x708947);
      }
    }
  }
  for (const d of [59, 612, route.id === 'mountains' ? 1180 : 1145, 1910, 2580, 3290, 3855, 4520, LENGTH])
    if (d >= start && d < start + CHUNK) sign(g, p, d, route);
  for (const parts of [p, l]) {
    for (let i = 0; i < parts.p.length; i += 3) parts.p[i] += roadX(-parts.p[i + 2]);
    g.add(parts.mesh(parts === p ? matte : lit, parts === p));
  }
  return g;
}
export function highway(scene) {
  const segments = new Map(),
    road = asphalt();
  let last = -99,
    active;
  return ({ d, route, gates }) => {
    const first = Math.floor(d / CHUNK);
    const changed = active !== route;
    if (last === first && !changed) return;
    last = first;
    active = route;
    if (changed) {
      road.vertexColors = route.id === 'city';
      road.needsUpdate = true;
      road.color.set(route.id === 'city' ? 0x9f9bbf : route.id === 'desert' ? 0xffe4cd : 0xffffff);
    }
    for (const [id, g] of segments)
      if (changed || id < first - 1 || id > first + 4) {
        scene.remove(g);
        g.children.forEach((o) => o.geometry.dispose());
        segments.delete(id);
      }
    for (let id = first - 1; id <= first + 4; id++)
      if (!segments.has(id)) {
        const g = segment(id * CHUNK, road, route, gates);
        segments.set(id, g);
        scene.add(g);
      }
  };
}
