import { raceGrid, advanceGrid } from './race.js';
import { routes } from './routes.js';
import { fleet } from './catalog.js';
import { random } from './random.js';
export const LENGTH = 5000,
  LANE = 3.85,
  EDGE = 6.37;
export const roadX = routes[0].center;
export const slope = (d, route = routes[0]) => (route.center(d + 1) - route.center(d - 1)) * 0.5;
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const smooth = (t) => t * t * (3 - 2 * t);
export const DIAMOND_POINTS = 10;
export const COMBO_SECONDS = 3;
export const GATES = [820, 2300, 4260].map((d, i) => ({ d, target: routes[0].targets[i] }));

// Use a separate seed so the same trails appear on every run, independent of traffic.
function diamondTrails(seed) {
  const gems = [
    { d: 12, x: 0 },
    { d: 25, x: 0.8 },
    { d: 39, x: LANE / 2 },
    { d: 54, x: LANE / 2 },
  ];
  const rng = random(318 + seed);
  let lane = 1;
  for (let d = 103; d < LENGTH - 47; d += 72 + Math.floor(rng() * 26)) {
    const next = clamp(lane + (rng() < 0.5 ? -1 : 1) * (rng() < 0.5 ? 2 : 1), -2, 2);
    lane = next === lane ? 0 : next;
    for (let i = 0; i < 3; i++) gems.push({ d: d + i * 17, x: (lane * LANE) / 2 });
  }
  return gems;
}

export class Ride {
  constructor(spec = fleet[0], route = routes[0], race = null) {
    this.race = race;
    this.rivals = race ? raceGrid() : [];
    this.winBonus = 0;
    this.finish = null;
    this.route = route;
    this.gates = GATES.map(({ d }, i) => ({ d, target: route.targets[i] }));
    this.spec = spec;
    Object.assign(this, {
      d: 0,
      time: 0,
      x: 0,
      vx: 0,
      speed: 30,
      peak: 30,
      lean: 0,
      pitch: 0,
      brake: false,
      shoulder: 0,
      overtakes: 0,
      crashed: false,
      diamonds: diamondTrails(route.seed),
      nextDiamond: 0,
      collected: 0,
      multiplier: 1,
      bestCombo: 1,
      comboLeft: 0,
      nitro: 0.5,
      boosting: false,
      boostEffect: 0,
      splits: [],
      points: 0,
      cars: [],
      done: false,
      rand: random(763 + route.seed),
    });
    // Leave two possible passes around the first car on every highway.
    const desert = route.id === 'desert',
      city = route.id === 'city',
      alpine = route.id === 'mountains';
    this.add(city ? 3 : 0, -1, desert ? 17 : 10.5, 24, alpine ? 1 : 0);
    this.add(alpine ? 2 : 1, 1, desert ? 24 : 16, desert ? 19 : 23, desert ? 2 : 1);
    this.add(city ? 5 : 2, 0, alpine ? 28 : 32, 19, city ? 1 : 0);
    this.add(4, -1, 52, 28, 1);
    this.add(6, 1, 67, 21, city ? 0 : 2);
    this.add(3, 0, 93, 26, 0);
    this.add(1, -1, 119, 29, 0);
    if (city || alpine) {
      this.add(2, -1, 82, 25, 0);
      this.add(7, 1, 108, 20, alpine ? 2 : 1);
    }
    if (race) for (const car of this.cars) car.d += 44;
    this.next = race ? 190 : 146;
    this.behind = 1;
    this.populate();
  }
  add(color, lane, d, v, type) {
    this.cars.push({
      x: lane * LANE,
      d,
      lane,
      v,
      want: v,
      type,
      color,
      half: type === 2 ? 3.41 : 2.28,
      passed: false,
      signal: 0,
      change: 0,
      cooldown: (2 + this.rand() * 10) * this.route.merge,
      braking: false,
    });
  }
  populate() {
    this.cars = this.cars.filter((c) => c.d > this.d - 50 && c.d < this.d + 570);
    // When the player slows down, feed faster traffic from behind.
    if (this.behind <= 0 && this.speed < 28) {
      this.behind = 1.9 + this.rand() * 1.6;
      const lane = Math.floor(this.rand() * 3) - 1;
      if (this.cars.every((c) => c.d > this.d - 15 || c.lane !== lane)) {
        this.add(Math.floor(this.rand() * 8), lane, this.d - 42, 27 - lane * 2, 0);
        this.cars.at(-1).fromBehind = true;
      }
    }
    let front = Math.max(this.d, ...this.cars.map((c) => c.d));
    while (front < this.d + 390) {
      const lane = Math.floor(this.rand() * 3) - 1;
      const type = this.rand() < this.route.trucks && lane !== -1 ? 2 : this.rand() < 0.4 ? 1 : 0;
      const speed = type === 2 ? 17 + this.rand() * 5 : 23 - lane * 3 + this.rand() * 6;
      const at = Math.max(
        this.next,
        front + 12 + this.rand() * (this.d > 2100 ? 24 : 34) * this.route.spacing,
      );
      this.add(Math.floor(this.rand() * 8), lane, at, speed, type);
      front = at;
      this.next = 0;
    }
  }
  traffic(dt) {
    this.behind -= dt;
    for (const c of this.cars) {
      let speed = c.want;
      const rearGap = this.d - c.d - c.half - 1;
      if (rearGap > 0 && rearGap < 48 && Math.abs(c.x - this.x) < 1.65) {
        speed = Math.min(speed, Math.max(0, this.speed + (rearGap - 9) * 0.5));
        c.v = Math.min(c.v, this.speed + Math.max(0, rearGap - 1) * 1.6);
      }
      c.cooldown -= dt;
      // Keep a following gap in both the current and reserved lane.
      for (const f of this.cars) {
        if (f === c || f.d <= c.d || f.d - c.d > 43) continue;
        if (Math.abs(f.x - c.x) < 2.37 || Math.abs(f.x - (c.lane + c.signal) * LANE) < 2.37) {
          speed = Math.min(speed, Math.max(0, f.v + (f.d - c.d - f.half - c.half - 12) * 0.55));
        }
      }
      c.braking = speed < c.v - 1;
      c.v += clamp(speed - c.v, -6 * dt, 2.1 * dt);
      c.d += c.v * dt;
      if (c.signal) {
        c.change += dt;
        const t = clamp((c.change - 1.55) / 2.45, 0, 1);
        c.x = (c.lane + c.signal * smooth(t)) * LANE;
        if (t >= 1) {
          c.lane += c.signal;
          c.signal = 0;
          c.cooldown = (7 + this.rand() * 13) * this.route.merge;
        }
      } else if (c.cooldown <= 0 && c.type !== 2 && c.d - this.d > 35 && c.d - this.d < 195) {
        const dir = c.lane === 0 ? (this.rand() < 0.57 ? -1 : 1) : -c.lane;
        const safe = this.cars.every(
          (f) =>
            f === c ||
            Math.abs(f.d - c.d) > 29 + 4 * Math.abs(f.v - c.v) ||
            (Math.abs(f.x - (c.lane + dir) * LANE) > 2.5 && f.lane + f.signal !== c.lane + dir),
        );
        if (safe) {
          c.signal = dir;
          c.change = 0;
        } else c.cooldown = 1.3;
      }
    }
  }
  step(dt, input) {
    if (this.done) return;
    this.time += dt;
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    if (!this.comboLeft) this.multiplier = 1;
    const braking = (this.brake = input.brake);
    this.boosting = !!input.boost && !braking && this.nitro > 0;
    if (this.boosting) this.nitro = Math.max(0, this.nitro - dt / this.spec.nitroSeconds);
    this.boostEffect += (Number(this.boosting) - this.boostEffect) * (1 - Math.exp(-dt * 8));
    // Nitro can stand in for the throttle on touch. Roll off smoothly above normal top speed.
    const { top, boost, acceleration } = this.spec;
    let a = -1.35 - 0.00082 * this.speed ** 2;
    if (braking) a = -this.spec.braking;
    else if (this.boosting) a = 21 + (acceleration - 10.4) - 9 * (this.speed / boost) ** 2;
    else if (input.throttle || input.boost) {
      a = this.speed > top ? -7.5 : acceleration - (acceleration - 1.5) * (this.speed / top) ** 2;
    }
    const ceiling = this.boosting || this.speed > top ? boost : top;
    this.speed = clamp(this.speed + a * dt, 0, ceiling);
    this.peak = Math.max(this.peak, this.speed);
    this.pitch += ((this.speed > 0 ? -a * 0.0013 : 0) - this.pitch) * (1 - Math.exp(-dt * 6));
    const end = this.d + this.speed * dt;
    this.d = Math.min(LENGTH, end);
    const aim = input.axis * Math.min(this.speed * 0.51, 4.9 + this.speed * 0.038);
    this.vx += (aim - this.vx) * (1 - Math.exp(-dt * (input.axis ? 5.8 : 9)));
    this.x = clamp(this.x + this.vx * dt, -EDGE, EDGE);
    if (Math.abs(this.x) >= EDGE) this.vx = 0;
    // A quick shoulder pass costs some speed. Lingering by the rail costs much more.
    const outside = clamp((Math.abs(this.x) - this.route.shoulder) * 5, 0, 1);
    this.shoulder = clamp(this.shoulder + dt * (outside ? 1 : -2), 0, 1);
    const drag = (0.11 + 0.47 * this.shoulder) * outside * Math.max(0, this.speed - 10);
    this.speed = Math.max(0, this.speed - drag * dt);
    const bend = clamp(
      ((slope(this.d + 9, this.route) - slope(this.d - 9, this.route)) * this.speed ** 2) / 185,
      -0.1,
      0.1,
    );
    this.lean += (this.vx * 0.074 + bend - this.lean) * (1 - Math.exp(-dt * 9));
    this.traffic(dt);
    this.populate();
    if (this.race) advanceGrid(this, dt, LANE, LENGTH);
    for (const c of this.cars) {
      const dz = c.d - this.d,
        dx = Math.abs(this.x - c.x),
        limit = c.half + 0.96;
      if (c.fromBehind && dz > limit) c.fromBehind = false;
      if (Math.abs(dz) < limit && dx < (c.type === 2 ? 1.47 : 1.235)) {
        this.crashed = this.done = true;
        return;
      }
      if (dz < -limit && !c.passed && !c.fromBehind) {
        c.passed = true;
        this.overtakes++;
        const close = dx < (c.type === 2 ? 2.22 : 2) && this.speed * 3.6 >= 100 && this.speed - c.v >= 4;
        if (close) {
          this.multiplier = Math.min(5, this.multiplier + 1);
          this.bestCombo = Math.max(this.bestCombo, this.multiplier);
          this.comboLeft = COMBO_SECONDS;
          this.nitro = Math.min(1, this.nitro + 0.12);
        }
        this.onPass?.(close, c.x - this.x);
      }
    }
    // Consume a gem once the bike touches it or has passed it.
    const gem = this.diamonds[this.nextDiamond];
    if (gem && this.d >= gem.d - 1) {
      if (Math.abs(this.x - gem.x) <= 0.87 && this.d <= gem.d + 1) {
        this.collected++;
        const earned = DIAMOND_POINTS * this.multiplier;
        this.points += earned;
        this.onEarn?.(earned);
        this.nitro = Math.min(1, this.nitro + 0.075);
        this.nextDiamond++;
      } else if (this.d > gem.d + 1) this.nextDiamond++;
    }
    const gate = this.gates[this.splits.length];
    if (gate && this.d >= gate.d) {
      const speed = Math.round(this.speed * 3.6),
        passed = speed >= gate.target;
      this.splits.push({ speed, passed, time: this.time });
      if (passed) this.nitro = 1;
    }
    this.done = this.d === LENGTH;
    if (this.done && this.race) {
      this.finish = this.time - (end - LENGTH) / this.speed;
      if (this.position === 1) {
        this.winBonus = this.race.reward;
        this.onEarn?.(this.winBonus);
      }
    }
  }
  get position() {
    return (
      1 +
      this.rivals.filter((r) =>
        this.finish === null ? r.d > this.d : r.finish !== null && r.finish <= this.finish,
      ).length
    );
  }
  get gearedSpeed() {
    return this.speed * 3.6 * (78 / this.spec.top);
  }
  get gear() {
    return [84, 128, 170, 211, 249].filter((s) => this.gearedSpeed >= s).length + 1;
  }
  get rpm() {
    return Math.min(1, 0.12 + (this.gearedSpeed / [96, 149, 193, 234, 273, 295][this.gear - 1]) * 0.88);
  }
}
