// Shared by the additions to the four futures: one large room with a door, and a way to put more into a home that already stands.
import { hall } from '../parts.js';
import { site } from '../civic.js';
import { FLOOR } from '../furnish.js';
import { dome } from '../grow.js';
import { screen } from '../panes.js';

export const PI = Math.PI, TAU = PI * 2;
export const NOTE = 'Invented for this world. Neither the work nor the artist exists.';
// A hall in the middle of its plot, front on +z before turning by ry. fn(box) furnishes it; the walls inside stand at ±box.a and ±box.b.
export function room(k, name, x, z, ry, { w, d, h, door = [2.4, 3.2], out, inn, floor, ceil = inn, top = 1, color, light = 1.1 }, fn) {
  return site(k, name, x, z, ry, w + 2, d + 2, () => {
    const A = w / 2, B = d / 2, a = A - .62, b = B - .62; k.mat(...out); hall(k, -A, -B, A, B, 0, h, { f: [[0, ...door]], b: [], l: [], r: [] }); k.box(-A, h, -B, A, h + top, B, 'd'); k.cover(-A, -B, A, B, h, h + top);
    k.mat(...floor).face([[-a, .05, B], [a, .05, B], [a, .05, -b], [-a, .05, -b]]); k.mat(...ceil).face([[-a, h - .02, -b], [a, h - .02, -b], [a, h - .02, b], [-a, h - .02, b]]); k.mat(...inn);
    for (const [X, Z, r, l] of [[0, -b, 0, a], [a, 0, -PI / 2, b], [-a, 0, PI / 2, b]]) k.at(X, 0, Z, r, () => k.face([[-l, 0, 0], [l, 0, 0], [l, h, 0], [-l, h, 0]]));
    k.at(0, 0, b, PI, () => { const g = door[0] / 2 + .12, t = door[1] + .12; for (const s of [1, -1]) k.face(s > 0 ? [[g, 0, 0], [a, 0, 0], [a, h, 0], [g, h, 0]] : [[-a, 0, 0], [-g, 0, 0], [-g, h, 0], [-a, h, 0]]); k.face([[-g, t, 0], [g, t, 0], [g, h, 0], [-g, h, 0]]); });
    fn({ a, b, h, A, B }); k.room(-A + .3, -.1, -B + .3, A - .3, h + .05, B - .3, color, light);
  });
}
// Adds things to a home that has been built already, in that home's own coordinates.
export function indoors(k, h, fn) { k.zone(h.id); k.at(h.x, h.y ?? 0, h.z, h.ry ?? 0, () => { k.homeId = h.id; fn(); k.homeId = null; }); return k.zone('main'); }
// Something built in that has no piece of furniture of its own, so that it can still be looked at (js/life/things.js, 'a.name').
export const own = (k, kind, x, z, ry, w, h, d, y = FLOOR) => k.at(x, y, z, ry, () => (k.pieces ??= []).push({ home: k.homeId, kind, w, h, d, m: k.m.clone() }));
// A pebble-shaped screen in the wall of a grown home of height H (js/grow.js, podHome). It follows the wall, which leans in towards the top.
export function homeScreen(k, rad, H, q, n, { y = 1.75, w = 1.5, h = 1.1, d = .5 } = {}) {
  const P = dome(rad, H), on = (a, Y, e = 0) => { const p = P(((a + TAU) % TAU) / TAU, P.at(Math.max(.05, Y))), r = Math.hypot(p[0], p[2]), f = (r - d - e) / r; return [p[0] * f, Y, p[2] * f]; }, r = rad(q) - d;
  screen(k, (u, v, e = 0) => on(q - u * w / 2 / r, y + v * h / 2, e), n); k.keep(() => k.mat('neon', '#1fbd88').tube([on(q, y - h / 2), on(q + .03, .6), on(q, .1)], .018, 5)); const c = on(q, y); own(k, 'screen', c[0], c[2], q + PI, w, h, .3, y - h / 2);
}
