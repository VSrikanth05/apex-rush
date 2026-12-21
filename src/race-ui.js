import { LENGTH } from './ride.js';
import { classes } from './race.js';
import { routes } from './routes.js';
import { panorama } from './sky.js';

const $ = (id) => document.getElementById(id);
export function raceSetup(collection, back) {
  const dialog = $('raceSetup');
  let route,
    level = classes[0],
    inProgress;
  const tracks = routes.map((item) => {
    const card = document.createElement('button');
    card.dataset.course = item.id;
    card.innerHTML = '<strong>' + item.name + '</strong><span></span>';
    card.onclick = () => {
      route = item;
      display();
    };
    $('courses').append(card);
    return card;
  });
  const levels = classes.map((item, i) => {
    const card = document.createElement('button');
    card.innerHTML =
      '<i aria-hidden="true">' +
      '❯'.repeat(i + 1) +
      '</i>' +
      item.name +
      '<span>+' +
      item.reward +
      ' pts</span>';
    card.onclick = () => {
      level = item;
      display();
    };
    $('classes').append(card);
    return card;
  });
  function display() {
    $('raceBalance').textContent = collection.balance.toLocaleString('en-US');
    tracks.forEach((card, i) => {
      const item = routes[i];
      card.setAttribute('aria-pressed', route === item);
      card.querySelector('span').textContent = collection.maps.includes(item.id)
        ? item.level
        : item.price + ' pts';
    });
    levels.forEach((card, i) => card.setAttribute('aria-pressed', level === classes[i]));
    const buy = !collection.maps.includes(route.id);
    const short = buy ? route.price - collection.balance : 0;
    $('raceInfo').textContent =
      'Beat three non-contact superbikes on ' + route.name + '. A traffic crash ends the race.';
    $('raceHint').textContent =
      short > 0
        ? 'Collect ' + short + ' more points to unlock this map.'
        : inProgress
          ? 'Starting a new run ends this one. You keep collected points.'
          : 'Finish first to bank ' + level.reward + ' extra diamond points.';
    $('enterRace').disabled = short > 0;
    $('enterRace').textContent = buy
      ? (short > 0 ? 'Locked' : 'Unlock & race') + ' · ' + route.price + ' pts'
      : 'Start race';
  }
  function close(next) {
    dialog.close();
    back(next);
  }
  $('enterRace').onclick = () => {
    if (collection.selectMap(route)) close(level);
  };
  $('goSolo').onclick = () => close(null);
  $('raceBack').onclick = () => close();
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  return {
    open(ride, running) {
      route = ride.route;
      inProgress = running;
      if (ride.race) level = ride.race;
      $('goSolo').hidden = !ride.race;
      tracks.forEach((card, i) => {
        if (!card.style.backgroundImage)
          card.style.backgroundImage =
            'linear-gradient(0deg,#071229 0%,#0a173328 95%),url("' + panorama(routes[i]) + '")';
      });
      display();
      dialog.showModal();
    },
  };
}

const dots = [];
export function raceHud(ride) {
  const race = ride.race;
  $('raceButton').classList.toggle('racing', !!race);
  $('raceGap').hidden = !race;
  dots.forEach((dot) => (dot.hidden = !race));
  if (!race) {
    $('raceLabel').textContent = 'Race mode';
    return;
  }
  let leader = ride.rivals[0];
  ride.rivals.forEach((r, i) => {
    if (!dots[i]) {
      const dot = document.createElement('i');
      dot.className = 'rivalDot';
      dot.style.background = r.color;
      $('track').append(dot);
      dots.push(dot);
    }
    dots[i].style.left = (100 * r.d) / LENGTH + '%';
    if (r.d > leader.d || (r.finish !== null && r.finish < leader.finish)) leader = r;
  });
  $('raceLabel').textContent = ride.position + ' / 4  ·  ' + race.name;
  const delta = Math.round(Math.abs(leader.d - ride.d));
  $('raceGap').textContent =
    leader.finish !== null
      ? 'Leader finished'
      : ride.position === 1
        ? 'Lead  ' + delta + ' m'
        : leader.name + '  +' + delta + ' m';
}

export function raceResults(ride, finished, clock) {
  const pos = ride.position;
  $('title').textContent = ride.crashed
    ? 'Game over'
    : !finished
      ? 'Race paused'
      : ride.winBonus
        ? 'Victory!'
        : ['', '1st', '2nd', '3rd', '4th'][pos] + ' place';
  const winner = ride.rivals.filter((r) => r.finish !== null).sort((a, b) => a.finish - b.finish)[0];
  $('goal').textContent = ride.crashed
    ? 'Crash at ' + (ride.d / 1000).toFixed(2) + ' km. No win bonus.'
    : !finished
      ? 'Position ' + pos + ' of 4. Finish first for ' + ride.race.reward + ' extra diamond points.'
      : ride.winBonus
        ? '1st of 4  ·  ' + (ride.points + ride.winBonus).toLocaleString('en-US') + ' diamond points banked!'
        : winner.name +
          ' won by ' +
          (ride.finish - winner.finish).toFixed(2) +
          ' s. Finish first to earn the bonus.';
  if (ride.finish !== null) $('total').textContent = clock(ride.finish);
  $('restart').textContent = finished ? 'Race again' : 'Restart race';
  $('help').textContent = 'F for race settings or a solo ride';
}
