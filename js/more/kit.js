// What the newer quarters share: rows of houses, a third house to enter, and small things that stand in a square.
import { terrace, pave, rect, shape, topOf } from '../parts.js';
export * from '../parts.js';
export { site, dress, pedestal, faces, block, portico, avenue, drum } from '../civic.js';
export { arch, foil, fret } from '../kit.js';
export * as F from '../furnish.js';
export { hang, exhibit } from '../home.js';
export { band, frames, pillar, line } from '../life/kit.js';
export { treeType } from '../nature.js';
export const PI = Math.PI;
// Houses along one side of a square around (cx, cz), facing into it. off: distance of the fronts from the middle, a to b: where the row starts and ends along that side.
export function row(k, side, cx, cz, off, a, b, gen = k.gen, o = { min: 8, max: 11, gap: .3 }) { const L = { n: [[cx + a, cz - off], [cx + b, cz - off]], s: [[cx + b, cz + off], [cx + a, cz + off]], w: [[cx - off, cz + b], [cx - off, cz + a]], e: [[cx + off, cz + a], [cx + off, cz + b]] }[side]; return terrace(k, ...L, gen, o); }
// A shell of a house like one that the style already has, set down somewhere else and furnished anew.
export const like = (base, o) => ({ ...base, id: 'home-c', facade: null, ...o });
// The ground of a quarter: a paved rectangle, or null outside it.
export const plaza = (x0, z0, x1, z1, mat, tint) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1 ? [mat, tint] : null;
// A spoked wheel in the x-y plane, middle at (x, y, z).
export function wheel(k, x, y, z, r, mat = ['wood', '#7a5636'], { spokes = 10, t = .08, hub = .12 } = {}) { k.keep(() => { k.mat(...mat); k.tube(Array.from({ length: 25 }, (_, i) => [x + Math.sin(i / 24 * PI * 2) * r, y + Math.cos(i / 24 * PI * 2) * r, z]), t / 2, 6); for (let i = 0; i < spokes; i++) { const a = i / spokes * PI * 2; k.tube([[x, y, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z]], t * .3, 5); } k.xf(x, y, z, [PI / 2, 0, 0], () => k.prism(10, hub, hub, -t, t)); }); }
// A cart with two wheels, loaded with sacks or barrels.
export function cart(k, name, { wood = ['wood', '#7f5a38'], load = '#cdb48a', r = .55, kind = 'sacks', solid = true } = {}) { return k.def(name, k => { k.mat(...wood).box(-.65, r + .1, -1.1, .65, r + .18, 1.1); for (const s of [1, -1]) { k.box(s * .65 - .03, r + .18, -1.1, s * .65 + .03, r + .55, 1.1); k.at(s * .78, 0, 0, PI / 2, () => wheel(k, 0, r, 0, r, wood, { spokes: 8, t: .1 })); k.tube([[s * .5, r + .14, 1], [s * .42, r - .05, 2.3]], .04, 6); } if (kind === 'sacks') { k.mat('cloth', load); for (const [x, z, y] of [[-.3, -.6, 0], [.3, -.55, 0], [0, .1, 0], [-.3, .6, 0], [.32, .55, 0], [0, -.25, .34]]) k.ball(x, r + .4 + y, z, .32, .24, .38, 9, 6); } else { k.mat('wood', load); for (const z of [-.65, 0, .65]) k.xf(0, r + .52, z, [0, 0, PI / 2], () => k.shell([[.24, -.55], [.31, 0], [.24, .55]], { n: 12 })); } if (solid) k.solid(-.85, -1.15, .85, 2.2, 1.2, { light: false }); }, 120); }
// A loom standing upright with a half-finished cloth.
export function loom(k, name, { wood = ['wood', '#7a5636'], cols = ['#a8452c', '#e6d3a4', '#2f5a84'], w = 1.6, h = 1.9 } = {}) { return k.def(name, k => { k.mat(...wood); for (const s of [1, -1]) { k.box(s * w / 2 - .05, 0, -.05, s * w / 2 + .05, h, .05); k.box(s * w / 2 - .05, 0, -.4, s * w / 2 + .05, .08, .4); } for (const y of [.25, h - .1]) k.xf(0, y, 0, [0, 0, PI / 2], () => k.prism(10, .05, .05, -w / 2, w / 2)); k.mat('cloth'); const n = 8, y0 = .28, y1 = h * .58; for (let i = 0; i < n; i++) k.tint(cols[i % cols.length]).box(-w / 2 + .12, y0 + (y1 - y0) * i / n, -.012, w / 2 - .12, y0 + (y1 - y0) * (i + 1) / n, .012); k.mat('matte', '#efe6d0'); for (let i = 0; i < 26; i++) k.box(-w / 2 + .13 + i * (w - .26) / 25 - .004, y1, -.004, -w / 2 + .13 + i * (w - .26) / 25 + .004, h - .12, .004); k.solid(-w / 2 - .1, -.4, w / 2 + .1, .4, h, { light: false }); }, 120); }
// A flat outline of an open doorway-like hole that reaches the ground.
export const opening = (type, x, w, h) => shape(type, x, w, 0, h - (type === 'flat' ? 0 : topOf(shape(type, 0, w, 0, 0))));
export { pave, rect, shape };
const SIDES = (x0, z0, x1, z1) => ({ f: [0, z1, 0], b: [0, z0, PI], r: [x1, 0, PI / 2], l: [x0, 0, -PI / 2] });
// Glass in the openings of a hall (see js/parts.js): the same list of openings, those with a sill get panes. gothic: number of lights for traced windows.
export function panes(k, x0, z0, x1, z1, y0, open, { mat = ['clear', '#dfe9e6'], bars = ['iron', '#2c2826'], nx = 2, ny = 3, bar = .05, gothic = 0, z = -.3 } = {}) {
  const S = SIDES(x0, z0, x1, z1); k.keep(() => { for (const [q, list] of Object.entries(open)) k.at(...[S[q][0], 0, S[q][1], S[q][2]], () => { for (const [c, w, h, type = 'flat', sill = 0] of list) { if (!sill) continue; const rise = type === 'flat' ? 0 : topOf(shape(type, 0, w, 0, 0)), a = y0 + sill, sp = y0 + h - rise; if (gothic) { k.mat(...bars); k.window(c, w, a, sp, .95, gothic, z + .1, .12); continue; }
    k.mat(...mat).face(shape(type, c, w, a, sp).map(p => [p[0], p[1], z])); k.mat(...bars); for (let i = 1; i < nx; i++) { const u = w * i / nx - w / 2, t = rise * (1 - Math.abs(2 * u / w) ** 2); k.box(c + u - bar / 2, a, z - .03, c + u + bar / 2, sp + t, z + .03); } for (let j = 1; j <= ny - (rise ? 0 : 1); j++) k.box(c - w / 2, a + (sp - a) * j / ny - bar / 2, z - .03, c + w / 2, a + (sp - a) * j / ny + bar / 2, z + .03); } }); });
}
// Lozenges in several colours laid over a roof slope: from the eaves (y0, z0) to the ridge (y1, z1), x from x0 to x1.
export function lozenges(k, x0, x1, y0, z0, y1, z1, cols, { nx = 16, ny = 4, mat = 'roof' } = {}) { const L = Math.hypot(y1 - y0, z1 - z0), s = Math.sign(z0 - z1) || 1, ny1 = Math.abs(z1 - z0) / L * .05, nz1 = s * Math.abs(y1 - y0) / L * .05, P = (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v + ny1, z0 + (z1 - z0) * v + nz1]; k.keep(() => { k.mat(mat); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let r = 0; r < 3; r++) { const q = .5 - r * .16, u = (i + .5) / nx, v = (j + .5) / ny, a = q / nx, b = q / ny, e = r * .012, f = [[u, v - b], [u + a, v], [u, v + b], [u - a, v]].map(([m, n]) => { const p = P(m, n); return [p[0], p[1] + e, p[2] + e * s]; }); k.tint(cols[(r + (i + j) % 2) % cols.length]).face(s > 0 ? f : f.reverse()); } }); }
// Flat faces looking up or down, for floors and ceilings.
export const up = (k, x0, z0, x1, z1, y) => k.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
export const down = (k, x0, z0, x1, z1, y) => k.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
