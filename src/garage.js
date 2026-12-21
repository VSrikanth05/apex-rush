import { paints } from './bike.js';

import { fleet, Collection, upgrades, upgradeCosts, tunedSpec, launchTime } from './catalog.js';

const metrics = {
  speed: {
    label: 'Speed',
    detail: 'Top speed',
    value: (s) => Math.round(s.top * 3.6),
    unit: 'km/h',
    icon: 'M3 18a10 10 0 1 1 18 0H3Zm9-5 5-5M5 12h1m12 0h1M8 7l1 1m3-3v1',
  },
  acceleration: {
    label: 'Acceleration',
    detail: '0–100 km/h',
    value: (s) => launchTime(s).toFixed(2),
    unit: 's',
    icon: 'M4 6l6 6-6 6m8-12 6 6-6 6',
  },
  brakes: {
    label: 'Brakes',
    detail: '100–0 km/h',
    value: (s) => ((100 / 3.6) ** 2 / (2 * s.braking)).toFixed(1),
    unit: 'm',
    icon: 'M20 12a8 8 0 1 1-8-8m2 0q6 0 6 6h-4l-2-2ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 12h.1M12 18h.1',
  },
  nitro: {
    label: 'Nitro',
    detail: 'Full tank',
    value: (s) => s.nitroSeconds.toFixed(1),
    unit: 's',
    icon: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  },
};
const $ = (id) => document.getElementById(id);
export function garage(view, back) {
  let selected = 0,
    equipped = 0,
    high = 0,
    angle = 2.56;
  let collection, model;
  let upgrading = false,
    part = 'speed';
  const rows = upgrades.map((key) => {
    const metric = metrics[key];
    const row = document.createElement('button');
    row.dataset.part = key;
    row.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      metric.icon +
      '"/></svg>' +
      '<span class="partLabel">' +
      metric.label +
      '<small>' +
      metric.detail +
      '</small></span>' +
      '<span class="partValue"></span><span class="partLevel"><span></span><i aria-hidden="true">' +
      '<b></b>'.repeat(upgradeCosts.length) +
      '</i></span>';
    row.onclick = () => {
      part = key;
      showUpgrades();
    };
    $('parts').appendChild(row);
    return row;
  });
  function showUpgrades(purchased = false) {
    const levels = collection.levels[model.id];
    const owned = collection.owned.includes(model.id);
    const spec = collection.spec(model);
    rows.forEach((row) => {
      const key = row.dataset.part,
        level = levels[key],
        metric = metrics[key];
      const maxed = level === upgradeCosts.length;
      const next = maxed ? null : tunedSpec(model, { ...levels, [key]: level + 1 });
      row.setAttribute('aria-pressed', key === part);
      row.querySelector('.partLevel span').textContent = maxed
        ? 'Max'
        : 'Lv ' + level + '/' + upgradeCosts.length;
      row.querySelectorAll('b').forEach((tick, i) => tick.classList.toggle('filled', i < level));
      row.querySelector('.partValue').innerHTML =
        metric.value(spec) +
        (next ? ' → <strong>' + metric.value(next) + '</strong>' : '') +
        ' ' +
        metric.unit;
    });
    const cost = upgradeCosts[levels[part]],
      maxed = cost === undefined;
    const need = cost - collection.balance;
    const name = metrics[part].label;
    const button = $('upgrade');
    button.disabled = !owned || maxed || need > 0;
    button.textContent = !owned
      ? 'Bike locked'
      : maxed
        ? 'Max level'
        : 'Upgrade ' + name + ' · ' + cost + ' pts';
    const result = purchased ? name + ' upgraded! ' : '';
    $('upgradeHint').textContent =
      result +
      (!owned
        ? 'Unlock ' + model.name + ' in Bike & paint first.'
        : maxed
          ? name + ' is at full strength.'
          : need > 0
            ? 'Earn ' + need + ' more diamond points.'
            : part === 'speed'
              ? 'Adds 8 km/h to top speed and nitro speed.'
              : part === 'acceleration'
                ? 'Reach 100 km/h faster from a stop.'
                : part === 'brakes'
                  ? 'Stop in less distance from 100 km/h.'
                  : 'Add 0.5 seconds per full tank.');
  }
  $('bikeMode').onclick = () => {
    upgrading = false;
    display();
  };
  $('upgradeMode').onclick = () => {
    upgrading = true;
    display();
  };
  $('upgrade').onclick = () => {
    if (upgrading && collection.upgrade(model, part)) display(true);
  };
  const modelButtons = fleet.map((bike) => {
    const btn = document.createElement('button');
    btn.textContent = bike.name;
    btn.appendChild(document.createElement('span'));
    btn.onclick = () => {
      model = bike;
      if (paints[selected].points > high) selected = equipped;
      display();
    };
    $('models').appendChild(btn);
    return btn;
  });
  const paintKey = 'apex-paint';
  const dialog = $('garage'),
    area = $('turntable');
  const buttons = paints.map((paint, i) => {
    const btn = document.createElement('button');
    btn.title = paint.name;
    btn.style.setProperty('--paint', '#' + paint.color.toString(16).padStart(6, '0'));
    btn.onclick = () => {
      selected = i;
      display();
    };
    $('swatches').appendChild(btn);
    return btn;
  });
  function display(purchased = false) {
    $('bikePanel').hidden = upgrading;
    $('equip').hidden = upgrading;
    $('upgradePanel').hidden = !upgrading;
    $('upgrade').hidden = !upgrading;
    $('bikeMode').setAttribute('aria-pressed', !upgrading);
    $('upgradeMode').setAttribute('aria-pressed', upgrading);
    if (upgrading) showUpgrades(purchased);
    const paint = paints[selected];
    const locked = paint.points > high;
    $('paintName').textContent = paint.name;
    const { balance, owned, current } = collection;
    const buy = !owned.includes(model.id),
      short = model.price - balance;
    const active = model === current && selected === equipped;
    $('storageWarning').hidden = collection.saved;
    $('balance').textContent = balance.toLocaleString('en-US');
    $('garageTitle').textContent = model.name;
    $('category').textContent = model.type;
    const spec = collection.spec(model);
    $('topSpeed').textContent = Math.round(spec.top * 3.6);
    $('boostSpeed').textContent = Math.round(spec.boost * 3.6);
    $('launch').textContent = launchTime(spec).toFixed(2);
    modelButtons.forEach((btn, i) => {
      const bike = fleet[i];
      btn.setAttribute('aria-pressed', bike === model);
      btn.lastChild.textContent =
        bike === current ? 'Equipped' : owned.includes(bike.id) ? 'Owned' : bike.price + ' pts';
    });
    $('requirement').textContent = locked
      ? 'Score ' + paint.points + ' in one ride to unlock this paint.'
      : buy
        ? short > 0
          ? 'Collect ' + short + ' more diamond points to unlock.'
          : 'Unlock this bike permanently with diamond points.'
        : 'Best score  ·  ' + high + ' pts';
    $('equip').textContent = locked
      ? 'Paint locked'
      : buy
        ? (short > 0 ? 'Locked' : 'Unlock & equip') + ' · ' + model.price + ' pts'
        : active
          ? 'Equipped'
          : model === current
            ? 'Equip paint'
            : 'Equip bike';
    $('equip').disabled = locked || active || (buy && short > 0);
    buttons.forEach((btn, i) => {
      const isLocked = paints[i].points > high;
      btn.setAttribute('aria-label', paints[i].name + (isLocked ? ', locked' : ''));
      btn.classList.toggle('locked', isLocked);
      btn.setAttribute('aria-pressed', i === selected);
    });
    view.preview(selected, angle, model.id);
  }
  function close() {
    dialog.close();
    document.body.classList.remove('inGarage');
    back();
  }
  const views = [...$('views').children];
  const angles = [Math.PI, Math.PI / 2, 0];
  function orient(value) {
    angle = value;
    views.forEach((btn, i) => btn.setAttribute('aria-pressed', value === angles[i]));
    view.preview(selected, angle, model.id);
  }
  views.forEach((btn, i) => {
    btn.onclick = () => orient(angles[i]);
  });
  let previousX;
  area.onpointerdown = (e) => {
    if (e.target.closest('button')) return;
    previousX = e.clientX;
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = (e) => {
    if (area.hasPointerCapture(e.pointerId)) {
      orient(angle + (e.clientX - previousX) * 0.014);
      previousX = e.clientX;
    }
  };
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      orient(angle + (e.key === 'ArrowLeft' ? -0.17 : 0.17));
    }
  };
  $('equip').onclick = () => {
    if (paints[selected].points > high || !collection.equip(model)) return;
    equipped = selected;
    view.paint(equipped, collection.current.id);
    try {
      localStorage.setItem(paintKey, equipped);
    } catch {}
    close();
  };
  $('back').onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  return {
    get collection() {
      return collection;
    },
    get current() {
      return collection.spec();
    },
    earn(value) {
      collection.earn(value);
    },
    init(scores) {
      high = scores[0] || 0;
      let storage;
      try {
        storage = window.localStorage;
      } catch {}
      collection = new Collection(storage, scores);
      try {
        const id = Number(localStorage.getItem(paintKey));
        if (paints[id]?.points <= high) equipped = id;
      } catch {}
      view.paint(equipped, collection.current.id);
    },
    update(best) {
      const unlocked = paints.filter((p) => p.points > high && p.points <= best);
      high = best;
      $('unlocked').hidden = false;
      $('unlocked').textContent = !unlocked.length
        ? 'Garage  ·  ' + collection.balance + ' pts  →'
        : unlocked.length === 1
          ? 'Unlocked ' + unlocked[0].name + '  →'
          : unlocked.length + ' new paints  →';
      return paints.indexOf(unlocked.at(-1));
    },
    open(index) {
      upgrading = false;
      model = collection.current;
      selected = index >= 0 ? index : equipped;
      document.body.classList.add('inGarage');
      dialog.showModal();
      display();
    },
    resize() {
      view.preview(selected, angle, model.id);
    },
  };
}
