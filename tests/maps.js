import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { routes } from '../src/routes.js';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.log(m.text());
    }
  });
  mkdirSync('test-results', { recursive: true });
  const shot = async (name) => {
    await page.waitForTimeout(290);
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 93 });
    console.log(name);
  };
  const open = () => page.click('#mapButton');
  const select = (id) => page.click('[data-map="' + id + '"]');
  const choose = page.locator('#chooseMap');
  const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem('apex-garage-v1')));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await open();
  await select('city');
  assert.ok(await choose.isDisabled());
  await page.keyboard.press('Escape');
  await page.evaluate(() =>
    localStorage.setItem(
      'apex-garage-v1',
      JSON.stringify({
        balance: 1950,
        owned: ['r16', 'viper'],
        equipped: 'r16',
        levels: { viper: { brakes: 2 } },
      }),
    ),
  );
  await page.evaluate(() => localStorage.setItem('apex-best', '75.5'));
  await page.reload();
  let balance = 1950;
  for (const route of routes.slice(1)) {
    await open();
    await select(route.id);
    assert.equal(await page.textContent('[data-map=coast] .mapTime'), 'Best 01:15.50');
    if (route.id === 'city') await shot('highways');
    await choose.click();
    balance -= route.price;
    const saved = await wallet();
    assert.equal(saved.balance, balance);
    assert.equal(saved.route, route.id);
    assert.equal(saved.levels.viper.brakes, 2);
    assert.equal(await page.textContent('#routeName'), route.name);
    await shot('map-' + route.id);
  }
  await page.reload();
  assert.equal(await page.textContent('#routeName'), 'Mountains');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('map-mobile');
  await page.keyboard.press('h');
  await shot('highways-mobile');
  await page.setViewportSize({ width: 667, height: 375 });
  await shot('highways-landscape');
  await select('city');
  await choose.click();
  assert.equal((await wallet()).balance, 0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.down('w');
  await page.waitForFunction(() => document.getElementById('km').textContent !== '0.00');
  await page.keyboard.up('w');
  await page.keyboard.press('h');
  await select('desert');
  assert.match(await page.textContent('#mapHint'), /restart/);
  await page.click('#mapBack');
  assert.ok(await page.locator('#menu').isVisible());
  assert.equal((await wallet()).route, 'city');
  await page.click('#resume');
  await page.keyboard.down('w');
  await page.waitForFunction(() => document.getElementById('menu').open);
  await page.keyboard.up('w');
  assert.equal(await page.textContent('#title'), 'Game over');
  assert.match(await page.textContent('#routeTag'), /CITY NIGHT/);
  await page.click('#menuMaps');
  await select('coast');
  await choose.click();
  assert.equal(await page.textContent('#km'), '0.00');
  assert.equal(await page.textContent('#routeName'), 'Sunset Coast');
  assert.deepEqual(errors, []);
  console.log('Map unlocks, persistence, crash and return passed');
} finally {
  await browser.close();
}
