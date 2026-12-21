import { routes } from './routes.js';
import { panorama } from './sky.js';

const $ = (id) => document.getElementById(id);
export function mapPicker(collection, back, clock) {
  const dialog = $('maps'),
    button = $('chooseMap');
  let selected, inProgress;
  const cards = routes.map((route) => {
    const card = document.createElement('button');
    card.dataset.map = route.id;
    card.innerHTML =
      '<span class="difficulty">' +
      route.level +
      '</span><strong>' +
      route.name +
      '</strong><span class="mapCost"></span><span class="mapTime"></span>';
    card.onclick = () => {
      selected = route;
      display();
    };
    $('mapList').append(card);
    return card;
  });
  function display() {
    const { balance, maps, route } = collection;
    $('mapBalance').textContent = balance.toLocaleString('en-US');
    cards.forEach((card, i) => {
      const item = routes[i];
      card.setAttribute('aria-pressed', item === selected);
      const record = collection.bestTime(item);
      card.querySelector('.mapTime').textContent = record ? 'Best ' + clock(record) : '';
      card.querySelector('.mapCost').textContent =
        item === route
          ? 'Current'
          : maps.includes(item.id)
            ? 'Unlocked'
            : item.price.toLocaleString('en-US') + ' pts';
    });
    const owned = maps.includes(selected.id),
      current = selected === route;
    const short = owned ? 0 : selected.price - balance;
    $('mapDescription').textContent = selected.description;
    $('mapHint').textContent =
      short > 0
        ? 'Collect ' + short.toLocaleString('en-US') + ' more diamond points.'
        : inProgress && !current
          ? 'Switching restarts the ride. You keep your diamond points.'
          : !collection.saved
            ? 'Storage unavailable. Unlocks last until reload.'
            : 'Speed gates  ·  ' + selected.targets.join('  /  ') + ' km/h';
    button.textContent = current
      ? 'Selected'
      : owned
        ? inProgress
          ? 'Switch & restart'
          : 'Select highway'
        : (short > 0 ? 'Locked' : inProgress ? 'Unlock & restart' : 'Unlock & select') +
          ' · ' +
          selected.price.toLocaleString('en-US') +
          ' pts';
    button.disabled = current || short > 0;
  }
  function close(changed = false) {
    dialog.close();
    back(changed);
  }
  button.onclick = () => {
    if (selected !== collection.route && collection.selectMap(selected)) close(true);
  };
  $('mapBack').onclick = () => close();
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  return {
    open(riding) {
      inProgress = riding;
      selected = collection.route;
      cards.forEach((card, i) => {
        if (!card.style.backgroundImage)
          card.style.backgroundImage =
            'linear-gradient(0deg, #050e22f5, #09112e05 72%),url("' + panorama(routes[i]) + '")';
      });
      display();
      dialog.showModal();
      cards[routes.indexOf(selected)].focus();
    },
  };
}
