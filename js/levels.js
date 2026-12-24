// A city on several levels: curved skins, ring streets in the air, bridges, flights of stairs and lifts.
import { Vector3 } from 'three';
import { TAU } from './parts.js';

export const WHITE = ['paint', '#f3f4f2'], SHELL = ['gloss', '#eef1f1'], PAVE = ['smooth', '#f3ede2'], GLOW = ['led', '#bfeaf4'];
const ring = r => { const [y, rx, rz = rx, rot = 0, ox = 0, oz = 0] = r; return { y, rx, rz, rot, ox, oz }; };
const spot = (r, a, e) => { const s = Math.sin(a), c = Math.cos(a), p = 2 / e, x = r.rx * Math.sign(s) * Math.abs(s) ** p, z = r.rz * Math.sign(c) * Math.abs(c) ** p, S = Math.sin(r.rot), C = Math.cos(r.rot); return [r.ox + x * C + z * S, r.y, r.oz - x * S + z * C]; };
// A closed skin through a list of rings [y, rx, rz, turn, shift x, shift z]. e: 2 is an ellipse, 4 a soft square.
// nu panes go around it, and each pane is ph metres high, so that it can carry a curtain wall.
export function skin(k, rings, { n = 28, nu = n, ph = 3.6, e = 2, inside = false, a0 = 0, a1 = TAU } = {}) {
  const Q = rings.map(ring), A = j => a0 + (a1 - a0) * j / n, P = (i, j) => spot(Q[i], A(j), e), g = inside ? -1 : 1;
  const N = (i, j) => { const a = A(j), p = spot(Q[i], a - .03, e), q = spot(Q[i], a + .03, e), lo = spot(Q[Math.max(0, i - 1)], a, e), hi = spot(Q[Math.min(Q.length - 1, i + 1)], a, e), t = q.map((v, m) => v - p[m]), u = hi.map((v, m) => v - lo[m]), v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], l = Math.hypot(...v); return l > 1e-6 ? v.map(m => m / l * g) : [0, g, 0]; };
  const along = [0]; for (let i = 1; i < Q.length; i++) along.push(along[i - 1] + Math.hypot(Q[i].y - Q[i - 1].y, Math.max(Math.abs(Q[i].rx - Q[i - 1].rx), Math.abs(Q[i].rz - Q[i - 1].rz))));
  for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < n; j++) {
    let q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; if (Q[i + 1].rx < .01) q = q.slice(0, 3); else if (Q[i].rx < .01) q = [q[0], q[2], q[3]]; if (inside) q.reverse();
    k.face(q.map(c => P(...c)), q.map(c => N(...c)), q.map(([a, b]) => [b * nu / n, along[a] / ph]));
  }
  return k;
}
// A flat lid on one ring.
export function lid(k, r, { n = 28, e = 2, up = true } = {}) { const q = ring(r), p = Array.from({ length: n }, (_, j) => spot(q, j / n * TAU, e)); k.face(up ? p : p.reverse()); return k; }
// A thin floor that sticks out of a tower, with a garden along its edge.
export function brim(k, r, out, { t = .5, green = null, n = 28, e = 2, mat = WHITE } = {}) {
  const [y, a, b = a, ...m] = r; k.mat(...mat); skin(k, [[y, a, b, ...m], [y, a + out, b + out, ...m], [y + t, a + out, b + out, ...m], [y + t, a, b, ...m]], { n, e }); if (green) { k.mat('hedge', green); skin(k, [[y + t, a + out - .3, b + out - .3, ...m], [y + t + 1, a + out - .5, b + out - .5, ...m], [y + t + 1.1, a + out - 1.5, b + out - 1.5, ...m], [y + t, a + out - 1.8, b + out - 1.8, ...m]], { n, e }); } return k;
}
// A block bent around the origin, from angle a0 to a1.
export function arcBlock(k, r0, r1, a0, a1, y0, y1, { n = Math.max(1, Math.ceil((a1 - a0) * r1 / 1.6)), bottom = false, solid = false, floor = false } = {}) {
  const P = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], F = (...p) => k.face(p);
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; F(P(r1, a, y0), P(r1, b, y0), P(r1, b, y1), P(r1, a, y1)); F(P(r0, b, y0), P(r0, a, y0), P(r0, a, y1), P(r0, b, y1)); F(P(r0, a, y1), P(r1, a, y1), P(r1, b, y1), P(r0, b, y1)); if (bottom) F(P(r1, a, y0), P(r0, a, y0), P(r0, b, y0), P(r1, b, y0));
    const q = [[r0, a], [r1, a], [r1, b], [r0, b]].map(([r, t]) => [Math.sin(t) * r, Math.cos(t) * r]); if (solid) k.solidPoly(q, y1, { y0: y0 <= .2 ? -1 : y0, light: false }); if (floor) k.addFloor({ poly: q.map(p => [p[0], p[1], y1]) }); }
  if (a1 - a0 < TAU - .01) { F(P(r0, a0, y0), P(r1, a0, y0), P(r1, a0, y1), P(r0, a0, y1)); F(P(r1, a1, y0), P(r0, a1, y0), P(r0, a1, y1), P(r1, a1, y1)); } return k;
}
// A glass rail along a curve, solid for walkers.
export function arcRail(k, r, a0, a1, y) {
  const n = Math.max(1, Math.ceil((a1 - a0) * r / 3)), P = (q, a, h) => [Math.sin(a) * q, h, Math.cos(a) * q], A = i => a0 + (a1 - a0) * i / n;
  k.mat('clear', '#ffffff'); for (let i = 0; i < n; i++) { k.face([P(r, A(i), y), P(r, A(i + 1), y), P(r, A(i + 1), y + 1), P(r, A(i), y + 1)]); k.solidPoly([[r - .08, A(i)], [r + .08, A(i)], [r + .08, A(i + 1)], [r - .08, A(i + 1)]].map(([q, a]) => [Math.sin(a) * q, Math.cos(a) * q]), y + 1.1, { y0: y - .3, light: false }); }
  k.mat('steel', '#dfe4e6').tube(Array.from({ length: n + 1 }, (_, i) => P(r, A(i), y + 1.03)), .035, 5);
}
// A street that runs in a circle in the air. Gaps in its rails are [angle, half width in metres].
export function ringStreet(k, r0, r1, y, { inner = [], outer = [], n = 72, t = .8, pave = PAVE, edge = WHITE } = {}) {
  const P = (r, a, h) => [Math.sin(a) * r, h, Math.cos(a) * r], m = (r0 + r1) / 2, A = i => i / n * TAU;
  for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), strip = (p, q) => k.face([P(p[0], a, p[1]), P(q[0], a, q[1]), P(q[0], b, q[1]), P(p[0], b, p[1])]); k.mat(...pave); strip([r0, y], [r1, y]); k.mat(...edge); strip([r1, y], [r1, y - .3]); strip([r1, y - .3], [m, y - t]); strip([m, y - t], [r0, y - .3]); strip([r0, y - .3], [r0, y]); k.mat(...GLOW); strip([r1 - .5, y - .37], [r1 - .62, y - .4]); strip([r0 + .62, y - .4], [r0 + .5, y - .37]);
    const q = [[r0, a], [r1, a], [r1, b], [r0, b]].map(([r, s]) => [Math.sin(s) * r, Math.cos(s) * r]); k.solidPoly(q, y, { y0: y - t, light: false }); k.addFloor({ poly: q.map(p => [p[0], p[1], y]) }); }
  for (const [r, gaps] of [[r0 + .12, inner], [r1 - .12, outer]]) { const g = gaps.map(([a, w]) => [((a % TAU) + TAU) % TAU, w / r]).sort((a, b) => a[0] - b[0]); if (!g.length) { arcRail(k, r, 0, TAU, y); continue; } g.forEach(([a, w], i) => { const [b, v] = g[(i + 1) % g.length], e = (i === g.length - 1 ? b + TAU : b) - v; if (e > a + w) arcRail(k, r, a + w, e, y); }); }
  return k;
}
const sideRail = (k, x, z0, z1, y0, y1 = y0) => { k.mat('clear', '#ffffff').face([[x, y0, z0], [x, y1, z1], [x, y1 + 1, z1], [x, y0 + 1, z0]]); k.mat('steel', '#dfe4e6').tube([[x, y0 + 1.03, z0], [x, y1 + 1.03, z1]], .035, 5); };
// A straight street in the air. It starts at the local origin and runs along +z. ends: rails across the near and the far end.
export function bridge(k, w, L, y, { t = .7, ends = [false, false], pave = PAVE, rails = true } = {}) {
  const a = w / 2; k.mat(...pave).face([[-a, y, L], [a, y, L], [a, y, 0], [-a, y, 0]]); k.mat(...WHITE); for (const s of [1, -1]) k.box(s > 0 ? a - .02 : -a, y - .3, 0, s > 0 ? a : -a + .02, y, L); k.extrude([[-a, y - .3], [0, y - t], [a, y - .3], [a, y - .01], [-a, y - .01]], [], 0, L, { back: true }); k.mat(...GLOW); for (const s of [1, -1]) k.box(s * (a - .35) - .05, y - .46, .1, s * (a - .35) + .05, y - .38, L - .1);
  k.solid(-a, 0, a, L, y, { y0: y - t, light: false }); k.floor(-a, 0, a, L, y); if (rails) for (const s of [1, -1]) { sideRail(k, s * (a - .1), 0, L, y); k.solid(s * (a - .1) - .08, 0, s * (a - .1) + .08, L, y + 1.1, { y0: y - .3, light: false }); }
  for (const [i, z] of [[0, .1], [1, L - .1]]) if (ends[i]) { k.at(0, 0, z, Math.PI / 2, () => sideRail(k, 0, -a + .1, a - .1, y)); k.solid(-a, z - .08, a, z + .08, y + 1.1, { y0: y - .3, light: false }); } return k;
}
// Light stairs that climb towards -z: foot at z = 0, top at z = -run. You can walk below the high end.
export function flight(k, w, y0, y1, run, { solidFoot = true } = {}) {
  const a = w / 2, n = Math.round((y1 - y0) / .17), h = (y1 - y0) / n, r = run / n, Y = z => y0 - z / run * (y1 - y0); for (let i = 0; i < n; i++) { k.mat(...PAVE).box(-a, y0 + h * i + (i ? 0 : -.05), -r * (i + 1) - .03, a, y0 + h * (i + 1), -r * i); if (i % 3 === 0) k.mat(...GLOW).box(-a + .2, y0 + h * (i + 1) - .07, -r * i, a - .2, y0 + h * (i + 1) - .04, -r * i + .01); }
  for (const s of [1, -1]) { k.at(s * a, 0, 0, Math.PI / 2, () => k.mat(...WHITE).extrude([[0, y0 - .1], [run, y1 - .55], [run, y1 + .06], [0, y0 + .3]], [], -.06, .06, { back: true })); sideRail(k, s * a, 0, -run, y0 + .15, y1); }
  k.mat(...WHITE).face([[-a, y0 - .1, 0], [-a, y1 - .55, -run], [a, y1 - .55, -run], [a, y0 - .1, 0]]);
  k.floor(-a, -run - .05, a, .1, y1, y0); const m = Math.ceil(run); for (let i = 0; i < m; i++) { const z = -run * i / m, z1 = -run * (i + 1) / m; for (const s of [1, -1]) k.solid(s * a - .1, z1, s * a + .1, z, Y(z1) + 1.1, { y0: Y(z) - .6, light: false }); if (solidFoot || Y(z) - .6 > y0) k.solid(-a, z1, a, z, Y(z) - .02, { y0: Y(z) - y0 < 2.4 ? y0 - .5 : Y(z) - .6, light: false }); } return k;
}
// A lift: step in, stand still, and it takes you up one level at a time, then back down. levels: [[height, name], ...]
// Its doors face the local +z and -z. js/controls.js moves the passenger, js/world.js the glowing plate.
export function lift(k, x, z, ry, levels, { r = 1.7, top = 60, name = 'pl-lift' } = {}) {
  k.def(name, k => { for (const s of [1, -1]) k.at(0, 0, 0, s * Math.PI / 2, () => { k.mat('clear', '#ffffff'); skin(k, [[0, r + .2], [top - 3, r + .2]], { n: 8, a0: -.85, a1: .85 }); k.mat(...SHELL); for (const a of [-.9, .9]) k.at(Math.sin(a) * (r + .2), 0, Math.cos(a) * (r + .2), a, () => k.box(-.16, 0, -.1, .16, top, .16)); k.solid(-r * .8, r - .1, r * .8, r + .35, top, { light: false }); });
    for (const [y] of levels) { k.mat(...PAVE); lid(k, [y + .02, r + .1]); k.mat(...GLOW); skin(k, [[y + .035, r + .1], [y + .036, r - .08]], { n: 28 }); k.mat(...SHELL); skin(k, [[y + 3, r + .16], [y + 3, r + .4], [y + 3.3, r + .4], [y + 3.3, r + .16], [y + 3, r + .16]], { n: 28 }); k.mat(...GLOW); skin(k, [[y + 3.1, r + .41], [y + 3.2, r + .41]], { n: 28 }); k.disc(0, 0, r + .1, y + .02); }
    k.mat(...SHELL); skin(k, [[top - 3, r + .3], [top, r + .5], [top + 2, r * .6], [top + 9, .06], [top + 10, 0]], { n: 20 }); }); k.put(name, x, 0, z, ry);
  k.def('pl-plate', k => { k.mat('led', '#8fe4f6'); skin(k, [[.03, r - .1], [.1, r - .12]], { n: 28 }); lid(k, [.1, r - .12]); k.mat('holo', '#8fe4f6'); skin(k, [[.1, r - .15], [1.1, r - .15]], { n: 28 }); });
  const c = new Vector3(x, 0, z).applyMatrix4(k.m); k.lifts.push({ x: c.x, z: c.z, r, levels: levels.map(l => l[0]), names: levels.map(l => l[1]), y: levels[0][0], plate: 'pl-plate' }); return k;
}
// The Earth, or another ball that wears a map.
export function globe(k, x, y, z, r, mat = 'earth', n = 40, m = 22) { return k.keep(() => { k.mat(mat, '#ffffff'); const P = (i, j) => { const a = i / n * TAU, b = (j / m - .5) * Math.PI; return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (!j) q = [q[0], q[2], q[3]]; else if (j === m - 1) q = q.slice(0, 3); k.face(q.map(c => { const p = P(...c); return [x + p[0] * r, y + p[1] * r, z + p[2] * r]; }), q.map(c => P(...c)), q.map(([a, b]) => [a / n, b / m])); } }); }
// A hoop around the z axis: r is the big radius, t the thickness.
export function hoop(k, r, t, { n = 48, m = 12, nu = n * 2, nv = 4, tz = t, part = 1 } = {}) { const P = (i, j) => { const a = i / n * TAU, b = j / m * TAU, q = r + Math.cos(b) * t; return [Math.sin(a) * q, Math.cos(a) * q, Math.sin(b) * tz]; }, N = (i, j) => { const a = i / n * TAU, b = j / m * TAU; return [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]; }; for (let i = 0; i < n * part; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].reverse(); k.face(q.map(c => P(...c)), q.map(c => N(...c)), q.map(([a, b]) => [a * nu / n, b * nv / m])); } return k; }
