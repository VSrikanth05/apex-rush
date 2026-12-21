import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fleet } from '../src/catalog.js';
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
  const shot = async (name) => {
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 94 });
    console.log(name);
  };
  const open = () => page.keyboard.press('g');
  const select = (i) => page.locator('#models button').nth(i).click();
  const action = page.locator('#equip');
  const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem('apex-garage-v1')));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await open();
  await select(3);
  assert.ok(await action.isDisabled());
  await shot('fleet-locked');
  await page.evaluate(() => {
    localStorage.removeItem('apex-garage-v1');
    localStorage.setItem('apex-top-points', '[1000,700,400]');
  });
  await page.reload();
  await open();
  let balance = 2100;
  for (let i = 1; i < 4; i++) {
    const bike = fleet[i];
    await select(i);
    await page.locator('#swatches button').nth([0, 2, 0, 3][i]).click();
    assert.equal(await page.textContent('#garageTitle'), bike.name);
    assert.equal(await page.textContent('#topSpeed'), String(Math.round(bike.top * 3.6)));
    await shot(bike.id);
    await action.tap();
    balance -= bike.price;
    const state = await wallet();
    assert.equal(state.balance, balance);
    assert.equal(state.equipped, bike.id);
    await shot(bike.id + '-road');
    await open();
  }
  await page.reload();
  await open();
  assert.equal(await page.textContent('#garageTitle'), 'Phantom');
  assert.equal(await page.textContent('#balance'), '0');
  assert.equal((await wallet()).owned.length, 4);
  assert.equal(await page.evaluate(() => localStorage.getItem('apex-top-points')), '[1000,700,400]');
  for (const [width, height] of [
    [390, 844],
    [667, 375],
    [320, 580],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: 'Side', exact: true }).tap();
    await shot('fleet-' + width);
    assert.ok(
      await page
        .locator('#models button')
        .evaluateAll((buttons) => buttons.every((b) => b.scrollWidth <= b.clientWidth + 1)),
    );
    assert.equal(
      await page
        .locator('.workshop')
        .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
      true,
    );
  }
  await select(1);
  await action.tap();
  assert.equal((await wallet()).balance, 0);
  assert.equal((await wallet()).equipped, 'viper');
  assert.deepEqual(errors, []);
  console.log('All bikes purchased, saved and re-equipped.');
} finally {
  await browser.close();
}
