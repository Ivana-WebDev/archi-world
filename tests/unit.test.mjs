// Checks every style without a browser: its text, its geometry and whether you can really walk to its places.
// npm test, or for one style: STYLE=gothic npm test
import './three.mjs';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const { STYLES, FUTURES, load } = await import('../js/styles/index.js'), { FACTS } = await import('../js/styles/facts.js'), { construct, landform, LIMITS } = await import('../js/world.js'), { MATERIALS, ROOMS } = await import('../js/light.js'), { PICTURES } = await import('../js/paint.js'), { PHOTOS } = await import('../js/photos.js'), { Controls } = await import('../js/controls.js'), { route } = await import('../js/guide.js');

const ORDER = ['Ancient', 'Classical', 'Byzantine', 'Islamic', 'Romanesque', 'Gothic', 'Renaissance', 'Baroque', 'Rococo', 'Neoclassical', 'Art Nouveau', 'Early Modernism', 'Mid-century modern', 'Brutalism', 'Postmodernism', 'Contemporary'];
const at = p => new URL('../' + p, import.meta.url), only = process.env.STYLE;

test('all sixteen styles are there, in order', () => assert.deepEqual(STYLES.map(s => s.name.toLowerCase()), ORDER.map(s => s.toLowerCase())));
test('the page keeps to files that exist', () => { const html = readFileSync(at('index.html'), 'utf8') + readFileSync(at('style.css'), 'utf8'); for (const [, f] of html.matchAll(/(?:src|href)="([\w./-]+\.\w+)"|url\(['"]?([\w./-]+\.woff2)/g)) if (f) assert.ok(existsSync(at(f)), f); for (const [, f] of html.matchAll(/url\(['"]?([\w./-]+\.woff2)/g)) assert.ok(existsSync(at(f)), f); });

test('every photograph is there, with its source and licence', () => { for (const [id, p] of Object.entries(PHOTOS)) { assert.ok(existsSync(at(`art/${id}.jpg`)), id); assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, id); assert.ok(p.licence === 'Public domain' || p.licence === 'Free use' && p.credit || (/^CC/.test(p.licence) && p.url && p.credit), id + ' needs a free licence and a credit'); assert.ok(p.ratio > .2 && p.ratio < 5, id); } });

test('the cosmic shell narrows with every whorl, and its pictures are there and never flash three times a second', async () => {
  const { IN, OUT } = await import('../js/shellform.js'), { BEATS, T } = await import('../js/shell.js'), { VISIONS, SOURCES } = await import('../js/visions.js');
  for (const s of [IN, OUT]) for (let n = 1; n < s.turns; n++) { const span = m => { const p = [0, .25, .5, .75].map(a => s.point(m, a * Math.PI * 2, 0)); return [p[1][0] - p[3][0], p[2][1] - p[0][1]]; }, [a, b] = [span(n - 1), span(n)]; assert.ok(b[0] < a[0] && b[1] < a[1] && s.z(n + 1) - s.z(n) < s.z(n) - s.z(n - 1), 'whorl ' + n); }
  for (let i = 1; i < BEATS.length; i++) assert.ok(BEATS[i] - BEATS[i - 1] > 1 / 2.9, 'beat ' + i); assert.equal(VISIONS.length, 4); const all = VISIONS.flatMap(v => v.pictures); for (const id of [...all, ...Object.keys(SOURCES)]) assert.ok(existsSync(at(`visions/${id}.jpg`)), id); for (const v of VISIONS) assert.ok(v.pictures.length >= 5 && v.from > T.dark && v.to < T.storm, v.id);
});

// Floods the ground outwards from the first place, moving exactly as the walker does, and returns the places it never reaches.
function unreachable(ctl, places) {
  const S = .5, key = (i, j, y) => (i + 400) * 801 + j + 400 + Math.round(y / 1.5 + 8) * 1e6, todo = new Map(places.map((p, i) => [i, { x: p[1][0], z: p[1][2], y: ctl.ground(p[1][0], p[1][2], p[1][1] - 1) }]).filter(([i]) => !places[i][4])), s = todo.get(0), start = [Math.round(s.x / S), Math.round(s.z / S), s.y], seen = new Set([key(...start)]); let ring = [start];
  while (ring.length && todo.size) { const next = []; for (const [i, j, y] of ring) { for (const [n, q] of todo) if (Math.abs(q.x - i * S) < .9 && Math.abs(q.z - j * S) < .9 && Math.abs(q.y - y) < .8) todo.delete(n); const L = ctl.lifts.find(l => Math.hypot(l.x - i * S, l.z - j * S) < l.r - .5 && l.levels.some(h => Math.abs(h - y) < .4)); if (L) for (const h of L.levels) { const k = key(i, j, h); if (!seen.has(k)) { seen.add(k); next.push([i, j, h + .02]); } } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, p = { x: I * S, z: J * S }; if (Math.hypot(p.x, p.z) > ctl.R) continue; ctl.collide(p, y, .34); if (Math.hypot(p.x - I * S, p.z - J * S) > .24) continue; const g = ctl.ground(p.x, p.z, y + .7); if (ctl.wet(p.x, p.z, g)) continue; const k = key(I, J, g); if (!seen.has(k)) { seen.add(k); next.push([I, J, g]); } } } ring = next; }
  return [...todo.keys()].map(i => places[i][0]);
}

test('the walking check itself notices a closed door', () => {
  const ctl = Object.create(Controls.prototype), box = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, y0: 0, y1: 3, walk: true }), ring = [box(9, 9, 21, 9.5), box(9, 20.5, 21, 21), box(9, 9, 9.5, 21), box(20.5, 9, 21, 21)], places = [['Out', [0, 2, 0], [0, 2, 1], ''], ['In', [15, 2, 15], [0, 2, 1], '']], go = solids => { ctl.load({ solids, floors: [], H: () => 0, R: LIMITS.walk, far: LIMITS.fly }); return unreachable(ctl, places); };
  assert.deepEqual(go(ring), ['In']); assert.deepEqual(go(ring.slice(1)), []);
});

test('a lift takes a visitor who stands still from level to level, and back down', () => {
  const ctl = Object.create(Controls.prototype), L = { x: 0, z: 0, r: 1.7, levels: [0, 8, 16], names: ['a', 'b', 'c'], y: 0 }, rides = []; ctl.load({ solids: [], floors: [], H: () => 0, R: 200, far: 400, lifts: [L] });
  Object.assign(ctl, { cam: { position: { x: .2, y: 1.7, z: 0 } }, vel: { x: 0, z: 0 }, feet: 0, onLift: (l, i, came) => came && rides.push(l.levels[i]) }); for (let t = 0; t < 40; t += .05) ctl.lift(.05); assert.deepEqual(rides.slice(0, 4), [8, 16, 0, 8]); assert.ok(Math.abs(L.y - ctl.feet) < 1);
  ctl.load({ solids: [], floors: [], H: () => 0, R: 200, far: 400, lifts: [L] }); rides.length = 0; ctl.feet = 0; ctl.vel.x = 3; for (let t = 0; t < 10; t += .05) ctl.lift(.05); assert.deepEqual(rides, [], 'walking through does not start it');
});

for (const m of [...STYLES, ...FUTURES].filter(s => !only || s.id === only)) describe(m.name, async () => {
  const st = await load(m.id), k = construct(st), ctl = Object.create(Controls.prototype); ctl.load({ solids: k.solids, floors: k.floors, H: landform(st.land), R: st.walk ?? LIMITS.walk, far: LIMITS.fly, lifts: k.lifts });
  test('has everything a reader needs, and stays brief', () => { for (const f of ['years', 'where', 'about', 'context', 'font', 'plate', 'accent']) assert.ok(m[f], f); assert.ok(m.materials.length >= 3); assert.ok(m.people.length >= 3); assert.ok(m.about.length + m.context.length < 1400, 'too long to read while walking'); });
  test('has the longer read, in short pieces', () => { const f = FACTS[m.id]; assert.ok(f.look.length >= 4 && f.works.length >= 5 && f.words.length >= 3); for (const s of [f.how, f.after]) assert.ok(s.length > 80 && s.length < 420, s.length + ' letters'); for (const [a, b] of [...f.works, ...f.words]) assert.ok(a && b); for (const [a, b] of f.works) assert.match(b, /\d/, a + ' needs a date'); });
  const parts = [...Object.values(k.zones), ...[...k.defs.values()].map(d => d.zone)].flatMap(z => Object.entries(z));
  test('geometry is sound and light enough', () => { assert.ok(parts.length > 5); let bad = 0, tris = parts.length && Object.values(k.zones).flatMap(z => Object.values(z)).reduce((n, b) => n + b.p.length / 9, 0); for (const [, b] of parts) for (const list of Object.values(b)) if (typeof list?.[0] === 'number') for (const v of list) if (!Number.isFinite(v)) bad++; assert.equal(bad, 0, 'broken numbers'); for (const d of k.defs.values()) { tris += d.tris * d.puts.length; for (const p of d.puts) assert.ok(p.m.elements.every(Number.isFinite), d.name); } assert.ok(tris > 1e5 && tris < 2e6, `${Math.round(tris)} triangles`); });
  test('uses only materials that exist', () => { for (const [n] of parts) assert.ok(MATERIALS[n], n); });
  test('stays within the lit rooms the shader knows', () => assert.ok(k.rooms.length <= ROOMS));
  test('has eleven places or more, one of them from the air, all inside the world', () => { assert.ok(st.places.length >= 11); assert.ok(st.places.some(p => p[4])); for (const [n, p, l, note, fly] of st.places) { assert.ok(n && note, n); assert.ok([...p, ...l].every(Number.isFinite), n); assert.ok(Math.hypot(p[0], p[2]) < (fly ? LIMITS.fly : st.walk ?? LIMITS.walk), n); } });
  test('no place starts inside a wall', () => { for (const [n, p, , , fly] of st.places) { const q = { x: p[0], z: p[2] }; ctl.collide(q, fly ? p[1] - 1.2 : ctl.ground(p[0], p[2], p[1] - 1), .3, fly ? ctl.air : ctl.grid); assert.ok(Math.hypot(q.x - p[0], q.z - p[2]) < .05, `${n} is pushed ${Math.hypot(q.x - p[0], q.z - p[2]).toFixed(2)} m`); } });
  test('every place on the ground can be reached on foot', () => assert.deepEqual(unreachable(ctl, st.places), []));
  const { life } = st, rich = STYLES.includes(m), brief = (t, a, b, n) => assert.ok(typeof t === 'string' && t.length >= a && t.length <= b, `${n}: ${t?.length} letters`);
  test('everybody can be reached on foot from the first place, with lights to follow', () => { const p = st.places[0][1], from = { x: p[0], z: p[2], y: ctl.ground(p[0], p[2], p[1] - 1) }; for (const q of k.cast) { const way = route(ctl, from, q); assert.ok(way, 'no way to ' + q.name); assert.ok(way.length < 520, `${q.name} is ${way.length} m away`); } });
  test('has two homes to four to enter, with somebody to meet and art to look at', () => { assert.ok(life.homes.length >= (rich ? 3 : 2) && life.homes.length <= 4); assert.ok(life.people.length >= (rich ? 8 : 5) && life.people.length <= 12); assert.equal(k.cast.length, life.people.length); assert.ok(life.people.some(p => p.home !== undefined) && life.people.some(p => p.at)); assert.ok(Object.keys(life.art).length >= 2 && life.views.length >= 1); for (const id of Object.keys(life.art)) assert.equal(k.arts.filter(a => a.id === id).length, 1, id + ' is shown once'); for (const a of k.arts) assert.ok(a.flat ? PICTURES[a.id] : life.art[a.id].make, a.id); });
  test('nobody stands on top of somebody else', () => { for (const a of k.cast) for (const b of k.cast) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.4, a.name + ' and ' + b.name); assert.equal(new Set(k.cast.map(c => c.id)).size, k.cast.length); });
  test('people and art have something short to say', () => { brief(life.wake, 80, 300, 'wake'); for (const p of life.people) { assert.ok(p.name && p.role && /\d/.test(p.years), p.name); brief(p.hello, 30, 260, p.name); assert.equal(p.ask.length, 3); for (const [q, a] of p.ask) { brief(q, 8, 90, q); brief(a, 60, 420, q); } } for (const a of [...Object.values(life.art), ...life.views]) { assert.ok(a.name && a.by && /\d/.test(a.year) && a.kind && a.now, a.name); brief(a.why, 120, 420, a.name); assert.equal(a.look.length, 3); for (const l of a.look) brief(l, 15, 120, a.name); } });
  test('has many things to look at, each with a place and a short text', () => { const T = life.things; assert.ok(Object.keys(T).length >= (rich ? 20 : 12)); for (const [key, [name, by, kind, why, ...look]] of Object.entries(T)) { assert.ok(k.things.some(t => t.key === key), key + ' stands nowhere'); brief(name, 5, 60, key); brief(by, 3, 60, key); brief(kind, 3, 60, key); brief(why, 60, 420, key); assert.equal(look.length, 2, key); for (const l of look) brief(l, 8, 140, key); } });
  test('at least one of every kind of thing can be reached on foot', () => {
    // For each thing, places around it where a visitor has room to stand; then one walk through the world tries them all.
    const spots = []; for (const [n, t] of k.things.entries()) { const e = t.m.elements, far = Math.hypot(t.w * Math.hypot(e[0], e[2]), t.d * Math.hypot(e[8], e[10])) / 2; for (let j = 0; j < 12; j++) { const u = j / 12 * Math.PI * 2, D = far + (j % 2 ? .5 : 1), x = e[12] + Math.sin(u) * D, z = e[14] + Math.cos(u) * D, y = ctl.ground(x, z, e[13]), q = { x, z }; ctl.collide(q, y, .3, ctl.grid); if (Math.hypot(q.x - x, q.z - z) < .02) spots.push([n + ':' + j, [x, y + 1.7, z], [e[12], e[13], e[14]], '']); } }
    const no = new Set(unreachable(ctl, [st.places[0], ...spots])), yes = new Set(spots.filter(s => !no.has(s[0])).map(s => k.things[+s[0].split(':')[0]].key)); assert.deepEqual([...new Set(k.things.map(t => t.key))].filter(q => !yes.has(q)), []);
  });
  test('you can walk up to everybody and to every piece of art', () => {
    const lost = [], stands = []; for (const it of [...k.cast.map(c => ({ n: c.name, x: c.x, y: c.y + 1.45, z: c.z, a: c.a, r: 7 })), ...k.arts.map(a => { const e = a.m.elements; return { n: a.id, x: e[12], y: e[13], z: e[14], a: Math.atan2(e[8], e[10]), r: a.flat ? .9 : 7 }; })]) {
      let found = null; for (let d = .9; d < 3.4 && !found; d += .25) for (let j = 0; j < 24 && !found; j++) { const u = j / 24 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(u), Math.cos(u))) > it.r) continue; const x = it.x + Math.sin(it.a + u) * d, z = it.z + Math.cos(it.a + u) * d, y = ctl.ground(x, z, it.y - .6), q = { x, z }; if (y > it.y || it.y - y > 3.2) continue; ctl.collide(q, y, .3, ctl.grid); if (Math.hypot(q.x - x, q.z - z) > .02) continue; let clear = true; for (let t = .15; t < 1 && clear; t += .08) { const h = y + 1.7 + (it.y - y - 1.7) * t; if (d * (1 - t) > .6 && ctl.over(x + (it.x - x) * t, z + (it.z - z) * t).some(s => s.y1 > h && s.y0 < h)) clear = false; } if (clear && !unreachable(ctl, [st.places[0], [it.n, [x, y + 1.7, z], [it.x, it.y, it.z], '']]).length) found = 1; }
      if (!found) lost.push(it.n); }
    assert.deepEqual(lost, []);
  });
});
