import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  // Exercise the synthesis graph in the browser's actual audio renderer.
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve('src'),
      contents: `
 import {createEngine} from './engine.js';
 import {random} from './random.js';
 import {Ride} from './ride.js';
 import {fleet} from './catalog.js';
 window.renderBike=async i=>{
    const rate=44100;
    const ctx=new OfflineAudioContext(1,rate*6,rate);
    const output=ctx.createGain();output.gain.value=.68;output.connect(ctx.destination);
    const noise=ctx.createBufferSource();
    noise.buffer=ctx.createBuffer(1,rate*6,rate);
    const rng=random(481);
    const data=noise.buffer.getChannelData(0);
    for(let j=0;j<data.length;j++)data[j]=2*rng()-1;
    noise.start(0);
    const bike=fleet[i];
    const motor=createEngine(ctx,output,noise,bike.id);
    const ride=new Ride(bike);
    ride.cars=[];ride.populate=()=>{};ride.diamonds=[];
    for(let frame=0;frame<360;frame++){
      const throttle=frame<275;
      const input={axis:0,throttle,boost:frame>210&&throttle,brake:frame>=300};
      ride.step(1/120,input);ride.step(1/120,input);
      motor.update(ride,throttle,frame/60);
    }
    const buffer=await ctx.startRendering();
    const sound=buffer.getChannelData(0);
    let sum=0,peak=0,delta=0;
    const preview=[];
    for(let j=0;j<sound.length;j++){
      peak=Math.max(peak,Math.abs(sound[j]));
      if(j)delta=Math.max(delta,Math.abs(sound[j]-sound[j-1]));
      sum+=sound[j]*sound[j];
      if(j%2===0)preview.push(Math.round((sound[j]+sound[j+1])*16384));
    }
    return {name:bike.id,peak,delta,rms:Math.sqrt(sum/sound.length),preview};
 };
 `,
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({ content: outputFiles[0].text });
  mkdirSync('test-results', { recursive: true });
  const levels = [];
  for (let i = 0; i < 4; i++) {
    const { preview, ...stats } = await page.evaluate((i) => window.renderBike(i), i);
    console.log(stats);
    levels.push(stats.rms);
    assert.ok(stats.peak < 0.95 && stats.rms > 0.015 && stats.delta < 0.18);
    const pcm = Buffer.from(Int16Array.from(preview).buffer);
    const wav = Buffer.alloc(44);
    wav.write('RIFF');
    wav.writeUInt32LE(pcm.length + 36, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(22050, 24);
    wav.writeUInt32LE(44100, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(pcm.length, 40);
    writeFileSync('test-results/' + stats.name + '.wav', Buffer.concat([wav, pcm]));
  }
  assert.equal(new Set(levels).size, 4);
  await page.addInitScript(() => {
    window.nodes = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.nodes.push(this.frequency.value >= 800 ? this.frequency.value : this.type);
      return start.apply(this, args);
    };
  });
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await page.evaluate(() =>
    localStorage.setItem(
      'apex-garage-v1',
      JSON.stringify({ balance: 0, owned: ['r16', 'viper'], equipped: 'r16' }),
    ),
  );
  await page.reload();
  await page.clock.install({ time: new Date('2026-03-20T16:00:00Z') });
  await page.clock.pauseAt(new Date('2026-03-20T16:01:00Z'));
  await page.keyboard.down('Space');
  for (let j = 0; j < 6; j++) await page.clock.fastForward(100);
  assert.ok(await page.locator('body.boost').count());
  assert.equal(Number(await page.textContent('#points')), 10);
  assert.deepEqual(await page.evaluate(() => window.nodes), ['custom', 'sine', 880]);
  await page.keyboard.press('m');
  assert.ok(await page.locator('#audio.muted').count());
  const before = Number(await page.textContent('#speed'));
  await page.keyboard.down('s');
  await page.clock.fastForward(100);
  assert.equal(await page.locator('body.boost').count(), 0);
  assert.ok(Number(await page.textContent('#speed')) < before);
  await page.keyboard.up('s');
  await page.keyboard.up('Space');
  await page.keyboard.down('Shift');
  await page.clock.fastForward(100);
  assert.ok(await page.locator('body.boost').count());
  await page.keyboard.up('Shift');
  for (let j = 0; j < 3; j++) await page.clock.fastForward(100);
  assert.equal(Number(await page.textContent('#points')), 20);
  assert.deepEqual(await page.evaluate(() => window.nodes), ['custom', 'sine', 880]);
  await page.keyboard.press('m');
  await page.keyboard.press('g');
  await page.locator('#models button').nth(1).click();
  await page.click('#equip');
  await page.keyboard.press('p');
  await page.clock.fastForward(100);
  assert.deepEqual(await page.evaluate(() => window.nodes), ['custom', 'sine', 880, 'custom', 'sine']);
  await page.keyboard.press('m');
  assert.ok(await page.locator('#audio.muted').count());
  assert.deepEqual(errors, []);
  console.log('Space, S, Shift, diamond chime and muted pickup passed');
} finally {
  await browser.close();
}
