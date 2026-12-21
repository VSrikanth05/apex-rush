import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  mkdirSync('test-results', { recursive: true });
  const shot = async (name) => {
    await page.waitForTimeout(180);
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 93 });
    console.log(name);
  };
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await page.keyboard.press('g');
  await shot('garage');
  const paints = page.locator('#swatches button');
  await paints.last().click();
  assert.ok(await page.locator('#equip').isDisabled());
  await page.keyboard.press('ArrowLeft');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('garage-phone');
  await paints.nth(1).click();
  await page.locator('#equip').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('apex-paint')), '1');
  await page.evaluate(() => localStorage.setItem('apex-top-points', '[320]'));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await page.locator('#garageButton').click();
  assert.equal(await page.locator('#paintName').textContent(), 'Arctic Blue');
  assert.equal(await page.locator('#swatches .locked').count(), 1);
  await paints.nth(3).click();
  await page.locator('#equip').click();
  await shot('violet');
  // Advance the ride in fixed increments so the boost frame is independent of GPU speed.
  await page.clock.install({ time: new Date('2026-03-20T16:00:00Z') });
  await page.clock.pauseAt(new Date('2026-03-20T16:01:00Z'));
  await page.keyboard.down('Shift');
  for (let i = 0; i < 8; i++) await page.clock.fastForward(100);
  assert.ok(await page.locator('body.boost').count());
  assert.ok(await page.locator('#warning').isVisible());
  assert.ok(await page.locator('#menu').isHidden());
  await shot('nitro');
  await page.keyboard.up('Shift');
  await page.keyboard.press('g');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#menu').isVisible());
  assert.equal(await page.locator('#title').textContent(), 'Ride paused');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
