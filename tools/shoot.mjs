// Development aid: node tools/shoot.mjs <style> [place|x,y,z,lx,ly,lz ...] [--hour=21] [--size=1280x720] [--out=shots]
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve } from './serve.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), [ids, ...views] = args.filter(a => !a.startsWith('--')), [w, h] = (opt.size ?? '960x540').split('x').map(Number), out = opt.out ?? 'shots', port = 8200 + Math.floor(Math.random() * 700);
const server = await serve(port); await mkdir(out, { recursive: true }); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log('[' + m.type() + ']', m.text().slice(0, 600))); page.on('pageerror', e => console.log('[pageerror]', e.message));
const list = ids.split(','); await page.goto(`http://127.0.0.1:${port}/?hold#${list[0]}`); await page.waitForFunction(() => window.archi?.ready, null, { timeout: 120000 }).catch(() => console.log('not ready'));
for (const id of list) { const t0 = Date.now(); const info = await page.evaluate(async id => { if (archi.meta?.id !== id) await archi.enter(id); const w = archi.world; return w && { style: archi.meta.id, tris: Math.round(w.tris), calls: w.calls, solids: w.solids.length, floors: w.floors.length, people: archi.crowd.list.length, nodes: archi.crowd.net.P.length, places: archi.style.places.length }; }, id); console.log(JSON.stringify(info), Date.now() - t0 + ' ms');
  if (opt.hour) await page.evaluate(h => archi.setHour(+h), opt.hour); const todo = views.length ? views : ['0'];
  for (const v of todo[0] === 'all' ? Array.from({ length: info.places }, (_, i) => String(i)) : todo) { const url = await page.evaluate(v => { const n = v.split(',').map(Number), A = archi, p = n.length === 1 ? A.style.places[n[0]] : [0, n.slice(0, 3), n.slice(3), 0, true]; A.ctl.place(p[1], p[2], p[4]); A.world.update(0, A.cam.position, true); for (let i = 0; i < 14; i++) A.step(.1); A.render(); return A.renderer.domElement.toDataURL('image/jpeg', .86); }, v); await writeFile(`${out}/${id}-${v.replaceAll(',', '_')}.jpg`, Buffer.from(url.split(',')[1], 'base64')); } }
await browser.close(); server.close();
