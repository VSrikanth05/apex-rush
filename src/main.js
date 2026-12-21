import { createEngine } from './engine.js';
import { Ride, LENGTH, COMBO_SECONDS, GATES } from './ride.js';
import { makeView } from './view.js';
import { raceSetup, raceHud, raceResults } from './race-ui.js';
import { mapPicker } from './maps.js';
import { garage } from './garage.js';

const $ = (id) => document.getElementById(id);
let view;
try {
  view = makeView();
} catch (error) {
  document.body.innerHTML =
    '<dialog open><h2>WebGL unavailable</h2><p>Open Apex Rush in a browser with WebGL 2 and hardware acceleration enabled.</p></dialog>';
  throw error;
}
const pad = (n) => String(n).padStart(2, '0');
const clock = (t) =>
  pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t) % 60) + '.' + pad(Math.floor(t * 100) % 100);
const tach = Array.from({ length: 24 }, () => $('tach').appendChild(document.createElement('i')));
const keys = new Set(),
  touches = new Map();
let currentRace = null,
  countdown = 0;
let ride,
  mode,
  started,
  prev,
  frames,
  slow,
  quality = 0,
  animation;
let context,
  mix,
  engine,
  wind,
  airflow,
  crashNoise,
  muted = false;
const scoreKey = 'apex-top-points';
let scores = [];
let memoryOnly = false;
function loadScores() {
  if (!memoryOnly) {
    try {
      const saved = JSON.parse(localStorage.getItem(scoreKey));
      scores = Array.isArray(saved) ? saved.filter((n) => Number.isSafeInteger(n) && n >= 0) : [];
    } catch {}
  }
}
function showScores(ended) {
  loadScores();
  const rank = scores.filter((n) => n >= ride.points).length;
  if (ended) {
    scores.push(ride.points);
    scores.sort((a, b) => b - a);
    scores.length = Math.min(scores.length, 3);
    try {
      localStorage.setItem(scoreKey, JSON.stringify(scores));
    } catch {
      memoryOnly = true;
    }
  }
  [...$('leaders').children].forEach((row, i) => {
    row.textContent = scores[i] === undefined ? '—' : scores[i] + ' pts';
    row.classList.toggle('current', ended && i === rank);
  });
}
const diamondPitches = [880, 987.77, 1108.73, 1318.51, 1479.98];
function pickup(value) {
  chime(diamondPitches[ride.multiplier - 1], 0.085, 0.018);
  $('gain').textContent = '+' + value;
  $('gain')
    .getAnimations()
    .forEach((a) => a.cancel());
  $('gain').animate(
    [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 1, offset: 0.55 },
      { opacity: 0, transform: 'translateY(18px)' },
    ],
    480,
  );
}
function chime(pitch, peak = 0.125, attack = 0.009) {
  if (!context || muted) return;
  const note = context.createOscillator(),
    amp = context.createGain(),
    t = context.currentTime;
  note.frequency.value = pitch;
  // Fade both ends to silence so starting and stopping the note can't click.
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(peak, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0005, t + 0.27);
  amp.gain.linearRampToValueAtTime(0, t + 0.3);
  note.connect(amp).connect(mix);
  note.start(t);
  note.stop(t + 0.3);
}
function initAudio() {
  if (muted || !window.AudioContext) return;
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  try {
    context = new AudioContext();
  } catch {
    return;
  }
  mix = context.createGain();
  mix.gain.value = 0;
  mix.connect(context.destination);
  const noise = context.createBuffer(1, context.sampleRate * 7, context.sampleRate);
  let data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  crashNoise = noise;
  airflow = context.createBufferSource();
  const low = context.createBiquadFilter();
  airflow.buffer = noise;
  airflow.loop = true;
  low.frequency.value = 1250;
  wind = context.createGain();
  airflow.connect(low).connect(wind).connect(mix);
  airflow.start();
}
function updateAudio(gas) {
  if (!context) return;
  const t = context.currentTime;
  mix.gain.setTargetAtTime(!muted && mode === 'run' ? 0.68 : 0, t, 0.044);
  if (engine?.id !== ride.spec.id) {
    engine?.stop();
    engine = createEngine(context, mix, airflow, ride.spec.id);
  }
  engine.update(ride, gas);
  wind.gain.setTargetAtTime((0.12 * ride.speed) / 78 + ride.boostEffect * 0.16, t, 0.085);
}
function finishSound() {
  if (!context || muted) return;
  const t = context.currentTime;
  const out = context.createGain();
  out.gain.value = 0.45;
  out.connect(context.destination);
  if (ride.crashed) {
    const hit = context.createBufferSource(),
      filter = context.createBiquadFilter();
    hit.buffer = crashNoise;
    filter.frequency.setValueAtTime(2300, t);
    filter.frequency.exponentialRampToValueAtTime(75, t + 0.33);
    hit.connect(filter).connect(out);
    hit.start(t, 0, 0.36);
    out.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  }
  const notes = ride.crashed
    ? [115]
    : ride.winBonus
      ? [523, 659, 784, 1047, 1319, 1568]
      : ride.race
        ? [523, 440]
        : [523, 659, 784, 1047];
  notes.forEach((pitch, i) => {
    const osc = context.createOscillator(),
      env = context.createGain(),
      start = t + i * 0.09;
    osc.frequency.setValueAtTime(pitch, start);
    if (ride.crashed) osc.frequency.exponentialRampToValueAtTime(33, start + 0.28);
    env.gain.setValueAtTime(ride.crashed ? 0.58 : 0.26, start);
    env.gain.exponentialRampToValueAtTime(0.001, start + 0.44);
    osc.connect(env).connect(out);
    osc.start(start);
    osc.stop(start + 0.46);
  });
}
const markers = GATES.map((g) => {
  const mark = document.createElement('i');
  mark.style.left = (g.d / LENGTH) * 100 + '%';
  mark.className = 'marker';
  $('track').appendChild(mark);
  return mark;
});
function challenges() {
  $('fuel').style.transform = 'scaleX(' + ride.nitro + ')';
  document.body.classList.toggle('boost', ride.boosting);
  $('combo').hidden = ride.multiplier === 1;
  $('expiry').style.transform = 'scaleX(' + ride.comboLeft / COMBO_SECONDS + ')';
  $('multi').textContent = '×' + ride.multiplier;
  const gate = ride.gates[ride.splits.length],
    last = ride.splits.at(-1);
  const nearby = gate && gate.d - ride.d <= 235;
  const recent = last && ride.time - last.time < 1.8;
  $('gate').hidden = !nearby && !recent;
  if (nearby) {
    $('gate').textContent = 'GATE  ·  ' + Math.ceil(gate.d - ride.d) + ' M  /  ' + gate.target + ' KM/H';
    $('gate').className = Math.round(ride.speed * 3.6) >= gate.target ? 'passed' : '';
  } else if (recent) {
    $('gate').textContent = last.speed + ' KM/H  ·  ' + (last.passed ? 'NITRO REFILLED' : 'GATE MISSED');
    $('gate').className = last.passed ? 'passed' : 'missed';
  }
  markers.forEach((m, i) => {
    const split = ride.splits[i];
    m.className = 'marker' + (split ? (split.passed ? ' passed' : ' missed') : '');
  });
}
function hud() {
  $('speed').textContent = Math.round(ride.speed * 3.6);
  $('gear').textContent = ride.gear;
  $('passes').textContent = ride.overtakes;
  $('time').textContent = clock(ride.time);
  $('km').textContent = (ride.d / 1000).toFixed(2);
  $('progress').style.width = (100 * ride.d) / LENGTH + '%';
  $('hit').style.opacity = ride.crashed ? 0.82 : 0;
  $('points').textContent = ride.points;
  challenges();
  raceHud(ride);
  $('notice').textContent = 'ON SHOULDER';
  $('notice').classList.toggle('visible', ride.shoulder > 0.75);
  tach.forEach((bar, i) => bar.classList.toggle('active', ride.rpm * 24 > i));
}
function reset() {
  $('menu').close();
  $('gain')
    .getAnimations()
    .forEach((a) => a.cancel());
  ride = new Ride(shop.current, shop.collection.route, currentRace);
  countdown = currentRace ? 3 : 0;
  $('countdown').hidden = !currentRace;
  $('countdown').textContent = currentRace ? '3' : '';
  const { name, level } = ride.route;
  $('routeName').textContent = name;
  $('routeTag').textContent = (
    name +
    '  /  ' +
    (currentRace ? currentRace.name + ' race' : level) +
    '  /  5 km'
  ).toUpperCase();
  document.title = 'Apex Rush • ' + name;
  $('scene').setAttribute('aria-label', name + ' motorcycle ride. Collect diamonds and avoid traffic.');
  ride.onEarn = (points) => shop.earn(points);
  mode = 'ready';
  started = false;
  frames = slow = 0;
  ride.onPass = (close) => {
    if (close) {
      $('multi').animate([{ transform: 'scale(1.32)' }, { transform: 'scale(1)' }], 230);
    }
  };
  $('hints').classList.remove('hide');
  hud();
  view.render(ride);
  updateAudio(false);
  if (currentRace) {
    begin();
    chime(440);
  }
}
function clear() {
  keys.clear();
  touches.clear();
  for (const el of document.querySelectorAll('.pressed')) el.classList.remove('pressed');
}
function menu(finished) {
  cancelAnimationFrame(animation);
  clear();
  mode = finished ? 'end' : 'paused';
  updateAudio(false);
  if (finished) finishSound();
  $('title').textContent = ride.crashed ? 'Game over' : finished ? 'Ride complete' : 'Ride paused';
  $('goal').textContent = ride.crashed
    ? 'You crashed at ' + (ride.d / 1000).toFixed(2) + ' km.'
    : finished
      ? 'You finished all 5 km without a crash.'
      : 'Close passes above 100 km/h multiply diamond points for 3 seconds. Beat a speed gate to refill nitro.';
  $('menu').classList.toggle('crashed', ride.crashed);
  $('total').textContent = clock(ride.time);
  $('peak').textContent = Math.round(ride.peak * 3.6) + ' km/h';
  $('score').textContent = ride.points;
  $('bonus').hidden = !ride.winBonus;
  $('bonus').textContent = '+' + ride.winBonus + ' WIN BONUS';
  $('menu').classList.toggle('victory', !!ride.winBonus);
  $('endPasses').textContent = ride.overtakes;
  $('collected').textContent = ride.collected;
  $('bestCombo').textContent = '×' + ride.bestCombo;
  $('cleared').textContent = ride.splits.filter((split) => split.passed).length + ' / ' + GATES.length;
  showScores(finished);
  unlockIndex = shop.update(scores[0] || 0);
  const best = shop.collection.bestTime(ride.route);
  const record = finished && !ride.crashed && shop.collection.recordTime(ride.route, ride.time);
  $('best').textContent = record ? 'New fastest finish!' : best ? 'Fastest finish  ' + clock(best) : '';
  $('restart').textContent = finished && !ride.crashed ? 'Ride again' : 'Restart ride';
  $('help').textContent = finished ? 'Press R to restart' : 'Space for nitro · G for garage · H for maps';
  $('restart').classList.toggle('primary', finished);
  $('resume').classList.add('primary');
  $('resume').hidden = finished;
  if (ride.race) raceResults(ride, finished, clock);
  $('menu').showModal();
}
function begin() {
  if (mode !== 'ready') return;
  initAudio();
  mode = 'run';
  if (countdown > 0) updateAudio(false);
  started = true;
  prev = performance.now();
  $('hints').classList.add('hide');
  animation = requestAnimationFrame(tick);
}
function toggle() {
  if (mode === 'paused') {
    $('menu').close();
    mode = 'ready';
    if (started) begin();
  } else if (mode !== 'end') menu(false);
}
function sound() {
  muted = !muted;
  if (!muted) initAudio();
  updateAudio(false);
  $('audio').classList.toggle('muted', muted);
  $('audio').title = (muted ? 'Enable' : 'Mute') + ' sound (M)';
  $('audio').setAttribute('aria-label', $('audio').title);
}
let previousMode,
  unlockIndex = -1;
const shop = garage(view, () => {
  mode = previousMode;
  ride.spec = shop.current;
  ride.speed = Math.min(ride.speed, ride.spec.boost);
  unlockIndex = shop.update(scores[0] || 0);
  hud();
  view.render(ride);
  if (mode === 'paused' || mode === 'end') $('menu').showModal();
});
loadScores();
shop.init(scores);
const racePicker = raceSetup(shop.collection, (selection) => {
  if (selection !== undefined) {
    currentRace = selection;
    reset();
    return;
  }
  mode = previousMode;
  if (mode === 'paused' || mode === 'end') $('menu').showModal();
});
function openRace() {
  if (mode === 'run') menu(false);
  if ($('menu').open) $('menu').close();
  previousMode = mode;
  mode = 'raceSetup';
  racePicker.open(ride, previousMode === 'paused' && started);
}
$('raceButton').onclick = openRace;
$('menuRace').onclick = openRace;
const picker = mapPicker(
  shop.collection,
  (changed) => {
    if (changed) {
      reset();
      return;
    }
    mode = previousMode;
    if (mode === 'paused' || mode === 'end') $('menu').showModal();
  },
  clock,
);
function openMaps() {
  if (mode === 'run') menu(false);
  if ($('menu').open) $('menu').close();
  previousMode = mode;
  mode = 'maps';
  picker.open(previousMode === 'paused' && started);
}
$('mapButton').onclick = openMaps;
$('menuMaps').onclick = openMaps;
function openGarage(index = -1) {
  if (mode === 'run') menu(false);
  if ($('menu').open) $('menu').close();
  previousMode = mode;
  mode = 'garage';
  shop.open(index);
}
$('garageButton').onclick = () => openGarage();
$('unlocked').onclick = () => openGarage(unlockIndex);
$('audio').onclick = sound;
$('pause').onclick = toggle;
$('resume').onclick = toggle;
$('restart').onclick = reset;
$('menu').oncancel = (e) => {
  e.preventDefault();
  if (mode !== 'end') toggle();
};
const bindings = {
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyW: 'throttle',
  ArrowUp: 'throttle',
  KeyS: 'brake',
  ArrowDown: 'brake',
  Space: 'boost',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'garage' || mode === 'maps' || mode === 'raceSetup') return;
  if (e.code === 'KeyF' && !e.repeat) return openRace();
  if (e.code === 'KeyH' && !e.repeat) return openMaps();
  if (e.code === 'KeyG' && !e.repeat) return openGarage();
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    if (!e.repeat) toggle();
    return;
  }
  if (e.code === 'KeyM' && !e.repeat) sound();
  if (mode === 'end' && e.code === 'KeyR' && !e.repeat) return reset();
  if (mode === 'end' || mode === 'paused') return;
  if (bindings[e.code]) {
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    begin();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
for (const btn of document.querySelectorAll('[data-key]')) {
  btn.onpointerdown = (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    btn.classList.add('pressed');
    touches.set(e.pointerId, btn.dataset.key);
    begin();
  };
  btn.onlostpointercapture =
    btn.onpointerup =
    btn.onpointercancel =
      (e) => {
        touches.delete(e.pointerId);
        btn.classList.remove('pressed');
      };
}
window.addEventListener('resize', () => {
  view.resize();
  if (mode === 'garage') return shop.resize();
  view.render(ride);
});
window.addEventListener('blur', () => {
  if (mode === 'run') menu(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'run') menu(false);
});
function tick(now) {
  if (mode !== 'run') return;
  const ms = Math.max(0, now - prev);
  prev = now;
  if (countdown > 0) {
    const last = Math.ceil(countdown);
    countdown = Math.max(0, countdown - ms / 1000);
    if (Math.ceil(countdown) !== last) {
      $('countdown').textContent = countdown > 0 ? Math.ceil(countdown) : 'GO!';
      chime(countdown > 0 ? 440 : 880);
    }
    animation = requestAnimationFrame(tick);
    return;
  }
  if (ride.time > 0.56) $('countdown').hidden = true;
  const down = new Set([...touches.values(), ...Array.from(keys, (key) => bindings[key])]);
  const input = {
    boost: down.has('boost'),
    axis: Number(down.has('right')) - Number(down.has('left')),
    throttle: down.has('throttle'),
    brake: down.has('brake'),
  };
  // Step the renderer down only after multiple slow frames.
  if (quality < 2 && frames++ > 4) {
    if (ms > 36) slow++;
    if (frames >= 31) {
      if (slow > 16) {
        view.reduce();
        quality++;
      }
      frames = slow = 0;
    }
  }
  const points = ride.points;
  for (let remaining = Math.min(0.115, ms / 1000); remaining > 0; remaining -= 1 / 120)
    ride.step(Math.min(remaining, 1 / 120), input);
  if (points !== ride.points) pickup(ride.points - points);
  view.render(ride);
  hud();
  updateAudio(input.throttle || input.boost);
  if (ride.done) menu(true);
  else animation = requestAnimationFrame(tick);
}
reset();
