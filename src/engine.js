// One waveform period represents two crank revolutions. Unequal firing intervals
// change the pulse shape and the exhaust harmonics, even at the same shaft speed.
const engines = {
  r16: {
    firing: [0, 180, 360, 540],
    idle: 1450,
    redline: 14700,
    body: 0.46,
    brightness: 1.04,
    resonance: 205,
    intake: 1160,
    whine: 0.019,
  },
  viper: {
    firing: [0, 270],
    idle: 1200,
    redline: 10100,
    body: 0.55,
    brightness: 0.73,
    resonance: 188,
    intake: 510,
    whine: 0.006,
  },
  comet: {
    firing: [0, 240, 480],
    idle: 1370,
    redline: 13000,
    body: 0.53,
    brightness: 0.87,
    resonance: 172,
    intake: 685,
    whine: 0.063,
  },
  phantom: {
    firing: [0, 90, 290, 380],
    idle: 1520,
    redline: 13900,
    body: 0.46,
    brightness: 1.18,
    resonance: 263,
    intake: 1180,
    whine: 0.024,
  },
};

function exhaustWave(ctx, profile) {
  const real = new Float32Array(65),
    imag = new Float32Array(65);
  const { firing, brightness, body } = profile;
  for (let n = 1; n < real.length; n++) {
    const level = Math.exp(-n / (13 * brightness)) / firing.length;
    firing.forEach((angle, cylinder) => {
      const phase = (2 * Math.PI * n * angle) / 720;
      // Slight differences in cylinder strength and header length break perfect symmetry.
      const weight = level * [1, 0.87, 0.95, 0.82][cylinder];
      real[n] += weight * Math.cos(phase);
      imag[n] += weight * Math.sin(phase);
    });
  }
  // Crank and cam orders fill in the low end between exhaust pulses.
  imag[1] += body * 0.65;
  imag[2] += body;
  return ctx.createPeriodicWave(real, imag);
}

export function createEngine(ctx, output, noise, id) {
  const profile = engines[id];
  function gain(volume) {
    const node = ctx.createGain();
    node.gain.value = volume;
    return node;
  }
  function filter(type, hz, q) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
  }
  const master = gain(0),
    exhaust = ctx.createOscillator();
  exhaust.setPeriodicWave(exhaustWave(ctx, profile));
  const high = filter('highpass', 38, 0.55),
    throat = filter('peaking', profile.resonance, 0.94);
  throat.gain.value = 4;
  const muffler = filter('lowpass', 900, -3);
  const drive = gain(0.5);
  exhaust.connect(high).connect(throat).connect(muffler).connect(drive).connect(master);

  // Filtered air rushing through the intake is modulated by the cylinder pulses.
  const breath = filter('bandpass', profile.intake, 0.82),
    air = gain(0),
    pulse = gain(1);
  noise.connect(breath).connect(pulse).connect(air).connect(master);
  muffler.connect(gain(0.82)).connect(pulse.gain);

  // A softer, higher gear whine tracks shaft speed. Slowly varying detune keeps
  // both layers moving without retriggering an oscillator on every frame.
  const gears = ctx.createOscillator(),
    whine = gain(0);
  gears.connect(whine).connect(master);
  const flutter = filter('lowpass', 35, -5),
    drift = gain(515);
  noise.connect(flutter).connect(drift);
  drift.connect(exhaust.detune);
  drift.connect(gears.detune);
  // The exhaust note varies in strength with combustion. A low, broad
  // resonance adds the rumble audible underneath the higher firing orders.
  const turbulence = filter('lowpass', 68, -4),
    rumble = filter('lowpass', 140, 5);
  const bodyGain = gain(0);
  noise.connect(turbulence).connect(gain(2.9)).connect(drive.gain);
  noise.connect(rumble).connect(bodyGain).connect(master);
  const damping = filter('lowpass', 3900, -3);
  master.connect(damping).connect(output);
  exhaust.start();
  gears.start();

  let lastGear,
    lastShift = -1,
    first = true;
  return {
    id,
    update(ride, throttle, now = ctx.currentTime) {
      const load = ride.brake ? 0 : throttle ? 1 : 0.15;
      const boost = ride.boostEffect;
      const rev = Math.max(0, (ride.rpm - 0.12) / 0.88);
      const rpm = profile.idle + (profile.redline - profile.idle) * rev + 360 * load + 550 * boost;
      const hz = rpm / 120;
      const change = (param, to, time) => {
        if (first) param.setValueAtTime(to, now);
        else param.setTargetAtTime(to, now, time);
      };
      change(exhaust.frequency, hz, 0.058);
      change(gears.frequency, hz * 9.04, 0.072);
      change(
        muffler.frequency,
        (420 + rev * 900 + load * (440 + rev * 1630) + boost * 570) * profile.brightness,
        0.065,
      );
      change(breath.frequency, profile.intake * (0.56 + rev * 0.89 + load * 0.28), 0.095);
      change(air.gain, 0.08 + rev * 0.19 + load * 0.32 + boost * 0.12, 0.08);
      change(rumble.frequency, 72 + rev * 92, 0.095);
      change(bodyGain.gain, 0.46 + load * 0.53 + boost * 0.1, 0.085);
      change(whine.gain, profile.whine * rev * (0.44 + load * 0.56), 0.09);
      change(drive.gain, 0.41 + load * 0.32 + boost * 0.06, 0.054);
      // Briefly unload the drivetrain on upshifts, then feed torque back in.
      if (ride.gear > lastGear && throttle) lastShift = now;
      const shifting = now - lastShift < 0.065;
      master.gain.setTargetAtTime(shifting ? 0.18 : 0.45 + rev * 0.045, now, shifting ? 0.018 : 0.038);
      lastGear = ride.gear;
      first = false;
    },
    stop() {
      const now = ctx.currentTime;
      master.gain.setTargetAtTime(0, now, 0.012);
      exhaust.onended = () => {
        noise.disconnect(breath);
        noise.disconnect(rumble);
        noise.disconnect(turbulence);
        noise.disconnect(flutter);
        master.disconnect();
      };
      exhaust.stop(now + 0.1);
      gears.stop(now + 0.1);
    },
  };
}
