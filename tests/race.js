import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.setDefaultTimeout(18000);
  mkdirSync('test-results', { recursive: true });
  const shot = async (name) => {
    await page.screenshot({ path: 'test-results/race-' + name + '.jpg', quality: 94 });
    console.log(name);
  };
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await shot('solo');
  await page.click('#raceButton');
  await page.tap('[data-course=city]');
  assert.ok(await page.isDisabled('#enterRace'));
  await page.tap('[data-course=coast]');
  await page.locator('#classes button').nth(1).tap();
  await shot('setup');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('phone');
  await page.setViewportSize({ width: 667, height: 375 });
  await shot('wide');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.tap('#enterRace');
  await shot('grid');
  await page.keyboard.press('p');
  await page.waitForTimeout(300);
  assert.equal(await page.textContent('#title'), 'Race paused');
  await page.tap('#resume');
  await page.keyboard.down('w');
  await page.waitForFunction(() => document.querySelector('#km').textContent !== '0.00');
  await shot('go');
  await page.waitForFunction(() => document.querySelector('#menu').open);
  await page.keyboard.up('w');
  assert.equal(await page.textContent('#title'), 'Game over');
  assert.match(await page.textContent('#raceLabel'), /Pro/);
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('apex-garage-v1')).balance),
    Number(await page.textContent('#score')),
  );
  await page.keyboard.press('r');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('mobile-grid');
  await page.keyboard.press('f');
  await page.tap('#goSolo');
  assert.equal(await page.textContent('#raceLabel'), 'Race mode');
  assert.ok(await page.isHidden('#countdown'));
  // Drive a test-only build with fixed timesteps, using the normal GUI, storage and results code.
  const source =
    readFileSync('src/main.js', 'utf8') +
    `
window.raceToFinish=()=>{
  cancelAnimationFrame(animation);
  countdown=0;
  $('countdown').hidden=true;
  for(let frame=0;frame<12000&&!ride.done;frame++){
    const gas=ride.time>.2;
    ride.step(1/120,{axis:Math.min(1,Math.max(-1,(1.925-ride.x)*2.3)),throttle:gas,boost:gas});
  }
  hud();view.render(ride);menu(true);
};
`;
  const script = await build({
    stdin: { contents: source, resolveDir: resolve('src') },
    bundle: true,
    minify: true,
    write: false,
    loader: { '.png': 'dataurl' },
  });
  const html = readFileSync('index.html', 'utf8').replace(
    /<script>[\s\S]*<\/script>/,
    () => '<script>' + script.outputFiles[0].text + '</script>',
  );
  await page.route('http://game.test/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://game.test/');
  await page.keyboard.press('f');
  await page.locator('#classes button').last().click();
  await page.click('#enterRace');
  await page.evaluate(() => window.raceToFinish());
  assert.equal(await page.textContent('#title'), 'Victory!');
  assert.equal(await page.textContent('#bonus'), '+500 WIN BONUS');
  const points = Number(await page.textContent('#score'));
  const balance = () => page.evaluate(() => JSON.parse(localStorage.getItem('apex-garage-v1')).balance);
  assert.equal(await balance(), points + 500);
  assert.equal(await page.textContent('#leaders li:first-child'), points + ' pts');
  await shot('victory');
  await page.reload();
  assert.equal(await balance(), points + 500);
  await page.click('#raceButton');
  await page.click('[data-course=city]');
  await page.click('#enterRace');
  assert.equal(await balance(), points + 500 - 650);
  assert.equal(await page.textContent('#routeName'), 'City Night');
  await shot('night');
  assert.deepEqual(errors, []);
  console.log('Race setup, countdown, pause, crash, retry and solo ride passed.');
} finally {
  await browser.close();
}
