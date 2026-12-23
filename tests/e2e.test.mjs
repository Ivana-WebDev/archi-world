// Opens the real page in a browser and uses it the way a visitor would.
// npm run test:e2e, or for some styles only: STYLE=gothic,baroque npm run test:e2e
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';
import { STYLES } from '../js/styles/index.js';

const PORT = 7700 + Math.floor(Math.random() * 400), URL0 = `http://127.0.0.1:${PORT}/`, only = process.env.STYLE?.split(','); let server, browser;
before(async () => { server = await serve(PORT); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); });
after(async () => { await browser?.close(); server?.close(); });

// The page with its own clock stopped (?hold), so that a test decides when time passes.
async function open(hash = '', { size = [900, 560], ...more } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...more }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(URL0 + '?hold' + hash); await page.waitForFunction(() => window.archi?.ready, null, { timeout: 90000 }); return { page, errors, close: () => ctx.close() };
}
const pass = (page, s) => page.evaluate(s => { for (let i = 0; i < s * 30; i++) archi.step(1 / 30); }, s), pos = page => page.evaluate(() => archi.cam.position.toArray());

describe('every style opens, draws and leaves nothing behind', { concurrency: 3 }, () => {
  const list = STYLES.map(s => s.id).filter(id => !only || only.includes(id));
  for (let n = 0; n < 3; n++) { const lane = list.filter((_, i) => i % 3 === n); if (lane.length) test(lane.join(', '), { timeout: 240000 }, async () => {
    const { page, errors, close } = await open('#' + lane[0]);
    for (const id of lane) {
      const r = await page.evaluate(async id => { if (archi.meta.id !== id) await archi.enter(id); archi.step(.05); archi.render(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 48; c.height = 30; g.drawImage(archi.renderer.domElement, 0, 0, 48, 30); const d = g.getImageData(0, 0, 48, 30).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return { id: archi.meta.id, name: document.getElementById('s-name').textContent, colours: seen.size, people: archi.crowd.list.length, birds: archi.scene.children.length, geometries: archi.renderer.info.memory.geometries, veil: document.getElementById('veil').classList.contains('on') }; }, id);
      assert.equal(r.id, id); assert.ok(r.name && !r.veil, id); assert.ok(r.colours > 25, `${id} looks empty: ${r.colours} colours`); assert.ok(r.people > 20, `${id} has ${r.people} people`); assert.deepEqual(errors, [], id);
    }
    if (lane.length > 1) { const left = await page.evaluate(async id => { const n = () => archi.renderer.info.memory.geometries; await archi.enter(id); archi.render(); const a = n(), kids = archi.scene.children.length; await archi.enter('modernism'); await archi.enter(id); archi.render(); return [n() - a, archi.scene.children.length - kids]; }, lane[0]); assert.ok(Math.abs(left[0]) <= 4, `${left[0]} shapes stayed in memory`); assert.equal(left[1], 0); }
    await close();
  }); }
});

describe('using it', { concurrency: 3 }, () => {
  test('pick a style on the menu, walk, bump into a wall, fly, land', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open(); assert.equal(await page.locator('.era[data-id]').count(), 16); assert.ok(await page.locator('#hud').isHidden());
    await page.locator('.era[data-id=romanesque]').click(); await page.waitForFunction(() => archi.live && !archi.busy, null, { timeout: 60000 }); assert.equal(new URL(page.url()).hash, '#romanesque');
    const a = await pos(page); await page.keyboard.down('KeyW'); await pass(page, 2); await page.keyboard.up('KeyW'); const b = await pos(page); assert.ok(Math.hypot(b[0] - a[0], b[2] - a[2]) > 3, 'walks');
    const wall = await page.evaluate(() => { const s = archi.world.solids.find(s => !s.round && !s.poly && s.y0 < .5 && s.y1 > 4 && s.x1 - s.x0 > 6 && Math.hypot((s.x0 + s.x1) / 2, s.z1 + 4) < 130 && !archi.ctl.over((s.x0 + s.x1) / 2, s.z1 + 1.5, .5).length), x = (s.x0 + s.x1) / 2; archi.ctl.place([x, 2, s.z1 + 1.5], [x, 2, s.z0]); return s.z1; });
    await page.keyboard.down('KeyW'); await pass(page, 3); await page.keyboard.up('KeyW'); assert.ok((await pos(page))[2] > wall + .3, 'a wall stops you');
    await page.evaluate(() => { const p = archi.style.places[0]; archi.ctl.place(p[1], p[2]); }); await page.keyboard.press('KeyF'); await pass(page, 5); assert.ok((await pos(page))[1] > 12, 'takes off'); const h = (await pos(page))[1]; await page.keyboard.down('KeyE'); await pass(page, 2); await page.keyboard.up('KeyE'); await pass(page, 3); assert.ok((await pos(page))[1] > h + 10, 'climbs'); await page.keyboard.press('KeyF'); await pass(page, 14); assert.ok((await pos(page))[1] < 4, 'lands'); assert.equal(await page.evaluate(() => archi.ctl.fly), false);
    assert.deepEqual(errors, []); await close();
  });
  test('the info can be read, hidden and stays hidden', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#gothic'), info = page.locator('#info'); assert.ok(await info.isVisible()); const text = await info.innerText(); for (const w of [/materials/i, /born from/i, /artists and architects/i, /how to recognise/i, /great buildings/i, /Chartres/]) assert.match(text, w);
    await page.locator('#info [data-close]').click(); assert.ok(await info.isHidden()); await page.locator('#next').click(); await page.waitForFunction(() => archi.meta.id === 'renaissance' && !archi.busy, null, { timeout: 60000 }); assert.ok(await info.isHidden(), 'stays hidden in the next style');
    await page.keyboard.press('KeyI'); assert.ok(await info.isVisible()); assert.match(await info.innerText(), /Renaissance/); await page.keyboard.press('KeyI'); assert.ok(await info.isHidden()); await page.reload(); await page.waitForFunction(() => window.archi?.ready, null, { timeout: 90000 }); assert.ok(await info.isHidden(), 'stays hidden after a reload'); assert.deepEqual(errors, []); await close();
  });
  test('the future shows three closed doors and leads back', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open(), room = page.locator('#future'), shown = on => page.waitForFunction(on => getComputedStyle(document.querySelector('#future')).visibility === (on ? 'visible' : 'hidden'), on, { timeout: 8000 });
    assert.match(await page.locator('#cover').innerText(), /Done by Ivana Beshlikj Zdravkovska with Claude - 2026/); await page.locator('#ahead').click(); await shown(true); assert.equal(new URL(page.url()).hash, '#future'); assert.equal(await page.locator('.door').count(), 3);
    const said = new Set(); for (const i of [0, 1, 2]) { await page.locator('.door').nth(i).click(); assert.equal(await page.locator('.door[aria-pressed=true]').count(), 1); said.add(await page.locator('#whisper').innerText()); } assert.equal(said.size, 3);
    await page.keyboard.press('Escape'); await shown(false); assert.equal(new URL(page.url()).hash, ''); await page.locator('.beyond').click(); await shown(true); await page.locator('#return').click(); await shown(false); await page.locator('.era[data-id=ancient]').click(); await page.waitForFunction(() => archi.live && !archi.busy, null, { timeout: 60000 }); assert.ok(await room.isHidden()); assert.deepEqual(errors, []); await close();
    const direct = await open('#future'); assert.ok(await direct.page.locator('#future').isVisible()); await direct.close();
  });
  test('works on a phone', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#modernism', { size: [390, 780], hasTouch: true, isMobile: true }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out sideways');
    for (const id of ['b-styles', 'b-info', 'b-fly', 'b-map', 'stick', 'hour']) { const b = await page.locator('#' + id).boundingBox(); assert.ok(b && b.x >= 0 && b.x + b.width <= 391 && b.y + b.height <= 781, id + ' is on the screen'); }
    await page.locator('#b-info').tap(); assert.ok(await page.locator('#info').isVisible()); await page.locator('#info [data-close]').tap(); await page.locator('#b-map').tap(); assert.equal(await page.locator('#places button').count(), await page.evaluate(() => archi.style.places.length)); await page.locator('#places button').nth(3).tap(); await page.waitForTimeout(500); assert.ok(await page.locator('#map').isHidden()); await page.locator('#b-styles').tap(); await page.locator('.era').first().waitFor({ state: 'visible', timeout: 5000 }); assert.deepEqual(errors, []); await close();
  });
  test('time of day changes the light', { timeout: 200000 }, async () => {
    const { page, close } = await open('#postmodern'); const lum = h => page.evaluate(h => { archi.setHour(h); for (let i = 0; i < 40; i++) archi.step(.1); archi.render(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 16; g.drawImage(archi.renderer.domElement, 0, 0, 16, 16); return g.getImageData(0, 0, 16, 16).data.reduce((a, v, i) => i % 4 < 3 ? a + v : a, 0) / 768; }, h); const day = await lum(13), night = await lum(23); assert.ok(day > night * 1.8, `${day} by day, ${night} by night`); await close();
  });
});
