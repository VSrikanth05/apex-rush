import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, bestKey } from '../src/routes.js';
import { Collection } from '../src/catalog.js';
import { Ride } from '../src/ride.js';

test('old garage saves retain points, owned bikes and levels when maps are added', () => {
  let data = JSON.stringify({
    balance: 300,
    equipped: 'viper',
    owned: ['r16', 'viper'],
    levels: { viper: { nitro: 2 } },
  });
  const storage = {
    getItem: () => data,
    setItem: (key, value) => {
      data = value;
    },
  };
  const garage = new Collection(storage, [500]);
  assert.equal(garage.route.id, 'coast');
  assert.equal(garage.balance, 300);
  assert.equal(garage.selectMap(routes[2]), false);
  assert.equal(garage.selectMap({ ...routes[2], price: 0 }), false);
  assert.equal(garage.balance, 300);
  assert.ok(garage.selectMap(routes[1]));
  const reloaded = new Collection(storage, [500]);
  assert.equal(reloaded.balance, 0);
  assert.equal(reloaded.route.id, 'desert');
  assert.equal(reloaded.current.id, 'viper');
  assert.equal(reloaded.spec().nitroSeconds, 4);
  assert.ok(reloaded.selectMap(routes[0]));
  assert.ok(reloaded.selectMap(routes[1]));
  assert.equal(reloaded.balance, 0);
  assert.deepEqual(reloaded.maps, ['coast', 'desert']);
});

test('fastest times stay separate and preserve the original coast record', () => {
  const data = new Map([['apex-best', '69.5']]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const garage = new Collection(storage);
  assert.equal(garage.recordTime(routes[0], 70), false);
  assert.equal(garage.recordTime(routes[1], 82), true);
  assert.equal(garage.recordTime(routes[1], 74), true);
  const restored = new Collection(storage);
  assert.equal(restored.bestTime(routes[0]), 69.5);
  assert.equal(restored.bestTime(routes[1]), 74);
  assert.equal(restored.bestTime(routes[2]), 0);
});

test('maps have distinct roads, diamond trails, traffic and timed records', () => {
  const rides = routes.map((route) => new Ride(undefined, route));
  assert.equal(new Set(routes.map(bestKey)).size, 4);
  assert.equal(bestKey(routes[0]), 'apex-best');
  assert.equal(new Set(routes.map((route) => route.center(1620))).size, 4);
  assert.equal(new Set(rides.map((ride) => JSON.stringify(ride.diamonds))).size, 4);
  assert.equal(new Set(rides.map((ride) => JSON.stringify(ride.cars))).size, 4);
  assert.ok(rides[2].cars.length > rides[0].cars.length);
  assert.ok(
    rides[1].cars.filter((c) => c.type === 2).length > rides[0].cars.filter((c) => c.type === 2).length,
  );
});

test('each route uses its own gate targets in the ride', () => {
  for (const route of routes) {
    const ride = new Ride(undefined, route);
    ride.cars = [];
    ride.diamonds = [];
    ride.populate = () => {};
    for (const [i, target] of route.targets.entries()) {
      ride.nitro = 0;
      ride.speed = (target - (i === 1 ? 1 : 0)) / 3.6;
      ride.d = ride.gates[i].d - 0.1;
      ride.step(1 / 120, { axis: 0, throttle: true });
      assert.equal(ride.splits[i].passed, i !== 1);
      assert.equal(ride.nitro, i === 1 ? 0 : 1);
    }
  }
});
