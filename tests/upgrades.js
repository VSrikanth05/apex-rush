import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.setDefaultTimeout(10000);
  mkdirSync('test-results', { recursive: true });
  const open = async () => {
    await page.keyboard.press('g');
    await page.tap('#upgradeMode');
  };
  const select = (i) => page.locator('#models button').nth(i).tap();
  const buy = page.locator('#upgrade');
  const row = (part) => page.locator('[data-part="' + part + '"]');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('apex-garage-v1')));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await page.evaluate(() => {
    localStorage.setItem(
      'apex-garage-v1',
      JSON.stringify({ balance: 620, equipped: 'viper', owned: ['r16', 'viper'] }),
    );
    localStorage.setItem('apex-top-points', '[800,500,100]');
    localStorage.setItem('apex-paint', '2');
  });
  await page.reload();
  await open();
  await select(3);
  assert.ok(await buy.isDisabled());
  await select(1);
  await buy.tap();
  await buy.tap();
  await row('acceleration').tap();
  await buy.tap();
  await row('brakes').tap();
  await buy.tap();
  await row('nitro').tap();
  assert.equal((await saved()).balance, 320);
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [667, 375],
    [320, 580],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'test-results/upgrades-' + width + '.jpg', quality: 94 });
    const fits = await page
      .locator('.workshop,#parts button,#garage')
      .evaluateAll((els) =>
        els.map((el) => [el.id, el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
      );
    console.log(width, fits);
    assert.ok(fits.every(([, x, y]) => x <= 1 && y <= 1));
  }
  await buy.tap();
  await select(0);
  assert.match(await row('speed').textContent(), /Lv 0\/3/);
  await buy.tap();
  assert.equal((await saved()).equipped, 'viper');
  await page.reload();
  await open();
  assert.equal(await page.textContent('#garageTitle'), 'Viper');
  assert.equal(await page.textContent('#topSpeed'), '316');
  assert.match(await row('nitro').textContent(), /3.5/);
  await row('speed').tap();
  await buy.tap();
  assert.ok(await buy.isDisabled());
  assert.match(await buy.textContent(), /Max/);
  await row('acceleration').tap();
  assert.ok(await buy.isDisabled());
  const state = await saved();
  assert.equal(state.balance, 0);
  assert.deepEqual(state.levels.viper, { speed: 3, brakes: 1, nitro: 1, acceleration: 1 });
  assert.equal(state.levels.r16.nitro, 1);
  assert.equal(await page.evaluate(() => localStorage.getItem('apex-top-points')), '[800,500,100]');
  await page.tap('#bikeMode');
  assert.equal(await page.textContent('#topSpeed'), '324');
  await page.tap('#back');
  assert.deepEqual(errors, []);
  console.log('Upgrade purchase, preview, levels, locked models, balance and persistence passed.');
} finally {
  await browser.close();
}
