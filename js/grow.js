// Growing things: curved walls, leaves, petals, snail shells, winding paths and houses without a corner. Used by the world of Bio-technology.
import * as THREE from 'three';
import { Clay } from './clay.js';
import { FLOOR } from './furnish.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const colours = new Map(), colour = c => c.isColor ? c : colours.get(c) ?? colours.set(c, new THREE.Color(c)).get(c);
// A colour between several, for shells and petals that change from one end to the other.
export const blend = (list, t) => { const x = clamp(t) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return colour(list[i]).clone().lerp(colour(list[i + 1]), x - i); };

// ---------- one thin curved wall ----------
// P(u, v) is its outer face, with u × v pointing out. hole(u, v) is below 0 where the wall is open; the edge of a hole is cut smoothly
// and gets a rim. t is the thickness (0 for a leaf seen from both sides), pane a material that fills the holes, tone(u, v) a colour.
export function skin(k, P, nu, nv, { u = [0, 1], v = [0, 1], t = .25, hole = null, out = null, inn = out, rim = inn, pane = null, tone = null, turn = false } = {}) {
  const g = turn ? -1 : 1, eu = (u[1] - u[0]) / nu * .05, ev = (v[1] - v[0]) / nv * .05;
  const normal = (a, b) => { const B = clamp(b, v[0] + ev * 2, v[1] - ev * 2), p = P(a - eu, B), q = P(a + eu, B), r = P(a, B - ev), s = P(a, B + ev), x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [s[0] - r[0], s[1] - r[1], s[2] - r[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; return n.map(e => e / l * g); };
  const known = new Map(), at = (a, b) => { const key = a.toFixed(6) + ',' + b.toFixed(6); let e = known.get(key); if (!e) { const o = P(a, b), n = normal(a, b), T = typeof t === 'function' ? t(a, b) : t, d = T || .004; e = { o, n, i: o.map((x, j) => x - n[j] * d), m: o.map((x, j) => x - n[j] * d / 2), r: n.map(x => -x), c: tone ? colour(tone(a, b)) : null }; known.set(key, e); } return e; };
  // Keeps the part of a cell where f > 0. Corners that lie on the cut are marked.
  const cut = (cell, s) => { const res = []; for (let i = 0; i < cell.length; i++) { const a = cell[i], b = cell[(i + 1) % cell.length], fa = a[2] * s, fb = b[2] * s; if (fa >= 0) res.push([a[0], a[1], false]); if (fa * fb < 0) { let lo = 0, hi = 1, m = .5; for (let j = 0; j < 9; j++) { m = (lo + hi) / 2; if (hole(mix(a[0], b[0], m), mix(a[1], b[1], m)) * s * fa > 0) lo = m; else hi = m; } res.push([mix(a[0], b[0], m), mix(a[1], b[1], m), true]); } } return res; };
  const draw = (list, side, ns, cols) => { const L = turn ? [...list].reverse() : list, N = turn ? [...ns].reverse() : ns, C = cols && (turn ? [...cols].reverse() : cols); k.face(side > 0 ? L : [...L].reverse(), side > 0 ? N : [...N].reverse(), null, C && (side > 0 ? C : [...C].reverse())); };
  const body = [], edges = [], glass = [], F = hole && Array.from({ length: (nu + 1) * (nv + 1) }, (_, i) => hole(mix(...u, (i % (nu + 1)) / nu), mix(...v, (i / (nu + 1) | 0) / nv)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = mix(...u, i / nu), b = mix(...u, (i + 1) / nu), c = mix(...v, j / nv), d = mix(...v, (j + 1) / nv), w = nu + 1, f = hole ? [F[j * w + i], F[j * w + i + 1], F[(j + 1) * w + i + 1], F[(j + 1) * w + i]] : null, cell = [[a, c], [b, c], [b, d], [a, d]].map((p, n) => [...p, f ? f[n] : 1]);
    if (!f || f.every(x => x >= 0)) { body.push(cell); continue; } if (f.every(x => x < 0)) { glass.push(cell); continue; }
    const q = cut(cell, 1), h = cut(cell, -1); if (q.length > 2) { body.push(q); for (let n = 0; n < q.length; n++) { const e = q[(n + 1) % q.length]; if (q[n][2] && e[2]) edges.push([q[n], e]); } } if (h.length > 2) glass.push(h);
  }
  k.keep(() => {
    if (out) { k.mat(...out); for (const q of body) { const e = q.map(p => at(p[0], p[1])); draw(e.map(p => p.o), 1, e.map(p => p.n), tone && e.map(p => p.c)); } }
    if (inn) { k.mat(...inn); for (const q of body) { const e = q.map(p => at(p[0], p[1])); draw(e.map(p => p.i), -1, e.map(p => p.r), tone && !t && e.map(p => p.c)); } }
    if (t && rim) { k.mat(...rim); for (const [p, q] of edges) { const a = at(p[0], p[1]), b = at(q[0], q[1]), f = [a.o, a.i, b.i, b.o]; k.face(turn ? f.reverse() : f); } }
    if (pane) { k.mat(...pane); for (const q of glass) { const e = q.map(p => at(p[0], p[1])); draw(e.map(p => p.m), 1, e.map(p => p.n)); } }
  }); return k;
}
// A field of cells, n around and m up, every other row moved by half: honeycomb, sea skeletons, seed heads. r is the size of a hole (.5 touches the next one).
export const comb = (n, m, r = .4, { u = [0, 1], v = [0, 1] } = {}) => (a, b) => { const U = (a - u[0]) / (u[1] - u[0]) * n, V = (b - v[0]) / (v[1] - v[0]) * m; let d = 9; for (let j = Math.max(0, Math.floor(V) - 1); j <= Math.min(m - 1, Math.floor(V) + 1); j++) { const o = j % 2 / 2 + .5, x = U - o; d = Math.min(d, Math.hypot(x - Math.round(x), (V - j - .5) * .9)); } return d - (typeof r === 'function' ? r(b) : r); };

// ---------- plans without corners ----------
// Distance from the middle to the wall in direction a (0 looks at the front, +z). lobes: how far it swells, how many times.
export const plan = (a, b, lobes = 0, n = 3, ph = 0) => q => { const s = Math.sin(q) / a, c = Math.cos(q) / b; return (1 + lobes * Math.cos(q * n + ph)) / Math.sqrt(s * s + c * c); };
// A dome over such a plan. up: how steep the wall starts (small is steep). Below v = 0 it goes into the ground. at(y) gives the v of a height.
export const dome = (rad, h, up = .42, top = .92) => { const Q = v => v < 0 ? v * PI * .75 : (1 - (1 - Math.min(1, v)) ** 1.5) * PI / 2, P = (u, v) => { const q = Q(v), a = u * TAU, r = rad(a) * Math.max(0, Math.cos(q)) ** up; return [Math.sin(a) * r, h * Math.sign(v) * Math.abs(Math.sin(q)) ** top, Math.cos(a) * r]; }; P.at = y => 1 - (1 - Math.asin(clamp(y / h) ** (1 / top)) / (PI / 2)) ** (1 / 1.5); P.eye = f => 1 - (1 - Math.acos(f ** (1 / up)) / (PI / 2)) ** (1 / 1.5); return P; };
// Solid blocks around the foot of such a wall, open where gap(angle) says so.
export function ringSolid(k, rad, h, { n = 40, t = .5, gap = () => false, light = true, out = 1.01 } = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; if (gap((a + b) / 2 > PI ? (a + b) / 2 - TAU : (a + b) / 2)) continue; const R = (q, d) => { const r = rad(q) * out - d; return [Math.sin(q) * r, Math.cos(q) * r]; }; k.solidPoly([R(a, 0), R(b, 0), R(b, t), R(a, t)], h, { light }); } return k; }

// ---------- a home you can enter ----------
// Takes the place of the boxy shell in js/home.js: same settings for place, view and furniture, other walls.
// a, b: half width and half depth. door: { w, h }. wins: { at (angle from the front), y, w, h }. eye: radius of the opening in the roof.
export function podHome(k, o) {
  const { id, x, z, ry = 0, a = 7, b = 6, h = 4.6, lobes = .03, n = 3, ph = 0, t = .26, out = ['living', '#d9a07a'], tone = null, inn = ['nacre', '#f6eadb'], rim = ['smooth', '#f3e6cf'], floor = ['wood', '#c9a274'], door = {}, wins = [], eye = 0, pane = ['resin', '#ffe2b0'], color = '#d8c4a0', light = 1.2, facade = null, furnish = null } = o, D = { w: 1.7, h: 2.7, ...door };
  const rad = plan(a, b, lobes, n, ph), front = rad(0), P = dome(rad, h), up = eye ? P.eye(eye / Math.min(a, b)) : 1;
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), px = (a + 1.4) * c + (b + 1.4) * s, pz = (a + 1.4) * s + (b + 1.4) * c, mx = x - Math.sin(ry) * front, mz = z - Math.cos(ry) * front; (k.plots ??= []).push([mx - px, mz - pz, mx + px, mz + pz]); (k.keepOut ??= []).push([mx - px - 2 + 2 * Math.min(0, Math.sin(ry)), mz - pz - 2 + 2 * Math.min(0, Math.cos(ry)), mx + px + 2, mz + pz + 2]);
  const turn = q => q > PI ? q - TAU : q, egg = (q, y, at, y0, w, H) => { const d = turn((q - at + TAU * 2) % TAU) * Math.min(a, b), e = (y - y0) / (H / 2); return Math.hypot(d / (w / 2 * (1 - .13 * clamp(e, -1, 1))), e) - 1; };
  const hole = (u, v) => { const q = u * TAU, y = P(u, v)[1]; let f = egg(q, y, 0, D.h * .36, D.w, D.h * 1.28); for (const w of wins) f = Math.min(f, egg(q, y, w.at, w.y, w.w, w.h)); return f; };
  k.inside = true; k.zone(id); k.at(x, 0, z, ry, () => { k.at(0, 0, -front, 0, () => {
    const shell = (H, pane) => skin(k, P, 120, 30, { v: [-.06, up], t, hole: H, out, inn, rim, tone, pane });
    // the door stands open, so only the windows get a pane
    shell(hole, null); skin(k, P, 100, 26, { v: [-.06, up], t, hole: (u, v) => { const q = u * TAU, y = P(u, v)[1]; let f = 9; for (const w of wins) f = Math.min(f, egg(q, y, w.at, w.y, w.w, w.h)); return f; }, inn: null, rim: null, pane });
    // glowing seams around the openings, and a collar around the eye of the roof
    k.keep(() => { k.mat('neon', '#1fbd88'); const seam = (at, y0, w, H, a0 = 0, a1 = TAU) => k.tube(Array.from({ length: 41 }, (_, i) => { const e = a0 + (a1 - a0) * i / 40, y = y0 + Math.cos(e) * H / 2 * 1.05, q = at + Math.sin(e) * w / 2 * 1.06 * (1 - .13 * Math.cos(e)) / Math.min(a, b), p = P(q / TAU, P.at(y)); return [p[0] * 1.004, p[1], p[2] * 1.004]; }), .028, 6); for (const w of wins) seam(w.at, w.y, w.w, w.h); seam(0, D.h * .36, D.w, D.h * 1.28, -2.2, 2.2);
      if (eye) { const y = P(0, up)[1]; k.mat(...rim).tube(Array.from({ length: 41 }, (_, i) => { const p = P(i / 40, up); return [p[0], y, p[2]]; }), .16, 8); } });
    k.keep(() => { k.mat(...floor); for (let i = 0; i < 48; i++) { const p = [i, i + 1].map(j => { const q = j / 48 * TAU, r = rad(q) - .05; return [Math.sin(q) * r, FLOOR, Math.cos(q) * r]; }); k.face([[0, FLOOR, 0], p[0], p[1]]); } k.mat(...rim).box(-D.w / 2, -.2, front - .7, D.w / 2, .1, front + .45); });
    ringSolid(k, rad, h * .85, { t: .58, gap: q => Math.abs(q) * front < D.w / 2 + .12 }); k.cover(-a, -b, a, b, h * .72, h + .3);
    k.roomDome(0, 0, a, -.1, h * .72, h + .5, color, light); const R = k.rooms.at(-1), g = 1.015 + lobes; R.hx = (a * c + b * s) * g; R.hz = (a * s + b * c) * g;
    facade?.(k, { a, b, h, rad, front }); const seats = k.seats.length; k.homeId = id; furnish?.(k, { a, b, h, rad, front }); k.homeId = null; k.seats.length = seats;
  }); }); k.zone('main'); k.inside = false;
}
// A place along the inside of a round wall: d metres in from it, facing the middle.
export const along = (rad, q, d = .6) => { const r = rad(q) - d; return [Math.sin(q) * r, Math.cos(q) * r, q + PI]; };

// ---------- plants made of building material ----------
// A leaf or petal from the origin. bend(v) gives [out, up] along its length, w its half width, cup how much its edges rise.
export function blade(k, { l = 4, w = 1, bend = v => [v * l * .8, Math.sin(v * PI * .6) * l * .4], wide = v => Math.sin(PI * clamp(v * .93 + .05) ** .75) ** .8, cup = .25, curl = 0, nu = 8, nv = 12, mat = ['petal', '#f0c0a0'], tone = null, t = 0, vein = null, vr = .04, hole = null, pane = null } = {}) {
  const P = (u, v) => { const [r, y] = bend(v), W = w * wide(v); return [u * W, y + cup * W * u * u - curl * W * Math.abs(u) ** 3, r]; };
  skin(k, P, nu, nv, { u: [-1, 1], out: mat, inn: mat, tone, t, hole, pane, turn: true });
  if (vein) k.keep(() => { k.mat(...vein); const V = (u, v) => { const p = P(u, v); return [p[0], p[1] + vr * .4, p[2]]; }; k.tube(Array.from({ length: nv + 1 }, (_, i) => V(0, i / nv)), vr, 6, vr * .3); for (let i = 1; i < 7; i++) for (const s of [1, -1]) { const v0 = i / 8; k.tube(Array.from({ length: 5 }, (_, j) => V(s * j / 4 * .92, Math.min(.98, v0 + j / 4 * .16))), vr * .5, 4, vr * .15); } });
  return P;
}
export function flower(k, n, o, a0 = 0) { for (let i = 0; i < n; i++) k.at(0, 0, 0, a0 + i / n * TAU, () => blade(k, typeof o === 'function' ? o(i) : o)); return k; }
// A trunk that divides until it carries something. top(x, z) is the height it has to reach.
export function trunk(k, x, z, top, { r = .5, spread = 6, n = 6, fork = .5, mat = ['bark', '#b08a64'], glow = null, twigs = 2, solid = true } = {}) {
  const Y = top(x, z), f = Y * fork; k.keep(() => { k.mat(...mat); k.at(x, 0, z, 0, () => { k.shell([[r * 2.4, -.3], [r * 1.7, .12], [r * 1.15, .9], [r * .88, f * .6], [r * 1.05, f]], { n: 14, flute: .06 }); }); for (let i = 0; i < n; i++) { const a = i / n * TAU + x, R = spread * (i % 2 ? 1 : .72), X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R, m = [x + Math.sin(a) * R * .4, f + (Y - f) * .55, z + Math.cos(a) * R * .4]; k.tube([[x, f - .4, z], [x + Math.sin(a) * R * .13, f + (Y - f) * .22, z + Math.cos(a) * R * .13], m, [x + Math.sin(a) * R * .74, f + (Y - f) * .82, z + Math.cos(a) * R * .74], [X, top(X, Z), Z]], r * .52, 7, r * .2); for (let j = 0; j < twigs; j++) { const b = a + (j ? 1 : -1) * .42, S = R * .95, X1 = x + Math.sin(b) * S, Z1 = z + Math.cos(b) * S; k.tube([m, [(m[0] + X1) / 2, (m[1] + top(X1, Z1)) / 2 + .3, (m[2] + Z1) / 2], [X1, top(X1, Z1), Z1]], r * .26, 6, r * .12); } }
    if (glow) { k.mat(...glow); for (let i = 0; i < 3; i++) k.tube(Array.from({ length: 13 }, (_, j) => { const a = i * 2.1 + j * .3, q = r * (1.22 - .28 * Math.min(1, j / 5)); return [x + Math.sin(a) * q, .3 + j / 12 * (f - .3), z + Math.cos(a) * q]; }), .035, 5); } }); if (solid) k.post(x, z, r * 1.5, Y); return k;
}
// Rounded rooms that melt together, with moss where the rain falls. shape(clay) sets out the rooms and pushes the windows in.
export function pebbles(k, shape, { cell = .42, melt = 1.3, wall = ['living', '#e6cfae'], moss = ['hedge', '#8fae52'], line = .7 } = {}) {
  const c = new Clay(cell, melt); shape(c); k.keep(() => c.draw({ face: (p, n) => { const y = n.reduce((s, e) => s + e[1], 0) / n.length, [x, h, z] = p[0], creep = Math.sin(x * 1.3 + h) * .07 + Math.sin(z * 1.7 - x * .6) * .07; if (h < -.4) return; k.mat(...(y > line + creep ? moss : wall)); k.face(p, n); } })); return k;
}
// A snail shell lying on the ground, r the radius of its mouth. The mouth is at [2.25 r, 0] and opens toward +z.
export function snail(k, r, { turns = 2.6, grow = 2.6, rise = .32, tone, mat = ['living', '#ffffff'], n = 22 } = {}) {
  const end = turns * TAU, R = q => r * grow ** ((q - end) / TAU), K = (grow + 1) / (grow - 1), C = q => { const e = q - end, d = R(q) * K; return [Math.cos(e) * d, R(q) * .72 - e / TAU * r * rise * 1.6, Math.sin(e) * d, e]; };
  const P = (u, v) => { const q = u * end, [x, y, z, e] = C(q), a = v * TAU, f = R(q) * (1 + .018 * Math.cos(q * 26)), o = Math.cos(a) * f; return [x + Math.cos(e) * o, Math.max(-.3, y + Math.sin(a) * f * .95), z + Math.sin(e) * o]; };
  skin(k, P, Math.round(turns * 24), n, { u: [.1, 1], t: .22, out: mat, inn: ['nacre', '#f4e2d4'], rim: ['nacre', '#fff2e2'], tone, turn: true }); return { C, R, end };
}

// ---------- paths ----------
// A smooth line through points on the ground.
export function winding(pts, closed = false, step = 2) { const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], out = []; for (let i = 0; i < (closed ? n : n - 1); i++) { const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < m; j++) { const t = j / m; out.push([0, 1].map(c => .5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t ** 3))); } } out.push(closed ? out[0] : pts[n - 1]); return out; }
// Footpaths that run into each other. Each is { pts, w, closed }. A thin line of light follows both edges and stops where paths meet.
export function paths(k, list, { mat = ['render', '#e2cda6'], glow = ['neon', '#1fbd88'] } = {}) {
  const L = list.map(p => ({ ...p, line: winding(p.pts, p.closed) })), side = (line, i, d, closed) => { const n = line.length - 1, a = line[i ? i - 1 : closed ? n - 1 : 0], b = line[i < n ? i + 1 : closed ? 1 : n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [line[i][0] - (b[1] - a[1]) / l * d, line[i][1] + (b[0] - a[0]) / l * d]; };
  const inOther = (q, me) => L.some(p => p !== me && p.line.some((e, i) => i && Math.hypot((e[0] + p.line[i - 1][0]) / 2 - q[0], (e[1] + p.line[i - 1][1]) / 2 - q[1]) < p.w / 2 + .3));
  L.forEach((p, m) => { const y = .035 + m * .003, n = p.line.length - 1, E = d => p.line.map((_, i) => side(p.line, i, d, p.closed)), A = E(p.w / 2), B = E(-p.w / 2); k.mat(...mat); for (let i = 0; i < n; i++) k.face([[A[i][0], y, A[i][1]], [A[i + 1][0], y, A[i + 1][1]], [B[i + 1][0], y, B[i + 1][1]], [B[i][0], y, B[i][1]]]); if (!p.closed) for (const [i, s] of [[0, 1], [n, -1]]) { const c = p.line[i], a0 = Math.atan2(A[i][0] - c[0], A[i][1] - c[1]); for (let j = 0; j < 8; j++) { const q = [j, j + 1].map(e => a0 + s * e / 8 * PI).map(e => [c[0] + Math.sin(e) * p.w / 2, y, c[1] + Math.cos(e) * p.w / 2]); k.face(s > 0 ? [[c[0], y, c[1]], ...q] : [[c[0], y, c[1]], ...q.reverse()]); } }
    k.mat(...glow); for (const e of [A, B]) for (let i = 0; i < n; i++) if (!inOther(e[i], p) && !inOther(e[i + 1], p)) { const dx = e[i + 1][0] - e[i][0], dz = e[i + 1][1] - e[i][1], l = Math.hypot(dx, dz) || 1, a = dz / l * .035, b = -dx / l * .035, Y = .06; const f = [[e[i][0] - a, Y, e[i][1] - b], [e[i + 1][0] - a, Y, e[i + 1][1] - b], [e[i + 1][0] + a, Y, e[i + 1][1] + b], [e[i][0] + a, Y, e[i][1] + b]]; k.face(f); } }); return L;
}
// True within m metres of one of those paths.
export const onPath = (list, m = 1) => (x, z) => list.some(p => p.line.some(e => Math.hypot(e[0] - x, e[1] - z) < p.w / 2 + m + 1));
// A bridge of living roots along x, from x0 to x1, over water that lies between them.
export function rootBridge(k, x0, x1, z, { w = 3, rise = 1.3, mat = ['bark', '#a5825e'] } = {}) {
  const n = 14, X = t => mix(x0, x1, t), Y = t => .06 + rise * Math.sin(clamp(t) * PI) ** 1.2, Z = t => z + Math.sin(t * PI * 2) * .0; k.keep(() => {
    k.mat('wood', '#c9a274'); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; k.face([[X(a), Y(a), z + w / 2], [X(b), Y(b), z + w / 2], [X(b), Y(b), z - w / 2], [X(a), Y(a), z - w / 2]]); k.face([[X(a), Y(a) - .25, z - w / 2], [X(b), Y(b) - .25, z - w / 2], [X(b), Y(b) - .25, z + w / 2], [X(a), Y(a) - .25, z + w / 2]]); k.addFloor({ poly: [[X(a) - .02, z - w / 2, Y(a)], [X(b) + .02, z - w / 2, Y(b)], [X(b) + .02, z + w / 2, Y(b)], [X(a) - .02, z + w / 2, Y(a)]] }); }
    for (const s of [1, -1]) { k.mat(...mat); for (let q = 0; q < 5; q++) k.tube(Array.from({ length: 29 }, (_, i) => { const t = i / 28, e = Math.sin(t * PI) ** .5; return [X(t * 1.06 - .03), Y(t) - .15 + q * .27 * e + Math.sin(t * 19 + q * 2.1) * .13 * e, z + s * (w / 2 + .1 + Math.cos(t * 17 + q * 1.7) * .12)]; }), .1 - q * .012, 6, .08 - q * .01); for (let i = 1; i < 12; i++) { const t = i / 12; k.tube([[X(t), Y(t) - .2, z + s * (w / 2 + .1)], [X(t + .015), Y(t) + .55, z + s * (w / 2 + .18)], [X(t - .01), Y(t) + 1.05 * Math.sin(t * PI) ** .4, z + s * (w / 2 + .1)]], .035, 5); } k.mat('neon', '#1fbd88').tube(Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [X(t), Y(t) + .05, z + s * (w / 2 - .06)]; }), .025, 5); k.solid(x0 + 1, z + s * (w / 2 + .14) - .12, x1 - 1, z + s * (w / 2 + .14) + .12, rise + 1.1, { light: false }); }
    k.mat(...mat); for (const e of [x0, x1]) for (const s of [1, -1]) k.tube([[e, -.4, z + s * (w / 2 + .3)], [e + (e === x0 ? .4 : -.4), .6, z + s * (w / 2 + .2)], [e + (e === x0 ? 1.6 : -1.6), 1.2, z + s * (w / 2 + .1)]], .17, 7, .08); }); return k;
}
