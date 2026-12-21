import { routes, bestKey } from './routes.js';
// Physics uses metres per second. The garage and speedometer display km/h.
export const fleet = [
  { id: 'r16', name: 'R-16', type: 'Supersport', price: 0, top: 78, boost: 94, acceleration: 10.4 },
  {
    id: 'viper',
    name: 'Viper',
    type: 'Streetfighter',
    price: 250,
    top: 83.33,
    boost: 98,
    acceleration: 13.8,
  },
  {
    id: 'comet',
    name: 'Comet',
    type: 'Endurance racer',
    price: 650,
    top: 89,
    boost: 104,
    acceleration: 12.4,
  },
  {
    id: 'phantom',
    name: 'Phantom',
    type: 'Hyperbike',
    price: 1200,
    top: 95,
    boost: 110,
    acceleration: 14.6,
  },
].map((bike) => ({ ...bike, braking: 15.8, nitroSeconds: 3 }));

export const upgradeCosts = [60, 120, 200];
export const upgrades = ['speed', 'acceleration', 'brakes', 'nitro'];

export function tunedSpec(bike, levels) {
  const extraSpeed = (levels.speed * 8) / 3.6;
  return {
    ...bike,
    top: bike.top + extraSpeed,
    boost: bike.boost + extraSpeed,
    acceleration: bike.acceleration + levels.acceleration,
    braking: bike.braking + 2 * levels.brakes,
    nitroSeconds: bike.nitroSeconds + 0.5 * levels.nitro,
  };
}

// Time from rest under the same quadratic drag law as the ride.
export function launchTime(spec) {
  const drag = Math.sqrt(1 - 1.5 / spec.acceleration) / spec.top;
  return Math.atanh((100 / 3.6) * drag) / (spec.acceleration * drag);
}

const key = 'apex-garage-v1';
const valid = (n) => Number.isSafeInteger(n) && n >= 0;

export class Collection {
  constructor(storage, scores = []) {
    this.storage = storage;
    this.times = new Map();
    let saved;
    try {
      saved = JSON.parse(storage.getItem(key));
    } catch {}
    const historical = scores
      .slice(0, 3)
      .filter(valid)
      .reduce((sum, n) => sum + n, 0);
    this.balance = valid(saved?.balance) ? saved.balance : saved || !valid(historical) ? 0 : historical;
    this.owned = fleet
      .filter((b) => !b.price || (Array.isArray(saved?.owned) && saved.owned.includes(b.id)))
      .map((b) => b.id);
    this.maps = routes
      .filter((r) => !r.price || (Array.isArray(saved?.maps) && saved.maps.includes(r.id)))
      .map((r) => r.id);
    this.route = routes.find((r) => r.id === saved?.route && this.maps.includes(r.id)) || routes[0];
    this.levels = {};
    for (const { id } of fleet) {
      this.levels[id] = {};
      for (const part of upgrades) {
        const level = saved?.levels?.[id]?.[part];
        this.levels[id][part] =
          this.owned.includes(id) && valid(level) && level <= upgradeCosts.length ? level : 0;
      }
    }
    this.current = fleet.find((b) => b.id === saved?.equipped && this.owned.includes(b.id)) || fleet[0];
    this.save();
  }
  save() {
    try {
      this.storage.setItem(
        key,
        JSON.stringify({
          balance: this.balance,
          owned: this.owned,
          equipped: this.current.id,
          levels: this.levels,
          maps: this.maps,
          route: this.route.id,
        }),
      );
      this.saved = true;
    } catch {
      this.saved = false;
    }
  }
  earn(points) {
    if (!valid(points) || !valid(this.balance + points)) return;
    this.balance += points;
    this.save();
  }
  spec(bike = this.current) {
    return tunedSpec(bike, this.levels[bike.id]);
  }
  upgrade(bike, part) {
    if (!fleet.includes(bike) || !this.owned.includes(bike.id) || !upgrades.includes(part)) return false;
    const levels = this.levels[bike.id];
    const cost = upgradeCosts[levels[part]];
    if (cost === undefined || this.balance < cost) return false;
    this.balance -= cost;
    levels[part]++;
    this.save();
    return true;
  }
  bestTime(route) {
    let best = this.times.get(route.id) || 0;
    try {
      const saved = Number(this.storage.getItem(bestKey(route)));
      if (Number.isFinite(saved) && saved > 0 && (!best || saved < best)) best = saved;
    } catch {}
    return best;
  }
  recordTime(route, time) {
    const best = this.bestTime(route);
    if (!Number.isFinite(time) || time <= 0 || (best && best <= time)) return false;
    this.times.set(route.id, time);
    try {
      this.storage.setItem(bestKey(route), String(time));
    } catch {}
    return true;
  }
  selectMap(route) {
    if (!routes.includes(route)) return false;
    if (!this.maps.includes(route.id)) {
      if (this.balance < route.price) return false;
      this.balance -= route.price;
      this.maps.push(route.id);
    }
    this.route = route;
    this.save();
    return true;
  }
  equip(bike) {
    if (!fleet.includes(bike)) return false;
    if (!this.owned.includes(bike.id)) {
      if (this.balance < bike.price) return false;
      this.balance -= bike.price;
      this.owned.push(bike.id);
    }
    this.current = bike;
    this.save();
    return true;
  }
}
