import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.setDefaultTimeout(7500);
  await page.goto(pathToFileURL(resolve('index.html')).href);
  // Exercise the ultraviolet R-16 on a test profile with the paint already unlocked.
  await page.evaluate(() => localStorage.setItem('apex-top-points', '[320]'));
  await page.reload();
  await page.keyboard.press('g');
  mkdirSync('test-results', { recursive: true });
  const snap = async (name) => {
    await page.waitForTimeout(name === 'hero' ? 1150 : 350);
    await page.screenshot({ path: 'test-results/r16-' + name + '.jpg', quality: 95 });
    console.log(name);
  };
  await page.locator('#swatches button').nth(3).click();
  assert.equal(await page.locator('#garageTitle').textContent(), 'R-16');
  assert.ok(await page.locator('#equip').isEnabled());
  await snap('hero');
  for (const view of ['Front', 'Side', 'Rear']) {
    const button = page.getByRole('button', { name: view, exact: true });
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    await snap(view.toLowerCase());
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Front', exact: true }).click();
  await snap('mobile');
  await page.locator('#equip').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('apex-paint')), '3');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
