import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('test-results', { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 550));
  });
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const shot = async (name) => {
    await page.waitForTimeout(460);
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 92, timeout: 20000 });
    console.log(name);
  };
  await shot('opening');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('phone');
  await page.setViewportSize({ width: 1280, height: 720 });
  await shot('wide');
  // Put the next ride between two scores, displacing the fourth.
  await page.evaluate(() => localStorage.setItem('apex-top-points', '[80,30,10]'));
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => document.querySelector('#menu').open);
  await page.keyboard.up('ArrowUp');
  assert.equal(await page.locator('#title').textContent(), 'Game over');
  assert.equal(await page.locator('#score').textContent(), '20');
  assert.equal(await page.locator('#collected').textContent(), '2');
  assert.ok(await page.locator('#resume').isHidden());
  assert.equal(await page.evaluate(() => localStorage.getItem('apex-best')), null);
  const ranks = ['80 pts', '30 pts', '20 pts'];
  assert.deepEqual(await page.locator('#leaders li').allTextContents(), ranks);
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#menu').isVisible());
  await shot('game-over');
  await page.locator('#unlocked').click();
  assert.equal(await page.textContent('#balance'), '20');
  await page.locator('#back').click();
  await page.keyboard.press('r');
  assert.ok(await page.locator('#menu').isHidden());
  assert.equal(await page.locator('#points').textContent(), '0');
  await page.reload();
  await page.setViewportSize({ width: 375, height: 667 });
  await page.locator('#pause').click();
  assert.deepEqual(await page.locator('#leaders li').allTextContents(), ranks);
  assert.ok(await page.locator('#resume').isVisible());
  await shot('pause');
  await page.locator('#unlocked').click();
  assert.equal(await page.textContent('#balance'), '20');
  await page.locator('#back').click();
  await page.locator('#restart').click();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
