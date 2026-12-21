// Speed in metres per second. Difficulty controls race pace independently of the route.
export const classes = [
  { name: 'Rookie', reward: 150, pace: 59, launch: 9.3, burst: 1.3 },
  { name: 'Pro', reward: 300, pace: 74, launch: 11.3, burst: 2.1 },
  { name: 'Elite', reward: 500, pace: 86, launch: 14.4, burst: 3.1 },
];
const grid = [
  { id: 'viper', name: 'Viper', paint: 2, color: '#baff42', x: -2.15, d: 3.8 },
  { id: 'comet', name: 'Comet', paint: 1, color: '#53deff', x: 2.15, d: 5.6 },
  { id: 'phantom', name: 'Phantom', paint: 3, color: '#e598ff', x: 0, d: 10.4 },
];
export function raceGrid() {
  return grid.map((r, i) => ({
    ...r,
    index: i,
    goal: r.x,
    speed: 30,
    vx: 0,
    lean: 0,
    pitch: 0,
    time: 0,
    brake: false,
    boostEffect: 0,
    finish: null,
    planIn: 0,
  }));
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function futureX(car, t, lane) {
  if (!car.signal) return car.x;
  const u = clamp((car.change + t - 1.55) / 2.45, 0, 1);
  return lane * (car.lane + car.signal * u * u * (3 - 2 * u));
}

// Compare gaps at the predicted time of each pass, including signalled lane changes.
function steer(r, ride, lane) {
  const paths = [-5.6, -lane, -lane / 2, 0, lane / 2, lane, 5.6];
  const options = paths.map((x) => ({
    x,
    cost: Math.abs(x - r.x) * 0.73 + (x === r.goal ? 0 : 0.85) + (Math.abs(x) > 5 ? 3 : 0),
  }));
  for (const c of ride.cars) {
    const gap = c.d - r.d,
      closing = Math.max(6, r.speed - c.v);
    if (gap < -c.half - 2 || gap > closing * 1.75 + 10) continue;
    const t = Math.max(0, gap / closing);
    const width = c.type === 2 ? 1.56 : 1.34;
    for (const p of options) {
      let risk = 0;
      for (const k of [-1, 0, 1]) {
        const dt = Math.max(0, t + (k * (c.half + 1.3)) / closing);
        const x = r.x + clamp(p.x - r.x, -dt * 7, dt * 7);
        const clearance = Math.abs(futureX(c, dt, lane) - x);
        if (clearance < width) risk = Math.max(risk, 28 + (width - clearance) * 10);
      }
      p.cost += risk / (0.24 + t);
    }
  }
  // Give nearby riders space, while keeping safe passes around cars the priority.
  for (const other of [ride, ...ride.rivals]) {
    if (r === other || other.finish != null) continue;
    const gap = other.d - r.d;
    if (gap < -4 || gap > 25) continue;
    const dt = clamp(gap / Math.max(3, r.speed - other.speed), 0, 1.3);
    const x = other === ride ? ride.x + ride.vx * 0.25 : other.goal;
    for (const p of options) if (Math.abs(p.x - x) < 1.24) p.cost += 8 / (0.7 + dt);
  }
  r.goal = options.reduce((a, b) => (a.cost < b.cost ? a : b)).x;
}

// Rivals ride against the same moving traffic. No opponent is teleported to match the player's pace.
export function advanceGrid(ride, dt, lane, length) {
  const level = ride.race;
  for (const r of ride.rivals) {
    if (r.finish !== null) continue;
    r.time = ride.time;
    r.planIn -= dt;
    if (r.planIn <= 0) {
      steer(r, ride, lane);
      r.planIn = 0.095;
    }
    const velocity = clamp((r.goal - r.x) * 7.5, -7.6, 7.6);
    r.vx += (velocity - r.vx) * (1 - Math.exp(-dt * 13));
    let nextX = r.x + r.vx * dt;
    const phase = r.time + r.index * 4.45;
    const burst = r.time > 3 && (phase % 15 < level.burst || r.d > length - 205);
    const curve = ride.route.center(r.d + 42) - 2 * ride.route.center(r.d + 21) + ride.route.center(r.d);
    const target =
      level.pace -
      (2 - r.index) * 2.15 +
      3.1 * Math.sin(phase * 0.55) +
      (burst ? 9 : 0) -
      Math.min(6, Math.abs(curve) * 1.5) -
      (Math.abs(r.x) > 5 ? 4 : 0);
    let accel = clamp((target - r.speed) * 1.9, -12, level.launch + (2 - r.index) * 0.65 + (burst ? 9 : 0));
    let maxD = Infinity;
    for (const c of ride.cars) {
      const gap = c.d - r.d,
        limit = c.half + 1.2;
      if (gap < -limit || gap > 55) continue;
      const width = c.type === 2 ? 1.46 : 1.245;
      if (Math.abs(nextX - c.x) < width && Math.abs(gap) < limit) {
        const sign = Math.sign(r.x - c.x) || 1;
        nextX = c.x + sign * width;
        r.vx = 0;
      }
      if (gap < limit || Math.abs(nextX - c.x) >= width) continue;
      const free = gap - limit;
      const overtake = free / Math.max(1, r.speed - c.v);
      if (
        overtake < 0.64 &&
        Math.abs(r.x + clamp(r.goal - r.x, -overtake * 7, overtake * 7) - futureX(c, overtake, lane)) < width
      ) {
        accel = Math.min(accel, -17);
      }
      maxD = Math.min(maxD, c.d - limit);
    }
    r.x = clamp(nextX, -5.92, 5.92);
    const start = r.d;
    r.speed = Math.max(0, r.speed + accel * dt);
    const end = Math.min(start + r.speed * dt, maxD);
    if (end < start + r.speed * dt) r.speed = Math.max(0, (end - start) / dt);
    r.brake = accel < -5;
    r.pitch += (-accel * 0.0013 - r.pitch) * (1 - Math.exp(-dt * 7));
    r.boostEffect += (Number(burst && !r.brake) - r.boostEffect) * (1 - Math.exp(-dt * 8));
    r.lean += (r.vx * 0.065 + clamp(curve * 0.045, -0.12, 0.12) - r.lean) * (1 - Math.exp(-dt * 10));
    r.d = Math.min(length, end);
    if (end >= length) r.finish = ride.time - dt + (dt * (length - start)) / (end - start);
  }
}
