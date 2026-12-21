import coast from '../assets/coast.png';
import { random } from './random.js';

const skies = new Map([['coast', coast]]);
// Panoramas sit behind the 3D road. The horizon is at 80% of the canvas height.
export function panorama(route) {
  if (skies.has(route.id)) return skies.get(route.id);
  const r = random(route.seed),
    canvas = document.createElement('canvas');
  const w = (canvas.width = 2400),
    h = (canvas.height = 900),
    c = canvas.getContext('2d');
  const city = route.id === 'city',
    sand = route.id === 'desert';
  const gradient = c.createLinearGradient(0, 0, 0, 720);
  const palette = city
    ? ['#03091f', '#141945', '#453c92', '#ec68ab']
    : sand
      ? ['#225992', '#42b2d3', '#ffe2a1', '#ff9969']
      : ['#113679', '#378bd3', '#9edfff', '#e2f7ff'];
  palette.forEach((col, i) => gradient.addColorStop([0, 0.4, 0.77, 1][i], col));
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  function polygon(color, ...points) {
    c.beginPath();
    for (const pt of points) c.lineTo(...pt);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  if (city) {
    for (let i = 0; i < 950; i++) {
      c.fillStyle = i % 3 ? '#fff7' : '#9ceaff';
      c.fillRect(r() * w, r() * 580, 1 + r() * 2, 1.5);
    }
  }
  const x0 = city ? 1390 : sand ? 843 : 876,
    y0 = city ? 307 : sand ? 415 : 275,
    rad = city ? 50 : 62;
  const glow = c.createRadialGradient(x0, y0, rad, x0, y0, rad * 5);
  glow.addColorStop(0, city ? '#7cbbff99' : '#fff4b3cc');
  glow.addColorStop(1, '#fffbe100');
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  c.beginPath();
  c.arc(x0, y0, rad, 0, Math.PI * 2);
  c.fillStyle = city ? '#e0f6ff' : '#fffde2';
  c.fill();
  for (let j = 0; j < 43; j++) {
    const x = r() * w,
      y = 180 + r() * 395,
      a = r() * 260 + 34;
    polygon(
      city ? '#9977d31c' : '#fffbe44a',
      [x, y],
      [x + a * 0.51, y - 11],
      [x + a * 0.61, y - 18],
      [x + a * 0.66, y - 7],
      [x + a, y + 2],
      [x + a * 0.45, y + 6],
    );
  }
  if (city) {
    for (let layer = 0; layer < 3; layer++) {
      for (let x = 0; x < w;) {
        const width = 20 + r() * 72,
          y = 638 - r() ** 2 * (310 - layer * 65);
        c.fillStyle = ['#584284', '#292b63', '#121937'][layer];
        c.fillRect(x, y, width, h - y);
        c.fillRect(x + width * 0.24, y - 15, width * 0.48, 15);
        if (r() < 0.3) {
          c.fillRect(x + width / 2, y - 65, 3, 65);
          c.fillStyle = '#ff477e';
          c.fillRect(x + width / 2, y - 65, 4, 4);
        }
        c.fillStyle = ['#fb8ddc', '#8aafff', '#00ecff', '#ffe588'][Math.floor(r() * 4)];
        c.fillRect(x, y, width, 3);
        for (let j = y + 10; j < 716; j += 10)
          for (let k = x + 6; k < x + width - 5; k += 10) {
            c.globalAlpha = r() * 0.85;
            c.fillRect(k, j, 5, 4);
          }
        c.globalAlpha = 1;
        x += width + 2 + r() * 22;
      }
    }
  } else if (sand) {
    for (let i = 0; i < 3; i++) {
      const color = ['#e7a57e', '#cf785e', '#93454a'][i],
        base = 654 + i * 30;
      c.fillStyle = color;
      c.fillRect(0, base, w, h - base);
      for (let x = -120; x < w; x += 115 + r() * 180) {
        const size = 65 + r() * 198,
          top = base - (r() ** 2 * 211 + 67) * (1 - i * 0.21);
        polygon(
          color,
          [x - 112, base + 5],
          [x - 18, base - 62],
          [x, top + 10],
          [x + size * 0.17, top],
          [x + size * 0.93, top + 2],
          [x + size, top + 24],
          [x + size + 18, base - 52],
          [x + size + 118, base + 5],
        );
        polygon(
          '#75394750',
          [x + size * 0.65, top + 2],
          [x + size * 0.93, top + 2],
          [x + size, top + 24],
          [x + size + 18, base - 52],
          [x + size + 118, base + 5],
          [x + size * 0.76, base],
        );
        for (let j = 0; j < 7; j++) c.fillRect(x + size * r(), top + 10, 6, base - top - 10);
      }
    }
  } else {
    for (let i = 0; i < 2; i++) {
      for (let x = -90; x < w + 180; x += 143 + r() * 185) {
        const y = 215 + r() * 229 + i * 104,
          a = 195 + r() * 242;
        const peak = [x, y],
          left = [x - a, 720],
          right = [x + a, 720];
        polygon(i ? '#496e9a' : '#7295bd', left, peak, right);
        polygon(i ? '#26496c' : '#4a689a', peak, right, [x + 17, 720], [x - a * 0.05, y + 151]);
        const snow = [];
        for (let j = -7; j <= 7; j++) {
          const t = j / 17;
          const b = y + (720 - y) * Math.abs(t);
          snow.push([x + a * t, b + (Math.abs(j) === 7 ? 0 : 38 + r() * 85)]);
        }
        polygon('#f5fdff', peak, ...snow.slice(0, 8));
        polygon('#aec9e2', peak, ...snow.slice(7));
        for (let j = 0; j < 7; j++) {
          const k = j * 2;
          polygon(
            k < 7 ? '#7899bf' : '#5d7dab',
            snow[k],
            [snow[k + 1][0], snow[k + 1][1] - r() * 73],
            snow[k + 1],
          );
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < w; x += 4) {
        const y = 618 + 40 * i + Math.sin(x / 115 + i) * 42 + Math.cos(x / 85) * 22;
        c.fillStyle = ['#547f99', '#2d6379', '#144352'][i];
        c.fillRect(x, y, 5, 380);
        polygon(c.fillStyle, [x - 6, y + 2], [x, y - 6 - r() * 19], [x + 6, y + 2]);
      }
    }
  }
  const url = canvas.toDataURL('image/jpeg', 0.93);
  skies.set(route.id, url);
  return url;
}
