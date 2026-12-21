import test from 'node:test';
import assert from 'node:assert/strict';
import { Ride, LANE, LENGTH, EDGE } from '../src/ride.js';

const dt = 1 / 120;
function run(ride, seconds, controls = {}) {
  const input = { axis: 0, ...controls };
  for (let i = 0; i < Math.round(seconds / dt); i++) ride.step(dt, input);
}

test('braking takes priority and the bike can pull away from a stop', () => {
  const r = new Ride();
  run(r, 6, { throttle: true, brake: true });
  assert.equal(r.speed, 0);
  run(r, 10, { brake: true });
  assert.equal(r.crashed, false);
  assert.equal(r.overtakes, 0);
  run(r, 1, { throttle: true });
  assert.ok(r.speed > 9);
});
test('steering is continuous, lean unwinds, and the shoulder slows the bike', () => {
  const r = new Ride();
  run(r, 0.32, { axis: 1 });
  assert.ok(r.x > 0 && r.x < LANE && r.lean > 0);
  run(r, 0.63);
  assert.ok(Math.abs(r.lean) < 0.06 && r.x < LANE);
  r.cars = [];
  run(r, 4, { axis: 1, throttle: true });
  assert.equal(r.x, EDGE);
  assert.ok(r.speed < 30 && r.speed > 10);
  run(r, 0.4, { axis: -1 });
  assert.ok(r.x < 5);
});
test('a collision ends the ride immediately and freezes distance, score and time', () => {
  const r = new Ride();
  run(r, 2, { throttle: true });
  assert.ok(r.done && r.crashed);
  assert.ok(r.time < 2);
  assert.equal(r.points, 20);
  const result = [r.d, r.points, r.time];
  run(r, 4, { axis: 1, throttle: true });
  assert.deepEqual([r.d, r.points, r.time], result);
});
test('diamonds count once, missed diamonds expire, and restart replenishes them', () => {
  const r = new Ride();
  r.diamonds = [
    { x: 0, d: 2 },
    { x: LANE, d: 6 },
    { x: 0.5, d: 10 },
  ];
  run(r, 0.05);
  assert.equal(r.points, 10);
  run(r, 0.2);
  assert.equal(r.points, 10);
  run(r, 0.2);
  assert.equal(r.points, 20);
  const next = new Ride();
  assert.equal(next.points, 0);
  assert.equal(next.nextDiamond, 0);
  assert.ok(next.diamonds.at(-1).d > LENGTH - 140);
});
test('an overtake counts once, even after being passed back', () => {
  const r = new Ride();
  r.cars = [];
  r.add(0, 1, 10, 24, 0);
  run(r, 1.8, { throttle: true });
  assert.equal(r.overtakes, 1);
  run(r, 3.6, { brake: true });
  assert.equal(r.overtakes, 1);
});
test('passing along either lane divider clears the first group', () => {
  for (let axis of [-1, 1]) {
    const r = new Ride();
    run(r, 0.37, { axis, throttle: true });
    run(r, 2.2, { throttle: true });
    assert.equal(r.crashed, false);
    assert.ok(r.overtakes >= 3);
  }
});
test('traffic signals before moving, passes open up and finish freezes results', () => {
  const r = new Ride();
  let changes = 0;
  for (let i = 0; i < 120 * 180 && !r.done; i++) {
    r.step(dt, { axis: Math.min(1, Math.max(-1, (LANE / 2 - r.x) * 2.3)), throttle: r.time > 1.2 });
    for (const c of r.cars) {
      if (c.signal && c.change < 1.55) assert.equal(c.x, c.lane * LANE);
      if (c.signal && c.change > 1.55 && c.change < 1.55 + dt) changes++;
      assert.ok(
        !r.cars.some((o) => c !== o && Math.abs(c.x - o.x) < 2 && Math.abs(o.d - c.d) < c.half + o.half),
      );
    }
  }
  assert.ok(changes >= 5);
  assert.equal(r.d, LENGTH);
  assert.equal(r.crashed, false);
  assert.ok(r.points > 0);
  assert.ok(r.overtakes > 40);
  const time = r.time;
  run(r, 2);
  assert.equal(r.time, time);
});
test('nitro boosts above normal top speed, brakes cut boost, and empty tanks stay empty', () => {
  const r = new Ride();
  r.cars = [];
  r.next = 370;
  r.diamonds = [];
  r.speed = 78;
  run(r, 0.55, { boost: true });
  assert.ok(r.speed > 82 && r.nitro < 0.5 && r.boosting);
  const charge = r.nitro;
  const before = r.speed;
  run(r, 0.1, { brake: true, boost: true });
  assert.ok(r.speed < before && r.speed > 78 && !r.boosting);
  assert.equal(r.nitro, charge);
  run(r, 1.4, { boost: true });
  assert.equal(r.crashed, false);
  assert.equal(r.nitro, 0);
  assert.equal(r.boosting, false);
  assert.ok(r.peak <= 94);
});

test('close passes stack up to 5x, raise diamond value and expire after three seconds', () => {
  const r = new Ride();
  r.cars = [];
  r.diamonds = [{ d: 8, x: 0 }];
  r.nitro = 0;
  for (let i = 0; i < 6; i++) {
    r.add(1, 0, r.d - 3.21, 18, 0);
    r.cars.at(-1).x = 1.65;
    r.step(dt, { axis: 0, throttle: true });
    r.cars = [];
    assert.equal(r.multiplier, Math.min(i + 2, 5));
  }
  run(r, 0.35);
  assert.equal(r.collected, 1);
  assert.equal(r.points, 50);
  assert.ok(r.nitro > 0.75);
  run(r, 3);
  assert.equal(r.multiplier, 1);
  assert.equal(r.bestCombo, 5);
});
test('each speed gate refills nitro once and only when its target is reached', () => {
  for (const fast of [false, true]) {
    const r = new Ride();
    r.cars = [];
    r.d = 819.93;
    r.speed = fast ? 49 : 28;
    r.step(dt, { axis: 0 });
    assert.equal(r.splits.length, 1);
    assert.equal(r.splits[0].passed, fast);
    assert.equal(r.nitro, fast ? 1 : 0.5);
    r.nitro = 0.1;
    run(r, 0.08);
    assert.equal(r.nitro, 0.1);
  }
});
