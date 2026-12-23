// Opens the real page in a browser and uses it the way a visitor would.
// npm run test:e2e, or for some styles only: STYLE=gothic,baroque npm run test:e2e
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../tools/serve.mjs';
import './three.mjs';
const { STYLES, FUTURES } = await import('../js/styles/index.js');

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
  const list = [...STYLES, ...FUTURES].map(s => s.id).filter(id => !only || only.includes(id));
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
  test('the future shows four open doors and whose vision they are, and leads back', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open(), room = page.locator('#future'), shown = on => page.waitForFunction(on => getComputedStyle(document.querySelector('#future')).visibility === (on ? 'visible' : 'hidden'), on, { timeout: 8000 });
    assert.match(await page.locator('#cover').innerText(), /Done by Ivana Beshlikj Zdravkovska with Claude - 2026/); await page.locator('#ahead').click(); await shown(true); assert.equal(new URL(page.url()).hash, '#future'); assert.equal(await page.locator('.door').count(), 4); assert.match(await page.locator('.vision').innerText(), /my own vision[\s\S]*hypothetical/);
    const said = new Set(); for (const i of [0, 1, 2, 3]) { await page.locator('.door').nth(i).click(); assert.equal(await page.locator('.door[aria-pressed=true]').count(), 1); said.add(await page.locator('#whisper').innerText()); assert.equal(await page.locator('#through').count(), 1, 'every door opens'); } assert.equal(said.size, 4);
    await page.keyboard.press('Escape'); await shown(false); assert.equal(new URL(page.url()).hash, ''); await page.locator('.beyond').click(); await shown(true); await page.locator('#return').click(); await shown(false); await page.locator('.era[data-id=ancient]').click(); await page.waitForFunction(() => archi.live && !archi.busy, null, { timeout: 60000 }); assert.ok(await room.isHidden()); assert.deepEqual(errors, []); await close();
    const direct = await open('#future'); assert.ok(await direct.page.locator('#future').isVisible()); await direct.close();
  });
  test('the first door leads into Conformism, and out of it again', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#future'), there = id => page.waitForFunction(id => archi.live && !archi.busy && archi.meta.id === id, id, { timeout: 60000 }); await page.locator('.door').first().click(); assert.match(await page.locator('#doors').innerText(), /Conformism/); await page.locator('#through').click(); await there('conformism'); assert.equal(new URL(page.url()).hash, '#conformism'); assert.ok(await page.locator('#future').isHidden());
    const home = await page.evaluate(() => { const A = archi, p = A.style.places.at(-A.style.life.homes.length)[1]; return Math.hypot(A.cam.position.x - p[0], A.cam.position.z - p[2]); }); assert.ok(home < .6, 'you begin at home, not ' + home + ' m away'); assert.match(await page.locator('#info').innerText(), /already here today/i);
    await face(page, 'Ilse Marrow'); await page.keyboard.press('KeyE'); await pass(page, 2); assert.match(await page.locator('#meet').innerText(), /An invented person/); await page.keyboard.press('Escape'); await pass(page, 2); assert.equal(await page.evaluate(() => { try { return localStorage.getItem('archi.style'); } catch { return null; } }), null, 'the menu still opens on an age');
    await page.locator('#prev').click(); await there('contemporary'); await page.evaluate(() => { location.hash = '#conformism'; }); await there('conformism'); await page.locator('#next').click(); await there('ancient'); assert.deepEqual(errors, []); await close();
  });
  test('the second door leads into Bio-technology, with a grown home to walk out of', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#future'), there = id => page.waitForFunction(id => archi.live && !archi.busy && archi.meta.id === id, id, { timeout: 60000 }); await page.locator('.door').nth(1).click(); assert.match(await page.locator('#doors').innerText(), /Bio-technology/); await page.locator('#through').click(); await there('biotech'); assert.equal(new URL(page.url()).hash, '#biotech');
    const gap = await page.evaluate(() => { const A = archi, h = A.style.life.homes[0], s = Math.sin(h.ry), c = Math.cos(h.ry); A.ctl.place([h.x - s * 1.4, 1.75, h.z - c * 1.4], [h.x + s * 9, 1.75, h.z + c * 9]); return [h.x, h.z, s, c]; }); await page.keyboard.down('KeyW'); await pass(page, 2); await page.keyboard.up('KeyW'); const p = await pos(page); assert.ok((p[0] - gap[0]) * gap[2] + (p[2] - gap[1]) * gap[3] > 1.5, 'the round door lets you out');
    await face(page, 'Basil Adeyemi'); await page.keyboard.press('KeyE'); await pass(page, 2); assert.match(await page.locator('#meet').innerText(), /An invented person/); await page.keyboard.press('Escape'); await pass(page, 2); assert.deepEqual(errors, []); await close();
  });
  test('the third door leads into Planetarism, where a lift takes you up a level', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#future'), there = id => page.waitForFunction(id => archi.live && !archi.busy && archi.meta.id === id, id, { timeout: 60000 }); await page.locator('.door').nth(2).click(); assert.match(await page.locator('#doors').innerText(), /Planetarism/); await page.locator('#through').click(); await there('planetarism'); assert.equal(new URL(page.url()).hash, '#planetarism');
    const up = await page.evaluate(() => { const A = archi, L = A.world.lifts[0]; A.ctl.place([L.x, 1.75, L.z], [L.x * 2, 1.75, L.z * 2]); for (let i = 0; i < 45; i++) A.step(.1); return A.ctl.feet; }); assert.ok(Math.abs(up - 8) < .1, 'the lift stops at the garden street, not at ' + up); assert.match(await page.locator('body').innerText(), /Garden street/);
    await face(page, 'Idris Vale'); await page.keyboard.press('KeyE'); await pass(page, 2); assert.match(await page.locator('#meet').innerText(), /An invented person/); await page.keyboard.press('Escape'); await pass(page, 2); assert.deepEqual(errors, []); await close();
  });
  test('the fourth door leads into Reconstructivism, where a street lies under the ground', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#future'), there = id => page.waitForFunction(id => archi.live && !archi.busy && archi.meta.id === id, id, { timeout: 60000 }); await page.locator('.door').nth(3).click(); assert.match(await page.locator('#doors').innerText(), /Reconstructivism/); await page.locator('#through').click(); await there('reconstructivism'); assert.equal(new URL(page.url()).hash, '#reconstructivism');
    const deep = await page.evaluate(() => { const A = archi, p = A.style.places.find(p => p[0] === 'The Deep Street'); A.ctl.place(p[1], p[2]); for (let i = 0; i < 10; i++) A.step(.1); return A.ctl.feet; }); assert.ok(deep < -5, 'you stand below the ground, not at ' + deep);
    await face(page, 'Tova Brandvik'); await page.keyboard.press('KeyE'); await pass(page, 2); assert.match(await page.locator('#meet').innerText(), /An invented person/); await page.keyboard.press('Escape'); await pass(page, 2); assert.deepEqual(errors, []); await close();
  });
  // Stands in front of the first thing with this name and lets half a second pass.
  const face = (page, name) => page.evaluate(name => { const A = archi, it = A.meet.items.find(i => i.name === name), a = it.p ? it.p.a : Math.atan2(it.n.x, it.n.z); for (const d of [1.8, 1.4, 2.2]) for (const u of [0, .5, -.5, 1, -1]) { if (A.meet.near === it) return; const w = it.view ? 0 : a + (it.flat ? u * .5 : u), x = it.view ? it.eye.x : it.at.x + Math.sin(w) * d, z = it.view ? it.eye.z : it.at.z + Math.cos(w) * d; A.ctl.place([x, (it.view ? it.eye.y : A.ctl.ground(x, z, it.at.y - .5) + 1.7), z], it.at.toArray()); for (let i = 0; i < 8; i++) A.step(.1); } }, name);
  test('talk to somebody, look closely at a picture and at a famous room', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#renaissance'), box = page.locator('#meet'), act = page.locator('#act'); await face(page, 'Leonardo da Vinci'); assert.match(await act.innerText(), /Talk to Leonardo/); const before = await pos(page); await page.keyboard.press('KeyE'); await pass(page, 2); assert.ok(await box.isVisible()); assert.match(await box.innerText(), /1452 to 1519/);
    const hello = await box.locator('.say').innerText(); await box.locator('.ask button').nth(1).click(); assert.notEqual(await box.locator('.say').innerText(), hello); await page.keyboard.press('Escape'); await pass(page, 2); assert.ok(await box.isHidden()); const back = await pos(page); assert.ok(Math.hypot(back[0] - before[0], back[1] - before[1], back[2] - before[2]) < .05, 'back where you stood');
    await face(page, 'Mona Lisa'); await page.evaluate(() => { archi.meet.offer(null); }); const at = await page.evaluate(() => { const v = archi.meet.items.find(i => i.name === 'Mona Lisa').at.clone().project(archi.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await page.mouse.click(...at); await pass(page, 2); assert.match(await box.innerText(), /why it matters[\s\S]*Louvre/i, 'a click on the picture opens it'); assert.match(await box.locator('.small a').first().getAttribute('href'), /commons\.wikimedia\.org\/wiki\/File:Mona/, 'the photograph is credited'); await page.waitForFunction(() => archi.world.group.children.filter(m => m.userData.own).every(m => m.material.map.image.width > 300), null, { timeout: 20000 }); await box.locator('[data-close]').click(); await pass(page, 2); assert.ok(await box.isHidden());
    await face(page, 'The wedding chest'); assert.match(await act.innerText(), /wedding chest/); await page.keyboard.press('KeyE'); await pass(page, 2); assert.match(await box.innerText(), /cassone[\s\S]*look closely/i, 'furniture has its story'); await page.keyboard.press('Escape'); await pass(page, 2);
    await face(page, 'A dome drawn with a compass'); assert.match(await act.innerText(), /dome/); await act.click(); await pass(page, 2); assert.match(await box.innerText(), /where to find it/i); await page.locator('#m-back').click(); await pass(page, 2); await page.keyboard.down('KeyW'); await pass(page, 1); await page.keyboard.up('KeyW'); assert.ok(await box.isHidden()); assert.deepEqual(errors, []); await close();
  });
  test('talking works on a phone', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#midcentury', { size: [390, 780], hasTouch: true, isMobile: true }); await face(page, 'Ray Eames'); await page.locator('#act').tap(); await pass(page, 2); await page.waitForFunction(() => document.getElementById('meet').getAnimations().every(a => a.playState === 'finished')); const b = await page.locator('#meet').boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= 391 && b.y > 200 && b.y + b.height <= 781, 'the panel leaves room for the face'); await page.locator('#meet .ask button').first().tap(); assert.match(await page.locator('#meet .say').innerText(), /Charles/); await page.locator('#meet [data-close]').tap(); await pass(page, 2); assert.ok(await page.locator('#meet').isHidden()); assert.deepEqual(errors, []); await close();
  });
  test('works on a phone', { timeout: 200000 }, async () => {
    const { page, errors, close } = await open('#modernism', { size: [390, 780], hasTouch: true, isMobile: true }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out sideways');
    for (const id of ['b-styles', 'b-info', 'b-fly', 'b-map', 'stick', 'hour']) { const b = await page.locator('#' + id).boundingBox(); assert.ok(b && b.x >= 0 && b.x + b.width <= 391 && b.y + b.height <= 781, id + ' is on the screen'); }
    await page.locator('#b-info').tap(); assert.ok(await page.locator('#info').isVisible()); await page.locator('#info [data-close]').tap(); await page.locator('#b-map').tap(); assert.equal(await page.locator('#places button').count(), await page.evaluate(() => archi.style.places.length)); await page.locator('#places button').nth(3).tap(); await page.waitForTimeout(500); assert.ok(await page.locator('#map').isHidden()); await page.locator('#b-styles').tap(); await page.locator('.era').first().waitFor({ state: 'visible', timeout: 5000 }); assert.deepEqual(errors, []); await close();
  });
  test('time of day changes the light', { timeout: 200000 }, async () => {
    const { page, close } = await open('#postmodern'); await page.evaluate(() => { const p = archi.style.places[0]; archi.ctl.place(p[1], p[2]); }); const lum = h => page.evaluate(h => { archi.setHour(h); for (let i = 0; i < 40; i++) archi.step(.1); archi.render(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 16; g.drawImage(archi.renderer.domElement, 0, 0, 16, 16); return g.getImageData(0, 0, 16, 16).data.reduce((a, v, i) => i % 4 < 3 ? a + v : a, 0) / 768; }, h); const day = await lum(13), night = await lum(23); assert.ok(day > night * 1.8, `${day} by day, ${night} by night`); await close();
  });
});
