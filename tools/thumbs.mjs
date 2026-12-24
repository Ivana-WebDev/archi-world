// Takes the small pictures on the style menu: node tools/thumbs.mjs [style ...]
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve } from './serve.mjs';
import '../tests/three.mjs';
const { STYLES, FUTURES } = await import('../js/styles/index.js');

// Which place makes the best picture. The first one is used where nothing is named, and a list of six numbers is a free camera.
const PICK = { reconstructivism: [16, 5, 34, -6, 8, -30], classical: [3, 7, 66, 0, 8, -20], romanesque: [4, 6, 60, 0, 11, 0], artnouveau: 1, contemporary: 1, biotech: [-12, 12, 34, 10, 2, -40] };
const ids = process.argv.slice(2), list = ids.length ? ids : [...STYLES, ...FUTURES].map(s => s.id), port = 7300 + Math.floor(Math.random() * 600), server = await serve(port), out = new URL('../thumbs/', import.meta.url); await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const lane = async lane => { const page = await browser.newPage({ viewport: { width: 432, height: 270 }, deviceScaleFactor: 1.5 }); await page.goto(`http://127.0.0.1:${port}/?hold#${lane[0]}`); await page.waitForFunction(() => window.archi?.ready, null, { timeout: 120000 });
  for (const id of lane) { const url = await page.evaluate(async ([id, pick]) => { const A = archi; if (A.meta.id !== id) await A.enter(id); await A.setQuality('mid'); const p = Array.isArray(pick) ? [0, pick.slice(0, 3), pick.slice(3), 0, true] : A.style.places[pick]; A.ctl.place(p[1], p[2], p[4]); A.world.update(0, A.cam.position, true); for (let i = 0; i < 14; i++) A.step(.1); A.render(); return A.renderer.domElement.toDataURL('image/webp', .78); }, [id, PICK[id] ?? 0]); await writeFile(new URL(id + '.webp', out), Buffer.from(url.split(',')[1], 'base64')); console.log(id); } await page.close(); };
await Promise.all([0, 1, 2, 3].map(n => list.filter((_, i) => i % 4 === n)).filter(l => l.length).map(lane)); await browser.close(); server.close();
