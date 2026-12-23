// Tools for the large public buildings and the avenues that lead to them. Used by the files in js/grand.
import { column, entablature, pediment, figure, windows, ellipse, pave, shape, rect, TAU } from './parts.js';

// Claims a plot for a building: its own mesh group (so it is skipped when out of view) and a rectangle that trees stay out of.
// w and d are the full size of the plot. The front faces +z before turning by ry.
export function site(k, id, x, z, ry, w, d, fn) {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), a = (w * c + d * s) / 2, b = (w * s + d * c) / 2; (k.keepOut ??= []).push([x - a, z - b, x + a, z + b]);
  k.zone(id); k.at(x, 0, z, ry, fn); return k.zone('main');
}
// Paves the roads of a district and lines both sides with things from `items`, wherever there is room.
export function avenue(k, [x0, z0, x1, z1, w = 9], { mat = 'paving', tint = '#d8c8a8', edge = null, items = [], step = 11, off = 1.2 }, free) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0); k.at(x0, 0, z0, ry, () => { pave(k, -w / 2, 0, w / 2, L, mat, tint, .55); if (edge) for (const s of [1, -1]) pave(k, s * w / 2 - .35, 0, s * w / 2 + .35, L, edge[0], edge[1], .8); });
  if (!items.length) return; const n = Math.floor(L / step), sn = Math.sin(ry), cs = Math.cos(ry); for (let i = 0; i < n; i++) for (const s of [1, -1]) { const t = (i + .5) * L / n, o = s * (w / 2 + off), x = x0 + sn * t + cs * o, z = z0 + cs * t - sn * o; if (free(x, z)) k.put(items[i % items.length], x, 0, z, ry - s * Math.PI / 2); }
}
// Puts named things at [x, z, turn] wherever nothing stands in the way.
export const dress = (k, free, name, list, o) => { for (const [x, z, ry = 0] of list) if (free(x, z)) k.put(name, x, 0, z, ry, o); };
const FACES = (x0, z0, x1, z1) => ({ f: [(x0 + x1) / 2, z1, 0, (x1 - x0) / 2], b: [(x0 + x1) / 2, z0, Math.PI, (x1 - x0) / 2], r: [x1, (z0 + z1) / 2, Math.PI / 2, (z1 - z0) / 2], l: [x0, (z0 + z1) / 2, -Math.PI / 2, (z1 - z0) / 2] });
// Calls fn(half length, side) once for each wall of a box, facing out along +z.
export const faces = (k, x0, z0, x1, z1, sides, fn) => { const F = FACES(x0, z0, x1, z1); for (const s of sides) k.at(F[s][0], 0, F[s][1], F[s][2], () => fn(F[s][3], s)); return k; };
// A palace-like block built up level by level. Each level: { h, mat, tint, win, wy, order, r, pil, skip }.
// order sets half columns between the windows, pil flat strips. Returns the height of the top.
export function block(k, x0, z0, x1, z1, levels, { bay = 4, y = 0, trim = ['smooth', '#eadfc8'], cornice = .7, sides = 'fblr', balustrade = 0, statues = 0, roof = null, rh = 4, rtint = '#c08a68', rmat = 'roof', solid = true, dent = 0 } = {}) {
  const base = y; levels.forEach((l, i) => {
    k.mat(l.mat ?? 'smooth', l.tint ?? '#e8dcc4').box(x0, i ? y : y - .4, z0, x1, y + l.h, z1, i < levels.length - 1 ? 'dt' : 'd');
    faces(k, x0, z0, x1, z1, sides, (a, side) => { const n = Math.max(1, Math.round(a * 2 / bay)), s = a * 2 / n; if (l.win) windows(k, l.win, -a, a, 0, y + (l.wy ?? .9), l.h, 1, bay, { skip: l.skip ? c => l.skip(c, n, side) : null, tint: l.wtint });
      k.mat(...(l.ptrim ?? trim)); const top = l.h - .35; if (l.order) for (let c = 0; c <= n; c++) if (!l.skipCol?.(c, n, side)) column(k, l.order, -a + s * c, (l.r ?? .4) * .75, y, top, l.r ?? .4, { solid: false, flute: l.flute ?? 0 }); if (l.pil) for (let c = 0; c <= n; c++) { const w = l.pil; k.box(-a + s * c - w / 2, y, 0, -a + s * c + w / 2, y + top, w * .35, 'b'); k.box(-a + s * c - w * .65, y + top - w * .5, 0, -a + s * c + w * .65, y + top, w * .55, 'b'); k.box(-a + s * c - w * .65, y, 0, -a + s * c + w * .65, y + w * .5, w * .5, 'b'); } });
    const o = l.order ? (l.r ?? .4) * 1.9 : l.pil ? l.pil * .5 : .14; k.mat(...trim).bands(x0, z0, x1, z1, i < levels.length - 1 ? [[o, y + l.h - .35, y + l.h - .12], [o + .2, y + l.h - .12, y + l.h + .06]] : [[o, y + l.h - .35, y + l.h], [o + cornice * .45, y + l.h, y + l.h + .2], [o + cornice, y + l.h + .2, y + l.h + .5]]); y += l.h;
  }); const top = y + .5;
  if (balustrade || statues) faces(k, x0, z0, x1, z1, sides, a => { k.mat(...trim); const n = Math.max(1, Math.round(a * 2 / bay)), s = a * 2 / n; if (balustrade) { for (let c = 0; c < n; c++) k.balustrade(-a + s * c + .3, -a + s * (c + 1) - .3, top, -.3, balustrade, .22); for (let c = 0; c <= n; c++) k.box(-a + s * c - .3, top, -.55, -a + s * c + .3, top + balustrade + .1, 0); } if (statues) for (let c = 0; c <= n; c++) figure(k, -a + s * c, top + balustrade, -.28, statues, 0); });
  if (roof === 'hip') k.mat(rmat, rtint).hip(x0, z0, x1, z1, top - .05, rh, .1); else if (roof === 'flat') { k.mat(...trim).box(x0 + .3, top, z0 + .3, x1 - .3, top + .1, z1 - .3, 'd'); } else if (roof === 'mansard') { k.mat(rmat, rtint).hip(x0, z0, x1, z1, top - .05, rh, .1, rh * .4); }
  if (solid) k.solid(x0, z0, x1, z1, top + (roof === 'hip' ? rh * .5 : .6), base > 1 ? { y0: base } : {}); return top;
}
// A row of free columns with entablature and pediment. The wall is at z = 0, the columns stand d in front of it.
export function portico(k, w, d, n, order, y, h, r, { eh = h * .2, ph = w * .17, sculpt = 7, field = null, dent = .7, steps = 5, rise = .3, roof = ['roof', '#c08a68'], back = 0, flute = null, wide = 2 } = {}) {
  const c = k.c, m = k.mName; for (let i = 0; i < steps; i++) { const o = (steps - 1 - i) * .42, Y = y - rise * (steps - 1 - i); k.slab(-w / 2 - .6 - o, -back, w / 2 + .6 + o, d + r * 2 + o, Y, Math.max(0, Y - rise)); }
  for (let i = 0; i < n; i++) column(k, order, -w / 2 + r * 1.4 + (w - r * 2.8) * i / (n - 1), d, y, h, r, { flute }); for (let q = 1; q < wide; q++) for (const s of [1, -1]) column(k, order, s * (w / 2 - r * 1.4), d * (1 - q / wide), y, h, r, { flute });
  entablature(k, -w / 2, -back, w / 2, d + r * 1.1, y + h, eh, { dent }); if (ph) { pediment(k, w, y + h + eh, ph, -back, d + r * 1.1, { sculpt, field }); k.mat(...roof).gable(-w / 2, -back, w / 2, d + r, y + h + eh + .12, ph, { over: .1, alongX: false }); } k.mName = m; k.c = c; k.b = null; k.cover(-w / 2, 0, w / 2, d + r, y + h, y + h + eh + ph * .6); return y + h + eh + ph;
}
// The outline of a racecourse: two straights of length 2L joined by a half circle at one end or both. Grows by o.
export const track = (L, W, { both = false, n = 14 } = {}) => o => { const R = W + o, arc = (c, a0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * Math.PI; return [c + Math.sin(a) * R, Math.cos(a) * R]; }), S = (z, d) => Array.from({ length: 8 }, (_, i) => [d * (-L + i * L / 4), z]); const p = [...S(R, 1), ...arc(L, 0), ...S(-R, -1).slice(1)]; return both ? [...p, ...arc(-L, Math.PI)] : [...p, [-L, -R]]; };
export const oval = (a, b, a0 = 0, a1 = TAU, n = 56) => o => ellipse(0, 0, a + o, b + o, a0, a1, n);
// Arches along a curved line (points running as in `oval`): n equal bays, modelled once.
export function ring(k, name, line, n, y, h, { w = .62, t = 1.2, type = 'round', spring = .5, order = null, r = .35, foot = 0, inner = true, trim = null, cornice = .5, skip = null, solid = false } = {}) {
  const P = line, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L.at(-1), s = T / n; let j = 0; const at = l => { while (j < L.length - 2 && L[j + 1] < l) j++; const u = (l - L[j]) / (L[j + 1] - L[j]); return [P[j][0] + (P[j + 1][0] - P[j][0]) * u, P[j][1] + (P[j + 1][1] - P[j][1]) * u]; };
  const m = k.mName, c = '#' + k.c.getHexString(); k.def(name, k => { k.mat(m, c).extrude(rect(-s / 2 - .02, -foot, s / 2 + .02, h), [shape(type, 0, s * w, -foot + .001, h * spring)], -t, 0, { back: inner }); if (trim) k.mat(...trim); if (order) column(k, order, -s / 2, r * .7, 0, h - .3, r, { solid: false, flute: 0 }); k.box(-s / 2 - .02, h - .32, 0, s / 2 + .02, h - .1, cornice * .6, 'b'); k.box(-s / 2 - .02, h - .1, 0, s / 2 + .02, h + .12, cornice, 'b'); });
  let p = at(0); for (let i = 0; i < n; i++) { const q = at(Math.min(T, (i + 1) * s)), X = (p[0] + q[0]) / 2, Z = (p[1] + q[1]) / 2, ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); if (!skip?.(i)) { k.put(name, X, y, Z, ry); if (solid) k.at(X, 0, Z, ry, () => { const g = s * (1 - w) / 2; for (const e of [-1, 1]) k.solid(e < 0 ? -s / 2 : s / 2 - g, -t, e < 0 ? -s / 2 + g : s / 2, 0, y + h, { light: false }); }); } p = q; } return k;
}
// Rows of seats that step up and outward from a curved line. path(o) gives the line moved out by o metres.
export function bowl(k, path, rows, { y0 = 1.2, run = .9, rise = .5, solid = true } = {}) {
  const n = path(0).length - 1, Y = i => y0 + i * rise, light = k.c, dark = k.c.clone().multiplyScalar(.74); for (let i = 0; i < rows; i++) { const P = path(i * run), Q = path((i + 1) * run), y = Y(i), b = i ? y - rise : -.2; for (let j = 0; j < n; j++) { const p = P[j], q = P[j + 1], u = Q[j], v = Q[j + 1]; k.c = dark; k.face([[q[0], b, q[1]], [p[0], b, p[1]], [p[0], y, p[1]], [q[0], y, q[1]]]); k.c = light; k.face([[p[0], y, p[1]], [u[0], y, u[1]], [v[0], y, v[1]], [q[0], y, q[1]]]); if (i % 3 === 1 && (j * 7 + i * 3) % 11 === 0) k.seat((p[0] * .4 + u[0] * .6), y - .45, (p[1] * .4 + u[1] * .6), Math.atan2(-(u[0] - p[0]), -(u[1] - p[1]))); }
    const e = Math.hypot(P[0][0] - P[n][0], P[0][1] - P[n][1]); if (e > 1) for (const m of [0, n]) { const f = [[P[m][0], -.2, P[m][1]], [Q[m][0], -.2, Q[m][1]], [Q[m][0], y, Q[m][1]], [P[m][0], y, P[m][1]]]; k.face(f); k.face([...f].reverse()); } }
  if (solid) { const P = path(0), Q = path(rows * run); for (let j = 0; j < n; j++) k.solidPoly([P[j], Q[j], Q[j + 1], P[j + 1]], Y(rows) * .7); } return Y(rows - 1);
}
// A straight ramp climbing toward -z: foot at z0, top at z1. It can be walked.
export function ramp(k, x0, x1, z0, z1, y0, y1, { curb = .5 } = {}) { k.face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]]); k.floor(x0, z1, x1, z0, y1, y0); for (const [a, b] of [[x0 - curb, x0], [x1, x1 + curb]]) { k.at(b, 0, 0, Math.PI / 2, () => k.extrude([[-z0, y0 - .3], [-z1, y0 - .3], [-z1, y1 + .6], [-z0, y0 + .6]], [], -curb, 0, { back: true })); k.solid(a, z1, b, z0, y1 + .6, { light: false }); } return k; }
// A drum: a round wall with windows or columns, for under a dome.
export function drum(k, r, y0, y1, { n = 12, win = null, wy = 1, order = null, cr = .4, out = 1.2, cornice = .6, seg = 40, trim = null, inside = null } = {}) {
  k.shell([[r, y0], [r, y1]], { n: seg }); if (inside) k.keep(() => k.mat(...inside).shell([[r - .5, y0], [r - .5, y1]], { n: seg, inside: true })); if (win) for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; k.put(win, Math.sin(a) * (r - .06), y0 + wy, Math.cos(a) * (r - .06), a); } if (trim) k.mat(...trim); if (order) for (let i = 0; i < n; i++) { const a = i / n * TAU; column(k, order, Math.sin(a) * (r + out), Math.cos(a) * (r + out), y0, y1 - y0 - .5, cr, { solid: false, flute: 0 }); }
  const o = order ? out + cr * 1.5 : .1; k.shell([[order ? r : r + o, y1 - .5], [r + o, y1 - .5], [r + o, y1 - .2], [r + o + cornice, y1 - .1], [r + o + cornice, y1 + .15], [r - .3, y1 + .2]], { n: seg }); return k;
}
// A rider on a plinth.
export function horseman(k, name, { mat = ['bronze', '#6f7f6a'], base = ['smooth', '#e0d5bf'], h = 3, s = 1.5, horse = true } = {}) {
  return k.def(name, k => { k.mat(...base).box(-1.1, 0, -2.1, 1.1, h, 2.1); k.box(-1.35, 0, -2.35, 1.35, .45, 2.35); k.box(-1.3, h - .3, -2.3, 1.3, h, 2.3); k.solid(-1.35, -2.35, 1.35, 2.35, h + 3); k.xf(0, h, 0, [0, 0, 0], () => { k.mat(...mat); k.ball(0, 1.15, 0, .34, .36, .82, 12, 8); k.tube([[0, 1.25, .6], [0, 1.65, .95], [0, 1.98, 1.1]], .21, 8, .14); k.ball(0, 1.96, 1.28, .12, .14, .3, 8, 6); k.tube([[0, 1.3, -.75], [0, 1.1, -1.05], [0, .6, -1.1]], .1, 6, .04); for (const [x, z, y] of [[.2, .55, 0], [-.2, .6, .35], [.2, -.55, 0], [-.2, -.6, 0]]) k.tube(y ? [[x, 1, z], [x, .75, z + .35], [x, .45, z + .2]] : [[x, 1, z], [x, .5, z + (z > 0 ? .04 : -.08)], [x, 0, z]], .11, 6, .065); k.shell([[.3, 1.35], [.24, 1.75], [.26, 2.05], [.1, 2.2]], { n: 10 }); k.ball(0, 2.36, .02, .12, .16, .14); for (const x of [1, -1]) k.tube([[x * .15, 1.45, .05], [x * .38, 1.2, .2], [x * .36, .8, .1]], .1, 6, .06); k.tube([[.24, 2, 0], [.45, 1.9, .3], [.42, 2.15, .6]], .06, 6); k.tube([[-.24, 2, 0], [-.3, 1.7, .25], [-.05, 1.62, .45]], .06, 6); }, s); });
}
// A tall honorific column with a figure on top.
export function honour(k, name, { h = 20, r = 1.1, mat = ['smooth', '#eadfc8'], order = 'tuscan', top = ['bronze', '#7d8a70'], base = 3.4, spiral = false } = {}) {
  return k.def(name, k => { k.mat(...mat).box(-r * 2.1, 0, -r * 2.1, r * 2.1, base, r * 2.1); k.box(-r * 2.6, 0, -r * 2.6, r * 2.6, .5, r * 2.6); k.box(-r * 2.4, base - .4, -r * 2.4, r * 2.4, base, r * 2.4); column(k, order, 0, 0, base, h, r, { solid: false, flute: spiral ? 0 : null }); if (spiral) k.tube(Array.from({ length: 141 }, (_, i) => { const a = i / 140 * TAU * 14, y = base + r * 1.3 + (h - r * 3) * i / 140; return [Math.sin(a) * r * .97, y, Math.cos(a) * r * .97]; }), r * .1, 4); k.mat(...top); figure(k, 0, base + h, 0, r * 3.4); k.solid(-r * 2.6, -r * 2.6, r * 2.6, r * 2.6, base + h); });
}
// Something small on a pedestal; fn draws it with the origin on top.
export const pedestal = (k, name, h, a, mat, fn, near = 160) => k.def(name, k => { k.mat(...mat).box(-a, 0, -a, a, h, a); k.box(-a * 1.18, 0, -a * 1.18, a * 1.18, h * .16, a * 1.18); k.box(-a * 1.15, h * .9, -a * 1.15, a * 1.15, h, a * 1.15); k.solid(-a * 1.18, -a * 1.18, a * 1.18, a * 1.18, h + 1, { light: false }); k.xf(0, h, 0, [0, 0, 0], () => fn(k)); }, near);
// A lion lying down with its head up, about 1.9 m long at s = 1, facing +z.
export const lion = (k, s = 1) => k.xf(0, 0, 0, [0, 0, 0], () => {
  k.ball(0, .36, -.15, .27, .32, .72, 12, 8); k.ball(0, .5, .32, .25, .36, .3, 10, 8); k.ball(0, .8, .5, .3, .34, .24, 12, 8); k.ball(0, .84, .62, .19, .2, .2, 10, 7); k.ball(0, .77, .8, .11, .1, .12, 8, 6);
  for (const x of [1, -1]) { k.ball(x * .26, .28, -.55, .16, .28, .32, 8, 6); k.ball(x * .3, .09, -.3, .08, .08, .28, 6, 5); k.tube([[x * .2, .3, .35], [x * .2, .1, .55], [x * .2, .08, 1]], .1, 7, .08); k.ball(x * .17, 1.02, .52, .06, .08, .04, 6, 5); }
  k.tube([[0, .3, -.8], [.3, .12, -.95], [.5, .1, -.6]], .05, 5);
}, s);
