import * as T from 'three';
import { makeBike, paints } from './bike.js';
import { showroom } from './showroom.js';
import { pickupEffects, makeWind } from './effects.js';
import { makeCar } from './traffic.js';
import { makeDiamonds } from './diamonds.js';
import { highway } from './road.js';
import { slope, clamp } from './ride.js';
import { panorama } from './sky.js';

export function makeView() {
  const canvas = document.getElementById('scene'),
    sky = document.getElementById('sky');
  let activeRoute;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(53, 1, 0.12, 444);
  scene.fog = new T.FogExp2(0xffbd95, 0.0055);
  const sun = new T.DirectionalLight(0xffdfb6, 2.68);
  sun.position.set(-25, 28, -29);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 0.01, far: 112 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00022;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const ambient = new T.HemisphereLight(0xfff8ff, 0xb9acd1, 2.23);
  const headlight = new T.SpotLight(0xb5eaff, 200, 47, 0.49, 0.67, 1.28);
  scene.add(sun, sun.target, ambient, headlight, headlight.target);
  const fill = new T.DirectionalLight(0x9acaff, 0.56);
  fill.position.set(5, 6, 2);
  scene.add(fill);
  const bikes = new Map(),
    previews = new Map();
  let bike, studio;
  const racers = [];
  const tags = document.getElementById('raceTags');
  function drawRivals(s) {
    for (let i = 0; i < Math.max(racers.length, s.rivals.length); i++) {
      const r = s.rivals[i];
      if (!racers[i]) {
        const model = makeBike(paints[r.paint], r.id);
        scene.add(model.base);
        const tag = document.createElement('span');
        tag.textContent = r.name;
        tag.style.setProperty('--rider', r.color);
        tags.appendChild(tag);
        racers.push({ model, tag });
      }
      const { model, tag } = racers[i];
      const gap = r?.d - s.d;
      // Non-contact racers passing close behind should never obscure the chase camera.
      model.base.visible =
        !!r && r.finish === null && gap < 175 && gap > -3 && !(gap < 1.5 && Math.abs(r.x - s.x) < 0.94);
      tag.hidden = !model.base.visible || gap < 1 || gap > 56;
      if (!model.base.visible) continue;
      const x = s.route.center(r.d) + r.x;
      model.base.position.set(x, 0, -r.d);
      model.base.rotation.y =
        -Math.atan(slope(r.d, s.route)) - Math.atan2(r.vx, Math.max(19, r.speed)) * 0.68;
      model.update(r);
      if (!tag.hidden) {
        projected.set(x, 1.94, -r.d).project(camera);
        tag.style.left = (1 + projected.x) * 50 + '%';
        tag.style.top = (1 - projected.y) * 50 + '%';
        tag.style.opacity = Math.min(1, (56 - gap) / 25);
      }
    }
  }
  function getBike(index, model) {
    const key = model + ':' + index;
    if (!bikes.has(key)) {
      const sample = makeBike(paints[index], model);
      sample.update({ speed: 0, lean: 0, d: 0, boostEffect: 0, pitch: 0, time: 0 });
      bikes.set(key, sample);
      // Share the geometry but keep the turntable pose independent of the ride.
      previews.set(key, sample.base.clone());
    }
    return key;
  }
  function paint(index, model) {
    if (bike) scene.remove(bike.base);
    bike = bikes.get(getBike(index, model));
    scene.add(bike.base);
  }
  function preview(index, angle, model) {
    if (!studio) studio = showroom(renderer);
    studio(previews.get(getBike(index, model)), angle);
  }
  const diamonds = makeDiamonds(scene),
    sparkles = pickupEffects(scene),
    wind = makeWind(),
    vehicles = new Map(),
    track = highway(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const warning = document.getElementById('warning'),
    projected = new T.Vector3();
  function showHazard(s) {
    let seconds = 1.38,
      car;
    // Only mark the most immediate threat. Look just ahead of the current steering position.
    for (const c of s.cars) {
      const closing = s.speed - c.v;
      if (closing < 3 || c.d < s.d) continue;
      const t = (c.d - c.half - 1 - s.d) / closing;
      if (t >= seconds || Math.abs(c.x - s.x - s.vx * Math.min(0.14, t)) > (c.type === 2 ? 1.47 : 1.235))
        continue;
      seconds = t;
      car = c;
    }
    const hide = !car || s.done || !s.time;
    warning.toggleAttribute('hidden', hide);
    if (hide) return;
    projected
      .set(s.route.center(car.d) + car.x, [1.55, 1.93, 3.35][car.type], -car.d + car.half)
      .project(camera);
    warning.style.left = (projected.x + 1) * 50 + '%';
    warning.style.top = (1 - projected.y) * 50 + '%';
    warning.classList.toggle('urgent', seconds < 0.72);
  }
  let ratio = 1;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.8, Math.sqrt(2600000 / (innerWidth * innerHeight))) * ratio,
    );
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  function render(s) {
    const { route } = s,
      roadX = route.center;
    if (activeRoute !== route) {
      activeRoute = route;
      sky.src = panorama(route);
      const [fog, density, key, power, hemi, hemiPower, ground] = {
        coast: [0xffbd95, 0.0055, 0xffdfb6, 2.68, 0xfff8ff, 2.23, 0xb9acd1],
        city: [0x383363, 0.0067, 0xa4bfff, 1.4, 0xa2baff, 1.46, 0xa572d5],
        mountains: [0xb6d6ec, 0.0062, 0xfff2e6, 2.42, 0xe1f7ff, 2.22, 0x9eb7d2],
        desert: [0xffcd91, 0.0057, 0xffedc3, 3, 0xfff9e8, 2.12, 0xecaa89],
      }[route.id];
      scene.fog.color.set(fog);
      scene.fog.density = density;
      sun.color.set(key);
      sun.intensity = power;
      ambient.color.set(hemi);
      ambient.intensity = hemiPower;
      ambient.groundColor.set(ground);
      headlight.visible = route.id === 'city' || route.id === 'mountains';
      document.body.style.setProperty(
        '--skyBase',
        route.id === 'city'
          ? '#101532'
          : route.id === 'coast'
            ? '#2c9fc2'
            : route.id === 'desert'
              ? '#cb7755'
              : '#7aaccc',
      );
    }
    if (headlight.visible) {
      headlight.position.set(roadX(s.d) + s.x, 0.94, -s.d - 0.97);
      headlight.target.position.set(roadX(s.d + 14) + s.x, 0.03, -s.d - 14);
    }
    track(s);
    diamonds(s);
    sparkles(s);
    if (!reduced.matches) wind(s);
    for (const [c, obj] of vehicles)
      if (!s.cars.includes(c)) {
        scene.remove(obj.model);
        obj.model.children.forEach((m) => {
          if (m.isSprite) m.material.dispose();
          if (m.geometry?.type === 'PlaneGeometry') m.geometry.dispose();
        });
        vehicles.delete(c);
      }
    for (const c of s.cars) {
      if (c.d - s.d > 330 || c.d - s.d < -9) continue;
      if (!vehicles.has(c)) {
        const v = makeCar(c);
        vehicles.set(c, v);
        scene.add(v.model);
      }
    }
    for (const [c, obj] of vehicles) {
      const dz = c.d - s.d;
      obj.model.visible = dz > -6 && dz < 330 && !(dz < 0.4 && Math.abs(c.x - s.x) < 1.44);
      if (!obj.model.visible) continue;
      obj.model.position.set(roadX(c.d) + c.x, 0, -c.d);
      const t = clamp((c.change - 1.55) / 2.45, 0, 1);
      obj.model.rotation.y = -Math.atan(slope(c.d, route)) - c.signal * t * (1 - t) * 0.383;
      obj.show(c, s.time, route.id === 'city');
    }
    const yaw = Math.atan(slope(s.d, route)),
      x = roadX(s.d) + s.x;
    bike.base.position.set(x, 0, -s.d);
    bike.base.rotation.y = -yaw - Math.atan2(s.vx, Math.max(19, s.speed)) * 0.68;
    bike.update(s);
    const narrow = clamp((1.26 - camera.aspect) / 0.77, 0, 1);
    camera.fov =
      51.8 + Math.min(1, s.speed / 78) * 6.2 + narrow * 18 + (reduced.matches ? 0 : s.boostEffect * 5.5);
    camera.updateProjectionMatrix();
    const distance = 5.29 - 0.1 * narrow;
    const height = 2.388 + narrow * 0.39;
    camera.position.set(
      x - distance * Math.sin(yaw) - s.lean * 0.81 - s.x * 0.056,
      height + s.pitch * 0.82 + s.shoulder * 0.012 * Math.sin(s.d * 4),
      -s.d + distance * Math.cos(yaw),
    );
    const pitch = 0.102 + 0.015 * narrow;
    camera.rotation.set(-pitch, -yaw - s.lean * 0.024, -s.lean * 0.054, 'YXZ');
    sun.target.position.set(x, 0, -s.d - 12);
    sun.position.set(x - 24, 28, -s.d - 41);
    const horizon = 0.5 - Math.tan(pitch) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const w = Math.max(innerWidth * 1.22, innerHeight * 1.55);
    const h = clamp(w / 3, innerHeight * 0.535, innerHeight * 0.85);
    sky.style.width = w + 'px';
    sky.style.height = h + 'px';
    sky.style.transform =
      'translate3d(' +
      clamp(
        innerWidth * 0.5 - w * (0.477 + yaw * 0.245 + s.lean * 0.012 - 0.113 * narrow),
        innerWidth - w,
        0,
      ) +
      'px,' +
      (innerHeight * (horizon + 0.002) - h * 0.797) +
      'px,0)';
    camera.updateMatrixWorld();
    drawRivals(s);
    renderer.render(scene, camera);
    showHazard(s);
  }
  return {
    paint,
    preview,
    render,
    resize,
    reduce() {
      if (ratio === 1) {
        ratio = 0.8;
        sun.shadow.mapSize.set(768, 768);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      } else {
        ratio = 0.65;
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => {
          if (o.material) o.material.needsUpdate = true;
        });
      }
      resize();
    },
  };
}
