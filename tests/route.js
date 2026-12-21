// Build a test-only version with a step function to inspect distant scenery and the finish.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const source =
  readFileSync('src/main.js', 'utf8') +
  `
window.advance=(distance,lane=1.925,delay=1.2)=>{
  for(let i=0;ride.d<distance&&!ride.done&&i<30000;i++)ride.step(1/120,{axis:Math.min(1,Math.max(-1,(lane-ride.x)*2.3)),throttle:ride.time>delay});
  view.render(ride);hud();
  if(ride.done)menu(true);
  return {distance:ride.d,passes:ride.overtakes};
};
window.lower=view.reduce;
window.credit=()=>shop.earn(1950);
`;
const script = (
  await build({
    stdin: { contents: source, resolveDir: process.cwd() + '/src' },
    bundle: true,
    write: false,
    minify: true,
    loader: { '.png': 'dataurl' },
  })
).outputFiles[0].text;
const html = readFileSync('index.html', 'utf8').replace(
  /<script>[\s\S]*<\/script>/,
  () => '<script>' + script + '</script>',
);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  mkdirSync('test-results', { recursive: true });
  await page.setContent(html);
  await page.waitForTimeout(400);
  for (let d of [0, 780, 835, 1114, 1450, 2335, 3902, 4960, 5000]) {
    const result = await page.evaluate((d) => window.advance(d), d);
    console.log(result);
    assert.ok(result.distance >= d);
    if (d === 4960) {
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#notice')).opacity === '0');
    }
    await page.screenshot({ path: 'test-results/route-' + d + '.jpg', quality: 90 });
  }
  assert.equal(await page.locator('#title').textContent(), 'Ride complete');
  assert.equal(await page.locator('#cleared').textContent(), '3 / 3');
  assert.equal(await page.locator('#bestCombo').textContent(), '×5');
  const score = await page.locator('#score').textContent();
  assert.ok(Number(score) > 0);
  assert.equal(await page.locator('#leaders li').first().textContent(), score + ' pts');
  await page.locator('#unlocked').tap();
  assert.ok(await page.locator('#equip').isEnabled());
  await page.locator('#equip').tap();
  assert.equal(await page.locator('#title').textContent(), 'Ride complete');
  await page.locator('#restart').tap();
  assert.equal(await page.locator('#km').textContent(), '0.00');
  await page.evaluate(() => {
    window.lower();
    window.lower();
  });
  await page.locator('[data-key=boost]').tap();
  await page.waitForTimeout(450);
  await page.locator('#pause').tap();
  assert.ok(await page.locator('#menu').isVisible());
  assert.deepEqual(await page.locator('#leaders li').allTextContents(), [score + ' pts', '—', '—']);
  assert.notEqual(await page.locator('#time').textContent(), '00:00.00');
  await page.locator('#resume').tap();
  await page.keyboard.press('p');
  await page.locator('#restart').tap();
  await page.locator('#audio').tap();
  assert.ok(await page.locator('#audio.muted').count());
  await page.evaluate(() => window.credit());
  for (const [id, delay, checkpoints] of [
    ['desert', 0.9, [1470, 5000]],
    ['city', 2.1, [950, 2450, 5000]],
    ['mountains', 0.5, [1070, 2320, 4950, 5000]],
  ]) {
    await page.locator('#mapButton').tap();
    await page.locator('[data-map="' + id + '"]').tap();
    await page.locator('#chooseMap').tap();
    for (const d of checkpoints) {
      const result = await page.evaluate(([d, delay]) => window.advance(d, -1.925, delay), [d, delay]);
      console.log(id, result);
      assert.ok(result.distance >= d);
      if (d < 5000) await page.screenshot({ path: 'test-results/' + id + '-' + d + '.jpg', quality: 92 });
    }
    assert.equal(await page.textContent('#title'), 'Ride complete');
    assert.equal(await page.textContent('#cleared'), '3 / 3');
    await page.locator('#restart').tap();
  }
  assert.deepEqual(errors, []);
  console.log('Route, restart, touch, pause, resume, reduced graphics, mute passed');
} finally {
  await browser.close();
}
