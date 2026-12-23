// What every life file needs: furniture, pictures, famous objects, and a few things for walls.
import { FLOOR } from '../furnish.js';
export * from '../furnish.js';
export { hang, exhibit } from '../home.js';
export * as S from '../sculpt.js';
export const PI = Math.PI, TAU = PI * 2;
// A painted band around the inside of a room. sides: l, r, b, f
export function band(k, b, y0, y1, mat, { sides = 'lrb', d = .012, x0 = b.L, x1 = b.R } = {}) { k.mat(...mat); if (sides.includes('b')) k.box(x0, y0, b.B, x1, y1, b.B + d); if (sides.includes('f')) k.box(x0, y0, b.F - d, x1, y1, b.F); if (sides.includes('l')) k.box(x0, y0, b.B, x0 + d, y1, b.F); if (sides.includes('r')) k.box(x1 - d, y0, b.B, x1, y1, b.F); }
// Panels drawn on a wall: n frames between x0 and x1, on the wall at z facing +z (turn with k.at).
export function frames(k, x0, x1, n, y0, y1, z, mat, t = .05, gap = .18) { k.mat(...mat); const s = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + s * i + gap / 2, c = x0 + s * (i + 1) - gap / 2; k.box(a, y0, z, c, y0 + t, z + .03); k.box(a, y1 - t, z, c, y1, z + .03); k.box(a, y0, z, a + t, y1, z + .03); k.box(c - t, y0, z, c, y1, z + .03); } }
// A pillar that carries the ceiling. kind: plain, lotus, bell, cushion, steel
export function pillar(k, x, z, h, r, mat, { kind = 'plain', cap = mat } = {}) { k.keep(() => { k.mat(...mat); const y = FLOOR; if (kind === 'steel') k.shell([[r, y], [r, h]], { n: 16, x, z }); else { k.shell([[r * 1.4, y], [r * 1.4, y + .12], [r, y + .16], [r * .92, h - r * 3]], { n: 22, x, z }); k.mat(...cap); if (kind === 'lotus') k.shell([[r * .95, h - r * 3], [r * 1.25, h - r * 2.2], [r * 1.05, h - r * .7], [r * 1.05, h - r * .5]], { n: 16, x, z, flute: .12 }); else if (kind === 'bell') k.shell([[r * .95, h - r * 3], [r * 1.05, h - r * 1.6], [r * 1.7, h - r * .5]], { n: 22, x, z }); else k.shell([[r * .95, h - r * 3], [r * 1.4, h - r * 1.5], [r * 1.5, h - r * .6]], { n: 22, x, z }); k.box(x - r * 1.5, h - r * .6, z - r * 1.5, x + r * 1.5, h, z + r * 1.5); } }); k.post(x, z, r * 1.2, h, 0); }
export const line = (k, pts, r, mat) => k.keep(() => k.mat(...mat).tube(pts, r, 7));
