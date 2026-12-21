import test from 'node:test';
import assert from 'node:assert/strict';
import { Ride, LENGTH } from '../src/ride.js';
import { routes } from '../src/routes.js';
import { classes } from '../src/race.js';
import { fleet, Collection } from '../src/catalog.js';

test('solo rides have neither rivals nor win bonuses', () => {
  const r = new Ride();
  assert.equal(r.rivals.length, 0);
  r.d = LENGTH - 0.1;
  r.step(1 / 120, { axis: 0 });
  assert.ok(r.done);
  assert.equal(r.winBonus, 0);
});
test('traffic crashes stop the field and forfeit the prize', () => {
  const r = new Ride(fleet[0], routes[1], classes[2]);
  let earned = 0;
  r.onEarn = (v) => (earned += v);
  for (let i = 0; i < 600; ++i) r.step(1 / 120, { axis: 0, throttle: true });
  assert.ok(r.crashed);
  assert.equal(r.winBonus, 0);
  assert.equal(earned, r.points);
  const before = r.rivals.map((b) => b.d);
  r.step(1 / 120, { axis: 0 });
  assert.deepEqual(
    r.rivals.map((b) => b.d),
    before,
  );
});
test('finish order uses the crossing time even within one physics step', () => {
  for (const gap of [0.1, 0.48]) {
    const r = new Ride(fleet[0], routes[0], classes[1]);
    r.cars = [];
    r.diamonds = [];
    r.populate = () => {};
    r.d = LENGTH - 0.25;
    r.speed = 60;
    const rival = r.rivals[0];
    rival.d = LENGTH - gap;
    rival.speed = 60;
    r.step(1 / 120, { axis: 0, throttle: true });
    assert.ok(r.done && rival.finish !== null);
    assert.equal(r.position, gap < 0.25 ? 2 : 1);
    assert.equal(r.winBonus, gap < 0.25 ? 0 : 300);
  }
});

test('all opponents can finish ahead and no points are paid for fourth place', () => {
  const r = new Ride(fleet[0], routes[2], classes[0]);
  r.cars = [];
  r.diamonds = [];
  r.populate = () => {};
  let earned = 0;
  r.onEarn = (v) => (earned += v);
  for (let i = 0; i < 120 * 108; i++) r.step(1 / 120, { axis: 0, brake: true });
  assert.ok(r.rivals.every((b) => b.finish !== null));
  r.d = LENGTH - 0.1;
  r.speed = 40;
  r.step(1 / 120, { axis: 0 });
  assert.ok(r.done);
  assert.equal(r.position, 4);
  assert.equal(earned, 0);
});

// Reproducible steering inputs for full 5 km runs with real traffic and pickups.
for (const [i, route] of routes.entries()) {
  for (const difficulty of classes) {
    test(route.name + ' / ' + difficulty.name + ' pays the exact bonus once for first place', () => {
      const wallet = new Collection(null);
      const ride = new Ride(fleet[[0, 3, 3, 0][i]], route, difficulty);
      assert.equal(ride.position, 4);
      ride.onEarn = (points) => wallet.earn(points);
      let moved = false;
      for (let j = 0; j < 120 * 110 && !ride.done; j++) {
        const target = i === 3 && ride.d > 3810 ? -1.925 : 1.925;
        const gas = ride.time > [0.2, 0, 3, 0.5][i];
        ride.step(1 / 120, {
          axis: Math.min(1, Math.max(-1, (target - ride.x) * 2.3)),
          throttle: gas,
          boost: gas,
        });
        moved ||= ride.rivals.some((b) => Math.abs(b.vx) > 1);
      }
      assert.ok(moved);
      assert.equal(ride.d, LENGTH);
      assert.ok(ride.done && !ride.crashed);
      assert.equal(ride.position, 1);
      assert.equal(ride.winBonus, difficulty.reward);
      for (let j = 0; j < 15; j++) ride.step(1 / 120, { axis: 0 });
      assert.equal(wallet.balance, ride.points + difficulty.reward);
    });
  }
}
