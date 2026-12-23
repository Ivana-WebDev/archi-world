// Checks every style without a browser: its text, its geometry and whether you can really walk to its places.
// npm test, or for one style: STYLE=gothic npm test
import './three.mjs';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const { STYLES, load } = await import('../js/styles/index.js'), { FACTS } = await import('../js/styles/facts.js'), { construct, landform, LIMITS } = await import('../js/world.js'), { MATERIALS } = await import('../js/light.js'), { Controls } = await import('../js/controls.js');

const ORDER = ['Ancient', 'Classical', 'Byzantine', 'Islamic', 'Romanesque', 'Gothic', 'Renaissance', 'Baroque', 'Rococo', 'Neoclassical', 'Art Nouveau', 'Early Modernism', 'Mid-century modern', 'Brutalism', 'Postmodernism', 'Contemporary'];
const at = p => new URL('../' + p, import.meta.url), only = process.env.STYLE;

test('all sixteen styles are there, in order', () => assert.deepEqual(STYLES.map(s => s.name.toLowerCase()), ORDER.map(s => s.toLowerCase())));
test('the page keeps to files that exist', () => { const html = readFileSync(at('index.html'), 'utf8') + readFileSync(at('style.css'), 'utf8'); for (const [, f] of html.matchAll(/(?:src|href)="([\w./-]+\.\w+)"|url\(['"]?([\w./-]+\.woff2)/g)) if (f) assert.ok(existsSync(at(f)), f); for (const [, f] of html.matchAll(/url\(['"]?([\w./-]+\.woff2)/g)) assert.ok(existsSync(at(f)), f); });

// Floods the ground outwards from the first place, moving exactly as the walker does, and returns the places it never reaches.
function unreachable(ctl, places) {
  const S = .5, key = (i, j, y) => (i + 400) * 801 + j + 400 + Math.round(y / 1.5 + 8) * 1e6, todo = new Map(places.map((p, i) => [i, { x: p[1][0], z: p[1][2], y: ctl.ground(p[1][0], p[1][2], p[1][1] - 1) }]).filter(([i]) => !places[i][4])), s = todo.get(0), start = [Math.round(s.x / S), Math.round(s.z / S), s.y], seen = new Set([key(...start)]); let ring = [start];
  while (ring.length && todo.size) { const next = []; for (const [i, j, y] of ring) { for (const [n, q] of todo) if (Math.abs(q.x - i * S) < .9 && Math.abs(q.z - j * S) < .9 && Math.abs(q.y - y) < .8) todo.delete(n); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, p = { x: I * S, z: J * S }; if (Math.hypot(p.x, p.z) > LIMITS.walk) continue; ctl.collide(p, y, .34); if (Math.hypot(p.x - I * S, p.z - J * S) > .24) continue; const g = ctl.ground(p.x, p.z, y + .7); if (g < -.45) continue; const k = key(I, J, g); if (!seen.has(k)) { seen.add(k); next.push([I, J, g]); } } } ring = next; }
  return [...todo.keys()].map(i => places[i][0]);
}

test('the walking check itself notices a closed door', () => {
  const ctl = Object.create(Controls.prototype), box = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, y0: 0, y1: 3, walk: true }), ring = [box(9, 9, 21, 9.5), box(9, 20.5, 21, 21), box(9, 9, 9.5, 21), box(20.5, 9, 21, 21)], places = [['Out', [0, 2, 0], [0, 2, 1], ''], ['In', [15, 2, 15], [0, 2, 1], '']], go = solids => { ctl.load({ solids, floors: [], H: () => 0, R: LIMITS.walk, far: LIMITS.fly }); return unreachable(ctl, places); };
  assert.deepEqual(go(ring), ['In']); assert.deepEqual(go(ring.slice(1)), []);
});

for (const m of STYLES.filter(s => !only || s.id === only)) describe(m.name, async () => {
  const st = await load(m.id), k = construct(st), ctl = Object.create(Controls.prototype); ctl.load({ solids: k.solids, floors: k.floors, H: landform(st.land), R: LIMITS.walk, far: LIMITS.fly });
  test('has everything a reader needs, and stays brief', () => { for (const f of ['years', 'where', 'about', 'context', 'font', 'plate', 'accent']) assert.ok(m[f], f); assert.ok(m.materials.length >= 3); assert.ok(m.people.length >= 3); assert.ok(m.about.length + m.context.length < 1400, 'too long to read while walking'); });
  test('has the longer read, in short pieces', () => { const f = FACTS[m.id]; assert.ok(f.look.length >= 4 && f.works.length >= 5 && f.words.length >= 3); for (const s of [f.how, f.after]) assert.ok(s.length > 80 && s.length < 420, s.length + ' letters'); for (const [a, b] of [...f.works, ...f.words]) assert.ok(a && b); for (const [a, b] of f.works) assert.match(b, /\d/, a + ' needs a date'); });
  const parts = [...Object.values(k.zones), ...[...k.defs.values()].map(d => d.zone)].flatMap(z => Object.entries(z));
  test('geometry is sound and light enough', () => { assert.ok(parts.length > 5); let bad = 0, tris = parts.length && Object.values(k.zones).flatMap(z => Object.values(z)).reduce((n, b) => n + b.p.length / 9, 0); for (const [, b] of parts) for (const list of Object.values(b)) if (typeof list?.[0] === 'number') for (const v of list) if (!Number.isFinite(v)) bad++; assert.equal(bad, 0, 'broken numbers'); for (const d of k.defs.values()) { tris += d.tris * d.puts.length; for (const p of d.puts) assert.ok(p.m.elements.every(Number.isFinite), d.name); } assert.ok(tris > 1e5 && tris < 1.8e6, `${Math.round(tris)} triangles`); });
  test('uses only materials that exist', () => { for (const [n] of parts) assert.ok(MATERIALS[n], n); });
  test('stays within six lit rooms', () => assert.ok(k.rooms.length <= 6));
  test('has eleven places or more, one of them from the air, all inside the world', () => { assert.ok(st.places.length >= 11); assert.ok(st.places.some(p => p[4])); for (const [n, p, l, note, fly] of st.places) { assert.ok(n && note, n); assert.ok([...p, ...l].every(Number.isFinite), n); assert.ok(Math.hypot(p[0], p[2]) < (fly ? LIMITS.fly : LIMITS.walk), n); } });
  test('no place starts inside a wall', () => { for (const [n, p, , , fly] of st.places) { const q = { x: p[0], z: p[2] }; ctl.collide(q, fly ? p[1] - 1.2 : ctl.ground(p[0], p[2], p[1] - 1), .3, fly ? ctl.air : ctl.grid); assert.ok(Math.hypot(q.x - p[0], q.z - p[2]) < .05, `${n} is pushed ${Math.hypot(q.x - p[0], q.z - p[2]).toFixed(2)} m`); } });
  test('every place on the ground can be reached on foot', () => assert.deepEqual(unreachable(ctl, st.places), []));
});
