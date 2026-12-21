import test from 'node:test';
import assert from 'node:assert/strict';
import { fleet, Collection, upgrades, launchTime } from '../src/catalog.js';
import { Ride } from '../src/ride.js';

function storage() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test('old scores credited only once and exact-price purchases survive reload', () => {
  const store = storage(),
    history = [180, 60, 10];
  const garage = new Collection(store, history);
  assert.equal(garage.balance, 250);
  assert.equal(garage.equip(fleet[2]), false);
  assert.equal(garage.current.id, 'r16');
  assert.equal(garage.equip(fleet[1]), true);
  const saved = new Collection(store, history);
  assert.equal(saved.balance, 0);
  assert.equal(saved.current.id, 'viper');
  saved.earn(30);
  assert.ok(saved.equip(fleet[0]) && saved.equip(fleet[1]));
  assert.equal(saved.balance, 30);
  assert.deepEqual(saved.owned, ['r16', 'viper']);
});

test('a combo pickup is banked once and retained through a crash and restart', () => {
  const store = storage(),
    garage = new Collection(store),
    ride = new Ride();
  ride.onEarn = (n) => garage.earn(n);
  ride.multiplier = 4;
  ride.comboLeft = 2;
  ride.diamonds = [{ x: 0, d: 1 }];
  for (let i = 0; i < 500; i++) ride.step(1 / 120, { axis: 0, throttle: true });
  assert.ok(ride.crashed);
  assert.equal(ride.points, 40);
  assert.equal(new Collection(store, [40]).balance, 40);
});

test('storage unavailable leaves a working session garage', () => {
  const garage = new Collection(null);
  garage.earn(1200);
  assert.ok(garage.equip(fleet[3]));
  assert.equal(garage.saved, false);
  assert.equal(garage.balance, 0);
});

for (const bike of fleet)
  test(bike.name + ' reaches its rated speed and higher nitro speed', () => {
    const ride = new Ride(bike);
    ride.cars = [];
    ride.populate = () => {};
    ride.diamonds = [];
    ride.speed = 0;
    const run = (n, boost = false) => {
      for (let i = 0; i < n; i++) ride.step(1 / 120, { axis: 0, throttle: true, boost });
    };
    run(120);
    assert.ok(Math.abs(ride.speed - bike.acceleration) < 0.2);
    run(2400);
    assert.equal(ride.speed, bike.top);
    ride.nitro = 1;
    run(240, true);
    assert.equal(ride.speed, bike.boost);
    run(400);
    assert.ok(Math.abs(ride.speed - bike.top) < 0.08);
  });

test('upgrade purchases require ownership, funds and an available level', () => {
  const store = storage();
  const garage = new Collection(store);
  garage.earn(60);
  assert.equal(garage.upgrade(fleet[3], 'speed'), false);
  assert.equal(garage.upgrade(fleet[0], 'unknown'), false);
  assert.equal(garage.balance, 60);
  assert.ok(garage.upgrade(fleet[0], 'speed'));
  assert.equal(garage.balance, 0);
  assert.equal(garage.upgrade(fleet[0], 'brakes'), false);
  garage.earn(600);
  assert.ok(garage.upgrade(fleet[0], 'speed'));
  assert.ok(garage.upgrade(fleet[0], 'speed'));
  assert.equal(garage.upgrade(fleet[0], 'speed'), false);
  const restored = new Collection(store);
  assert.equal(restored.balance, 280);
  assert.equal(restored.levels.r16.speed, 3);
  assert.ok(restored.equip(fleet[1]));
  assert.equal(restored.spec().top, fleet[1].top);
  assert.equal(restored.spec(fleet[0]).top, fleet[0].top + 24 / 3.6);
});

function measure(spec) {
  const ride = new Ride(spec);
  ride.populate = () => {};
  ride.cars = [];
  ride.diamonds = [];
  ride.speed = 0;
  const step = (input) => ride.step(1 / 120, { axis: 0, ...input });
  while (ride.speed < 100 / 3.6 && ride.time < 4) step({ throttle: true });
  const launch = ride.time;
  ride.speed = 100 / 3.6;
  const start = ride.d;
  while (ride.speed > 0 && ride.time < 7) step({ brake: true });
  const distance = ride.d - start;
  for (let i = 0; i < 3000; i++) step({ throttle: true });
  const top = ride.speed;
  // Measure a single tank on the clear stretch before the first speed gate refill.
  ride.d = 0;
  ride.nitro = 1;
  const time = ride.time;
  while (ride.nitro > 0 && ride.time - time < 6) step({ boost: true });
  return { launch, distance, top, boost: ride.speed, duration: ride.time - time };
}

for (const bike of fleet)
  test(bike.name + ' upgrade levels change actual performance', () => {
    const garage = new Collection(storage());
    garage.earn(bike.price + 1520);
    assert.ok(garage.equip(bike));
    let before = measure(garage.spec());
    for (let level = 1; level <= 3; level++) {
      for (const part of upgrades) assert.ok(garage.upgrade(bike, part));
      const spec = garage.spec();
      const after = measure(spec);
      assert.ok(Math.abs((after.top - before.top) * 3.6 - 8) < 0.01);
      assert.ok(Math.abs((after.boost - before.boost) * 3.6 - 8) < 0.01);
      assert.ok(after.launch < before.launch);
      assert.ok(Math.abs(after.launch - launchTime(spec)) < 0.01);
      assert.ok(after.distance < before.distance);
      assert.ok(Math.abs(after.duration - (3 + level * 0.5)) < 0.01);
      before = after;
    }
    assert.equal(garage.balance, 0);
  });
