import * as T from 'three';
import { Parts, lit, shade } from './shapes.js';

// A separate turntable lets the rider inspect a finish without moving the live bike.
export function showroom(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.05, 35);
  const key = new T.DirectionalLight(0xfff3d9, 3.4);
  key.position.set(-3, 6, 3);
  const rim = new T.DirectionalLight(0x72d9ff, 4.6);
  rim.position.set(1, 3, -4);
  scene.add(key, rim, new T.HemisphereLight(0xe8f8ff, 0x9e95c9, 1.85));
  const stand = new Parts(),
    led = new Parts();
  stand.rod([0, -0.155, 0], [0, -0.008, 0], 1.65, 0x20283c, 96);
  stand.rod([0, -0.215, 0], [0, -0.15, 0], 1.59, 0x080e1b, 96);
  led.ring(0, -0.092, 0, 1.65, 0.009, 0x73caff, Math.PI / 2, 0, 0, 96);
  led.ring(0, -0.002, 0, 1.48, 0.005, 0x677584, Math.PI / 2, 0, 0, 96);
  for (let i = 0; i < 80; i++) {
    const a = (i * Math.PI) / 40;
    led.box(
      Math.sin(a) * 1.56,
      0.001,
      Math.cos(a) * 1.56,
      0.009,
      0.002,
      i % 5 ? 0.052 : 0.112,
      0x778895,
      0,
      a,
    );
  }
  scene.add(stand.mesh(), led.mesh(lit, false), shade(2.65, 3.7));
  let current;
  return (model, angle) => {
    if (current !== model) {
      if (current) scene.remove(current);
      current = model;
      scene.add(current);
    }
    current.rotation.y = angle;
    const w = innerWidth,
      h = innerHeight;
    const area = document.getElementById('turntable').getBoundingClientRect();
    const fit = Math.min((area.height - 75) * 0.91, area.width * 0.76);
    camera.aspect = w / h;
    const distance = (h / Math.max(92, fit)) * 4.83;
    camera.position.set(0, 0.66 + distance * 0.147, distance);
    camera.lookAt(0, 0.66, 0);
    camera.setViewOffset(w, h, (w - area.width) / 2 - area.left, (h - area.height) / 2 - area.top - 10, w, h);
    renderer.render(scene, camera);
  };
}
