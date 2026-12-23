// Geometry kit: every wall, arch and column in the world is pushed through here.
// Shapes are written in metres and collected per zone and material, then turned into a few big meshes.
import * as THREE from 'three';

const V = THREE.Vector3;
export const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- 2D shapes ----------
const TAU = Math.PI * 2;
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// Rise of a pointed arch. k = radius / width: 0.5 is a half circle, 1 is equilateral.
export const archRise = (w, k) => Math.sqrt((k * w) ** 2 - (k * w - w / 2) ** 2);
// Just the curve, from the right spring over the apex to the left spring.
export function archCurve(cx, w, spring, k = 0.9, seg = 8) {
  const R = k * w, c = w / 2 - R, end = Math.acos((R - w / 2) / R), out = [];
  for (let i = 0; i <= seg; i++) { const t = end * i / seg; out.push([cx + c + R * Math.cos(t), spring + R * Math.sin(t)]); }
  for (let i = seg - 1; i >= 0; i--) { const t = end * i / seg; out.push([cx - c - R * Math.cos(t), spring + R * Math.sin(t)]); }
  return out;
}
export const arch = (cx, w, y0, spring, k, seg) =>
  [[cx - w / 2, y0], [cx + w / 2, y0], ...archCurve(cx, w, spring, k, seg)];
// Ring between an arch and the same arch grown outward by t.
export function archBand(cx, w, y0, spring, k, t, seg = 10) {
  const k2 = (k * w + t) / (w + 2 * t);
  return [[cx + w / 2, y0], [cx + w / 2 + t, y0], ...archCurve(cx, w + 2 * t, spring, k2, seg),
    [cx - w / 2 - t, y0], [cx - w / 2, y0], ...archCurve(cx, w, spring, k, seg).reverse()];
}
export function foil(cx, cy, R, n, rot = 0, seg = 5) {
  if (n < 3) return Array.from({ length: 16 }, (_, i) => [cx + R * Math.cos(i / 16 * TAU), cy + R * Math.sin(i / 16 * TAU)]);
  const a = R * (n > 5 ? 0.4 : 0.52), d = R - a, out = [];
  for (let i = 0; i < n * seg; i++) {
    const th = i / (n * seg) * TAU, ph = ((th + Math.PI / n) % (TAU / n)) - Math.PI / n;
    const r = d * Math.cos(ph) + Math.sqrt(Math.max(0, a * a - (d * Math.sin(ph)) ** 2));
    out.push([cx + r * Math.cos(th + rot), cy + r * Math.sin(th + rot)]);
  }
  return out;
}
const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const inside = (p, x, y) => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
};
const distTo = (p, x, y) => {
  let m = 1e9;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], ay = p[j][1], dx = p[i][0] - ax, dy = p[i][1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return m;
};
// Stone lace: keep dropping the largest foil that still fits between the bars.
export function fret(outline, holes, bar, count, min = 0.12) {
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const all = [...holes], step = Math.max(x1 - x0, y1 - y0) / 44, cx = (x0 + x1) / 2;
  for (let c = 0; c < count; c++) {
    let best = [0];
    for (let y = y0; y < y1; y += step) for (let i = 0; cx + i * step < x1; i++) {
      const x = cx + i * step;
      if (!inside(outline, x, y)) continue;
      let r = distTo(outline, x, y);
      for (const h of all) { if (inside(h, x, y)) { r = 0; break; } r = Math.min(r, distTo(h, x, y)); if (r - bar <= best[0]) break; }
      if (r - bar > best[0] + (i ? 0.02 : 0)) best = [r - bar, x, y];
    }
    if (best[0] < min) break;
    const [r, x, y] = best, n = r > 0.9 ? 6 : r > 0.3 ? 4 : 3;
    const sg = r > .5 ? 9 : 5; all.push(foil(x, y, r, n, Math.PI / 2, sg));
    if (Math.abs(x - cx) > r) all.push(foil(2 * cx - x, y, r, n, Math.PI / 2, sg));
  }
  return all;
}
const traceryCache = new Map();
export function traceryHoles(w, y0, spring, k, lights, bar) {
  const key = [w, spring - y0, k, lights, bar].join();
  let base = traceryCache.get(key);
  if (!base) {
    const lw = (w - bar * (lights + 1)) / lights, holes = [], s = spring - y0 - (lights > 1 ? lw * 0.25 : 0);
    for (let i = 0; i < lights; i++) holes.push(arch(-w / 2 + bar + lw / 2 + i * (lw + bar), lw, bar, s, 0.85, 5));
    base = lights > 1 ? fret(arch(0, w, 0, spring - y0, k, 10), holes, bar * 0.8, 4, w * 0.035) : holes;
    traceryCache.set(key, base);
  }
  return base.map(h => h.map(([x, y]) => [x, y + y0]));
}

// Outlines of the arches that tell the styles apart. All start and end at y0 and are counter-clockwise.
export function shape(type, cx, w, y0, spring, seg = 8) {
  const h = w / 2, foot = [[cx - h, y0], [cx + h, y0]], arc = (f, n = seg * 2) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i / n); return [cx + x, y]; });
  switch (type) {
    case 'flat': return rect(cx - h, y0, cx + h, spring);
    case 'point': return arch(cx, w, y0, spring, .95, seg);
    case 'segment': { const s = w * .16, R = (h * h + s * s) / (2 * s), a = Math.asin(h / R); return [...foot, ...arc(t => { const q = a - 2 * a * t; return [R * Math.sin(q), spring - (R - s) + R * Math.cos(q)]; }, 8)]; }
    case 'horse': { const R = w * .58, a = Math.acos(h / R), c = spring + R * Math.sin(a); return [...foot, ...arc(t => { const q = -a + (Math.PI + 2 * a) * t; return [R * Math.cos(q), c + R * Math.sin(q)]; })]; }
    case 'keel': { const f = t => { const u = Math.abs(1 - 2 * t); return Math.sqrt(Math.max(0, 1 - u ** 2.6)) * .5 + (1 - u) * .2; }; return [...foot, ...arc(t => [h * Math.cos(Math.PI * t) * (1 - .0 * t), spring + w * f((1 - Math.cos(Math.PI * t)) / 2)])]; }
    case 'para': return [...foot, ...arc(t => { const u = 1 - 2 * t; return [h * u, spring + w * 1.05 * (1 - u * u)]; })];
    case 'whip': return [...foot, ...arc(t => { const u = 1 - 2 * t, c = Math.cos(u * Math.PI / 2); return [h * u * (1 + .22 * c * (1 - c) * 2), spring + w * .55 * Math.pow(c, .55)]; })];
    default: return arch(cx, w, y0, spring, .5, seg); // round
  }
}
export const topOf = o => Math.max(...o.map(p => p[1]));

// ---------- the kit ----------
export class Kit {
  constructor() {
    Object.assign(this, { m: new THREE.Matrix4(), flip: false, zones: {}, defs: new Map(), solids: [], floors: [], lamps: [], seats: [], rooms: [], movers: [], lifts: [], arts: [], cast: [], tris: 0, R: rng(1) });
    this.zone('main'); this.mat('stone', '#ffffff');
  }
  zone(z) { this.z = this.zones[z] ??= {}; this.b = null; return this; }
  mat(m, t) { this.mName = m; this.b = null; if (t) this.tint(t); return this; }
  tint(hex, mul = 1) { this.c = new THREE.Color(hex).multiplyScalar(mul); return this; }
  // Run fn and put the current material and colour back afterwards.
  keep(fn) { const m = this.mName, c = this.c; fn(); this.mName = m; this.c = c; this.b = null; return this; }
  buf() { return this.b ??= (this.z[this.mName] ??= { p: [], n: [], u: [], c: [] }); }
  under(m, flip, fn) { const old = this.m, of = this.flip; this.m = old.clone().multiply(m); if (flip) this.flip = !of; fn(); this.m = old; this.flip = of; return this; }
  at(x, y, z, ry = 0, fn, sx = 1) { const m = new THREE.Matrix4().makeRotationY(ry); if (sx !== 1) m.multiply(new THREE.Matrix4().makeScale(sx, 1, 1)); m.setPosition(x, y, z); return this.under(m, sx < 0, fn); }
  // Full placement: rotation about x, y, z and scale.
  xf(x, y, z, [rx = 0, ry = 0, rz = 0], fn, s = 1) { const S = Array.isArray(s) ? new V(...s) : new V(s, s, s); return this.under(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), S), false, fn); }
  both(fn) { this.at(0, 0, 0, 0, () => fn(1)); this.at(0, 0, 0, 0, () => fn(-1), -1); return this; }
  around(n, r, fn, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; this.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => fn(i, a)); } return this; }
  // ---------- things that repeat: modelled once, placed many times ----------
  def(name, fn, near = 0) {
    if (this.defs.has(name)) return name;
    const s = { m: this.m, flip: this.flip, z: this.z, solids: this.solids, floors: this.floors, lamps: this.lamps, seats: this.seats, mName: this.mName, c: this.c };
    Object.assign(this, { m: new THREE.Matrix4(), flip: false, z: {}, b: null, solids: [], floors: [], lamps: [], seats: [] }); this.inDef = (this.inDef ?? 0) + 1;
    const d = { near, puts: [], name }; this.defs.set(name, d); fn(this);
    Object.assign(d, { zone: this.z, solids: this.solids, floors: this.floors, lamps: this.lamps, seats: this.seats, tris: Object.values(this.z).reduce((n, b) => n + b.p.length / 9, 0) });
    Object.assign(this, s, { b: null }); this.inDef--; return name;
  }
  put(name, x, y, z, ry = 0, o = {}) {
    if (this.plots && !this.inside && !this.inDef) { const p = new V(x, 0, z).applyMatrix4(this.m); if (this.plots.some(q => p.x > q[0] && p.z > q[1] && p.x < q[2] && p.z < q[3])) return this; } // no trees or lamps in somebody’s living room
    const { s = 1, sy = 1, sx = 1, tint = null } = o, d = this.defs.get(name);
    if (!d) { if (this.settled || this.inDef) throw new Error('no part called ' + name); (this.late ??= []).push([this.m.clone(), this.flip, [name, x, y, z, ry, o], this.inside]); return this; }
    const m = new THREE.Matrix4().makeRotationY(ry).scale(new V(s * sx * (this.flip ? -1 : 1), s * sy, s)).setPosition(x, y, z).premultiply(this.m);
    if (this.inDef) { // a part inside a part: copy its triangles in
      const N = new THREE.Matrix3().getNormalMatrix(m), a = new V(), t = tint && new THREE.Color(tint);
      for (const [mn, b] of Object.entries(d.zone)) { const o = this.z[mn] ??= { p: [], n: [], u: [], c: [] }; for (let i = 0; i < b.p.length; i += 3) { a.set(b.p[i], b.p[i + 1], b.p[i + 2]).applyMatrix4(m); o.p.push(a.x, a.y, a.z); a.set(b.n[i], b.n[i + 1], b.n[i + 2]).applyMatrix3(N).normalize(); o.n.push(a.x, a.y, a.z); o.c.push(b.c[i] * (t ? t.r : 1), b.c[i + 1] * (t ? t.g : 1), b.c[i + 2] * (t ? t.b : 1)); } for (const u of b.u) o.u.push(u); } this.b = null;
    } else d.puts.push({ m, tint: tint && new THREE.Color(tint), r: this.R() });
    const old = this.m, of = this.flip; this.m = m; this.flip = false;
    for (const q of d.solids) this.addSolid(q); for (const f of d.floors) this.addFloor(f); for (const l of d.lamps) this.lamp(...l); for (const e of d.seats) this.seat(...e);
    this.m = old; this.flip = of; return this;
  }
  // Places the parts that were used before they were modelled.
  settle() { this.settled = true; const m = this.m, f = this.flip; for (const [M, F, a, home] of this.late ?? []) { this.inside = home; this.m = M; this.flip = F; this.put(...a); } this.m = m; this.flip = f; this.late = []; return this; }
  // Something that travels along a path of [x, y, z] points. loop: true for circuits, false to go back and forth.
  mover(name, path, speed, { loop = true, offset = 0, bob = 0, turn = 0 } = {}) { this.movers.push({ name, path: path.map(p => new V(...p).applyMatrix4(this.m)), speed, loop, offset, bob, turn }); return this; }
  // One convex polygon. ns gives smooth normals, uvs overrides the metre-based mapping, cols gives each corner its own colour.
  face(pts, ns, uvs, cols) {
    const b = this.buf(), w = pts.map(p => new V(p[0], p[1], p[2]).applyMatrix4(this.m));
    let N = null; if (ns) { if (this.nmOf !== this.m) { this.nmOf = this.m; this.nm = new THREE.Matrix3().getNormalMatrix(this.m); } N = ns.map(n => new V(n[0], n[1], n[2]).applyMatrix3(this.nm).normalize()); }
    if (this.flip) { w.reverse(); N?.reverse(); uvs = uvs && [...uvs].reverse(); cols = cols && [...cols].reverse(); }
    const f = new V();
    for (let i = 0, j = w.length - 1; i < w.length; j = i++) { // Newell normal
      f.x += (w[j].y - w[i].y) * (w[j].z + w[i].z); f.y += (w[j].z - w[i].z) * (w[j].x + w[i].x); f.z += (w[j].x - w[i].x) * (w[j].y + w[i].y);
    }
    f.normalize();
    const flat = Math.abs(f.y) > 0.8, h = Math.hypot(f.x, f.z) || 1, tx = f.z / h, tz = -f.x / h;
    const uv = (p, i) => uvs ? uvs[i] : flat ? [p.x, p.z] : [p.x * tx + p.z * tz, p.y / Math.max(0.3, h)];
    for (let i = 1; i < w.length - 1; i++) for (const k of [0, i, i + 1]) {
      const n = N ? N[k] : f, t = uv(w[k], k), c = cols ? cols[k] : this.c;
      b.p.push(w[k].x, w[k].y, w[k].z); b.n.push(n.x, n.y, n.z); b.u.push(t[0], t[1]); b.c.push(c.r, c.g, c.b);
    }
  }
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const F = (id, ...p) => skip.includes(id) || this.face(p);
    F('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); F('b', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    F('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); F('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    F('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); F('d', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  // Push a 2D outline with holes from z0 to z1 (front faces +z).
  extrude(outline, holes, z0, z1, { back = false, rim = true } = {}) {
    if (area(outline) < 0) outline = [...outline].reverse();
    holes = holes.map(h => area(h) > 0 ? [...h].reverse() : h);
    if (holes.length) { const X = outline.map(p => p[0]), Y = outline.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); if (holes.some(h => h.some(p => p[0] < a - 1e-6 || p[0] > b + 1e-6 || p[1] < c - 1e-6 || p[1] > d + 1e-6))) throw new Error('an opening reaches outside its wall'); }
    const all = [...outline, ...holes.flat()];
    const tris = THREE.ShapeUtils.triangulateShape(outline.map(p => new THREE.Vector2(p[0], p[1])), holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
    for (const [a, b, c] of tris) {
      this.face([a, b, c].map(i => [all[i][0], all[i][1], z1]));
      if (back) this.face([c, b, a].map(i => [all[i][0], all[i][1], z0]));
    }
    for (const loop of rim ? [outline, ...holes] : holes) for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const p = loop[j], q = loop[i];
      this.face([[p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]]);
    }
    return this;
  }
  // n-sided tapering prism. rot half a side keeps a flat face forward.
  prism(n, r0, r1, y0, y1, { cap = true, smooth = false, x = 0, z = 0 } = {}) {
    const P = (r, i, y) => { const a = (i + 0.5) / n * TAU; return [x + r * Math.sin(a), y, z + r * Math.cos(a)]; };
    const sl = (r0 - r1) / (y1 - y0), N = i => { const a = (i + 0.5) / n * TAU; return [Math.sin(a), sl, Math.cos(a)]; };
    for (let i = 0; i < n; i++) {
      const pts = [P(r0, i, y0), P(r0, i + 1, y0)], ns = [N(i), N(i + 1)];
      if (r1 > 0.001) { pts.push(P(r1, i + 1, y1), P(r1, i, y1)); ns.push(N(i + 1), N(i)); } else { pts.push([x, y1, z]); ns.push([0, 1, 0]); }
      this.face(pts, smooth ? ns : null);
    }
    if (r0 > .55 && n > 5) this.face(Array.from({ length: n }, (_, i) => P(r0, n - i, y0)));
    if (cap && r1 > 0.001) this.face(Array.from({ length: n }, (_, i) => P(r1, i, y1)));
    return this;
  }
  lathe(prof, n = 12, x = 0, z = 0) {
    for (let i = 0; i < prof.length - 1; i++) this.prism(n, Math.max(0.0011, prof[i][0]), prof[i + 1][0], prof[i][1], prof[i + 1][1] + 1e-5, { smooth: true, cap: i === prof.length - 2, x, z });
    return this;
  }
  // Round bar along a 3D path.
  tube(path, r, n = 6, r1 = r) {
    const rings = path.map((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const d = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new V(0, 1, 0);
      if (Math.abs(d.y) > 0.9) s.set(0, 0, 1);
      const u = new V().crossVectors(s, d).normalize(), v = new V().crossVectors(d, u), R = r + (r1 - r) * i / (path.length - 1);
      return Array.from({ length: n }, (_, k) => {
        const t = k / n * TAU, nx = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
        return [[p[0] + nx.x * R, p[1] + nx.y * R, p[2] + nx.z * R], nx.toArray()];
      });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
      const q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]];
      this.face(q.map(e => e[0]), q.map(e => e[1]));
    }
    return this;
  }
  ball(x, y, z, rx, ry = rx, rz = rx, n = 8, m = 6) {
    const P = (i, j) => { const a = i / n * TAU, b = j / m * Math.PI - Math.PI / 2; return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      let q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      if (j === 0) q = [q[0], q[2], q[3]]; else if (j === m - 1) q = [q[0], q[1], q[2]];
      this.face(q.map(p => [x + p[0] * rx, y + p[1] * ry, z + p[2] * rz]), q.map(p => [p[0] / rx, p[1] / ry, p[2] / rz]));
    }
    return this;
  }
  // ---------- gothic parts ----------
  crocket(x, y, z, s, a) { // little leaf that curls away from an edge
    this.at(x, y, z, a, () => {
      const p = [[-s * .4, -s * .3, 0], [s * .4, -s * .3, 0], [s * .45, s * .35, s * .8], [-s * .45, s * .35, s * .8]];
      this.face([p[0], p[1], p[2], p[3]]); this.face([p[3], p[2], [0, s * .7, 0]]); this.face([p[1], [0, s * .7, 0], p[2]]); this.face([p[0], p[3], [0, s * .7, 0]]);
    });
  }
  finial(y, s) { this.prism(4, s * .18, s * .12, y, y + s); this.prism(4, s * .12, s * .5, y + s * .45, y + s * .7); this.prism(4, s * .5, .02, y + s * .7, y + s); this.prism(4, s * .15, 0, y + s, y + s * 1.7); }
  // A slim stone spire on its own little gabled shaft, standing on y = 0.
  pinnacle(w, h, cr = 5) {
    const s = h * .4, r = w / 2;
    this.box(-r, 0, -r, r, s, r, 'dt'); this.box(-r * 1.15, 0, -r * 1.15, r * 1.15, w * .15, r * 1.15, 'd');
    for (let i = 0; i < 4; i++) this.at(0, 0, 0, i * Math.PI / 2, () => {
      this.extrude([[-r * 1.12, s], [r * 1.12, s], [0, s + w * 1.15]], [], 0, r * 1.14);
      if (w > .5) this.extrude(arch(0, w * .5, s * .15, s * .72, 1, 4), [arch(0, w * .34, s * .2, s * .7, 1, 4)], r, r + w * .06);
    });
    this.prism(4, r * 1.15, .03, s + w * .3, h * .94);
    for (let k = 1; k <= cr; k++) { const t = k / (cr + 1), y = s + w * .3 + (h * .94 - s - w * .3) * t; for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2, R = r * 1.15 * (1 - t); this.crocket(Math.sin(a) * R, y, Math.cos(a) * R, w * .2, a); } }
    this.finial(h * .92, w * .42);
  }
  // Steep crocketed gable over an opening: half width a, from y to y + h.
  wimperg(a, y, h, z0, z1, { t = .3, lace = 3, crockets = 7, open = null } = {}) {
    const L = Math.hypot(a, h), tx = t * L / h, ty = t * L / a;
    const inner = open ?? [[-(a - tx * 1.6), y + t * .6], [a - tx * 1.6, y + t * .6], [0, y + h - ty * 1.2]];
    this.extrude([[-a, y], [a, y], [0, y + h]], fret(inner, [], t * .3, lace, t * .35), z0, z1, { back: true });
    this.both(() => { if (a > .8) this.tube([[a, y, z1], [0, y + h, z1]], t * .22, 5); for (let i = 1; i <= crockets; i++) { const u = i / (crockets + 1), s = Math.min(.5, a * .14); this.at(a * (1 - u), y + h * u, (z0 + z1) / 2, Math.PI / 2, () => this.crocket(0, 0, 0, s, 0)); } });
    this.at(0, 0, (z0 + z1) / 2, 0, () => this.finial(y + h - .15, Math.min(1.3, a * .3)));
  }
  // Stone bars plus glass for a pointed window. The hole in the wall is arch(cx, w, y0, spring, k).
  window(cx, w, y0, spring, k, lights, zBar, bar = .13, glass = 'stained') {
    const o = arch(cx, w, y0, spring, k, 10), keep = this.mName, col = this.c;
    this.extrude(o, traceryHoles(w, y0, spring, k, lights, bar).map(h => h.map(p => [p[0] + cx, p[1]])), zBar - .22, zBar, { back: glass !== 'none', rim: false });
    if (glass !== 'none') {
      this.mat(glass, '#ffffff'); if (glass === 'glass') this.c = new THREE.Color(this.R(), 1, 1);
      const sh = [...o], z = zBar - .1, uv = p => [(p[0] - cx) / 3 + .5, (p[1] - y0) / 6];
      this.face(sh.map(p => [p[0], p[1], z]), null, sh.map(uv));
      if (glass === 'stained') { this.mat('stainedIn'); const r = [...sh].reverse(); this.face(r.map(p => [p[0], p[1], z - .02]), null, r.map(uv)); }
      this.mat(keep); this.c = col;
    }
  }
  balustrade(x0, x1, y, z, h = 1.1, d = .22) {
    const n = Math.max(1, Math.round((x1 - x0) / 1.05)), s = (x1 - x0) / n, r = Math.min(s, h * .8) * .42;
    this.extrude(rect(x0, y, x1, y + h * .84), Array.from({ length: n }, (_, i) => foil(x0 + (i + .5) * s, y + h * .43, r, 4, 0, 3)), z - d / 2, z + d / 2, { back: true, rim: false });
    this.box(x0, y + h * .84, z - d, x1, y + h, z + d); this.box(x0, y - .12, z - d * 1.3, x1, y + .06, z + d * 1.3);
  }
  statue(h = 1.8, niche = true) {
    const s = h / 1.8;
    this.lathe([[.3, 0], [.27, .25], [.22, .8], [.25, 1.15], [.27, 1.38], [.12, 1.5], [.07, 1.54]].map(p => [p[0] * s, p[1] * s]), 9);
    this.ball(0, 1.66 * s, .02, .115 * s, .15 * s, .125 * s); this.box(-.2 * s, .95 * s, .12 * s, .2 * s, 1.08 * s, .32 * s);
    if (niche) { this.prism(6, .3 * s, .42 * s, -.4 * s, 0); this.at(0, 2.0 * s, 0, 0, () => { this.prism(6, .36 * s, .42 * s, 0, .3 * s); this.prism(6, .42 * s, .02, .3 * s, 1.5 * s); this.finial(1.4 * s, .3 * s); }); }
  }
  // Ribbed vault over a rectangle: two pointed barrels crossing.
  vault(x0, x1, z0, z1, spring, rise, rib = .16, n = 12) {
    const R = 1.7, mx = Math.sqrt(R * R - (R - 1) ** 2), A = u => Math.sqrt(Math.max(0, R * R - (Math.abs(u) + R - 1) ** 2)) / mx * rise;
    const H = (u, v) => spring + Math.max(A(u), A(v)), X = u => (x0 + x1) / 2 + u * (x1 - x0) / 2, Z = v => (z0 + z1) / 2 + v * (z1 - z0) / 2;
    const N = (u, v, cu, cv) => { const e = .01, alongX = Math.abs(cu) < Math.abs(cv); if (alongX) { const d = (A(u + e) - A(u - e)) / (e * (x1 - x0)); return [d, -1, 0]; } const d = (A(v + e) - A(v - e)) / (e * (z1 - z0)); return [0, -1, d]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, v0 = j / n * 2 - 1, v1 = (j + 1) / n * 2 - 1;
      const diag = (u0 + u1) * (v0 + v1) > 0, tri = diag ? [[[u0, v0], [u1, v0], [u1, v1]], [[u0, v0], [u1, v1], [u0, v1]]] : [[[u0, v0], [u1, v0], [u0, v1]], [[u1, v0], [u1, v1], [u0, v1]]];
      for (const t of tri) { const cu = (t[0][0] + t[1][0] + t[2][0]) / 3, cv = (t[0][1] + t[1][1] + t[2][1]) / 3; this.face(t.map(([u, v]) => [X(u), H(u, v), Z(v)]), t.map(([u, v]) => N(u, v, cu, cv))); }
    }
    if (!rib) return;
    const line = f => Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1, [u, v] = f(t); return [X(u), spring + A(t) - rib * .4, Z(v)]; });
    for (const f of [t => [t, t], t => [t, -t], t => [t, -1], t => [t, 1], t => [-1, t], t => [1, t]]) this.tube(line(f), rib, 5);
    this.at((x0 + x1) / 2, spring + rise - rib * 2.4, (z0 + z1) / 2, 0, () => this.prism(10, rib * 2, rib * 3, 0, rib * 2)); // boss
  }
  column(x, z, y0, y1, r, shafts = 8) {
    this.prism(8, r * 1.5, r * 1.45, y0, y0 + .5, { x, z }); this.prism(8, r * 1.3, r * 1.1, y0 + .5, y0 + .8, { x, z });
    this.prism(16, r * .9, r * .9, y0 + .8, y1 - .7, { x, z, smooth: true, cap: false });
    for (let i = 0; i < shafts; i++) { const a = i / shafts * TAU; this.prism(6, r * .24, r * .24, y0 + .8, y1 - .7, { x: x + Math.sin(a) * r * .9, z: z + Math.cos(a) * r * .9, smooth: true, cap: false }); }
    this.prism(8, r * 1.05, r * 1.45, y1 - .7, y1 - .2, { x, z }); this.prism(8, r * 1.5, r * 1.5, y1 - .2, y1, { x, z });
  }
  // A smooth surface of revolution from a list of [radius, height]; inside: true makes it visible from within.
  shell(prof, { n = 24, a0 = 0, a1 = TAU, inside = false, x = 0, z = 0, flute = 0 } = {}) {
    const S = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }), g = inside ? -1 : 1;
    const P = (i, j) => { const a = a0 + (a1 - a0) * j / n, r = prof[i][0] * (flute && j % 2 ? 1 - flute : 1); return [x + r * Math.sin(a), prof[i][1], z + r * Math.cos(a)]; }, N = (i, j) => { const a = a0 + (a1 - a0) * j / n; return [g * S[i][0] * Math.sin(a), g * S[i][1], g * S[i][0] * Math.cos(a)]; };
    // Texture follows the surface: around the axis, then along the profile.
    const rr = Math.max(...prof.map(p => p[0])), along = [0]; for (let i = 1; i < prof.length; i++) along.push(along[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); const T = (i, j) => [g * (a0 + (a1 - a0) * j / n) * rr, prof[0][1] + along[i]];
    for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < n; j++) {
      const level = Math.abs(prof[i + 1][1] - prof[i][1]) < .05 * Math.abs(prof[i + 1][0] - prof[i][0]);
      let q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; if (prof[i][0] < 1e-4) q = [q[0], q[2], q[3]]; else if (prof[i + 1][0] < 1e-4) q = [q[0], q[1], q[2]]; if (inside) q.reverse();
      this.face(q.map(e => P(...e)), flute ? null : q.map(e => N(...e)), level ? null : q.map(e => T(...e)));
    }
    return this;
  }
  // Boxes that grow outward around a footprint: plinths, string courses and cornices.
  // Mouldings around a rectangle: [out, y0, y1]. hollow > 0 keeps the inside open, that many metres in from the wall.
  bands(x0, z0, x1, z1, list, hollow = 0) { for (const [o, y0, y1] of list) { const a = x0 - o, b = z0 - o, c = x1 + o, d = z1 + o, h = o + hollow; if (!hollow) this.box(a, y0, b, c, y1, d); else { this.box(a, y0, b, c, y1, b + h); this.box(a, y0, d - h, c, y1, d); this.box(a, y0, b + h, a + h, y1, d - h, 'fb'); this.box(c - h, y0, b + h, c, y1, d - h, 'fb'); } } return this; }
  // ---------- roofs ----------
  gable(x0, z0, x1, z1, y, h, { over = .4, alongX = true, wall = null, tint = null } = {}) { // ridge along x unless told otherwise
    if (!alongX) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = (z1 - z0) / 2, b = (x1 - x0) / 2; return this.at(cx, 0, cz, Math.PI / 2, () => this.gable(-a, -b, a, b, y, h, { over, wall, tint })); }
    const c = (z0 + z1) / 2, d = (z1 - z0) / 2, dy = over * h / d, X0 = x0 - over, X1 = x1 + over, e = y - dy, t = .16;
    for (const s of [1, -1]) { const q = [[X0, e + t, c + s * (d + over)], [X1, e + t, c + s * (d + over)], [X1, y + h + t, c], [X0, y + h + t, c]], u = q.map(p => [p[0], p[1] - t, p[2]]); if (s < 0) { q.reverse(); u.reverse(); } this.face(q); this.face([...u].reverse()); }
    for (const [X, s] of [[X0, -1], [X1, 1]]) for (const g of [1, -1]) { const q = [[X, e, c + g * (d + over)], [X, y + h, c], [X, y + h + t, c], [X, e + t, c + g * (d + over)]]; this.face(s * g > 0 ? q : q.reverse()); }
    for (const s of [1, -1]) { const q = [[X0, e, c + s * (d + over)], [X1, e, c + s * (d + over)], [X1, e + t, c + s * (d + over)], [X0, e + t, c + s * (d + over)]]; this.face(s > 0 ? q : q.reverse()); }
    if (wall) this.keep(() => { this.mat(wall, tint); this.face([[x1, y, z1], [x1, y, z0], [x1, y + h, c]]); this.face([[x0, y, z0], [x0, y, z1], [x0, y + h, c]]); });
    return this;
  }
  hip(x0, z0, x1, z1, y, h, over = .4, top = 0) { // top > 0 leaves a flat deck that much in from the eaves
    x0 -= over; x1 += over; z0 -= over; z1 += over; const w = x1 - x0, d = z1 - z0, i = top || Math.min(w, d) / 2, a = [x0 + i, z0 + i], b = [x1 - i, z1 - i], Y = y + h;
    const F = (...p) => this.face(p); this.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
    F([x0, y, z1], [x1, y, z1], [b[0], Y, b[1]], [a[0], Y, b[1]]); F([x1, y, z0], [x0, y, z0], [a[0], Y, a[1]], [b[0], Y, a[1]]); F([x1, y, z1], [x1, y, z0], [b[0], Y, a[1]], [b[0], Y, b[1]]); F([x0, y, z0], [x0, y, z1], [a[0], Y, b[1]], [a[0], Y, a[1]]);
    if (top) F([a[0], Y, b[1]], [b[0], Y, b[1]], [b[0], Y, a[1]], [a[0], Y, a[1]]); return this;
  }
  // ---------- walking, collision, light ----------
  // Everything here follows the current placement, so it can be used inside at() and def().
  quad(x0, z0, x1, z1) { let p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const v = new V(x, 0, z).applyMatrix4(this.m); return [v.x, v.z]; }); if (area(p) > 0) p.reverse(); return p; }
  yAt(y) { return new V(0, y, 0).applyMatrix4(this.m).y; }
  addSolid(q) {
    if (this.inDef) { const c = q.round ? { ...q } : { ...q }; const v = p => { const w = new V(p[0], 0, p[1]).applyMatrix4(this.m); return [w.x, w.z]; }; c.y0 = this.yAt(q.y0); c.y1 = this.yAt(q.y1); if (q.round) { [c.x, c.z] = v([q.x, q.z]); c.r = q.r * this.m.getMaxScaleOnAxis(); } else c.poly = q.poly.map(v); this.solids.push(c); return this; }
    const s = { ...q, y0: this.yAt(q.y0), y1: this.yAt(q.y1) };
    if (q.round) { const v = new V(q.x, 0, q.z).applyMatrix4(this.m); s.x = v.x; s.z = v.z; s.r = q.r * Math.hypot(this.m.elements[0], this.m.elements[2]); s.x0 = s.x - s.r; s.x1 = s.x + s.r; s.z0 = s.z - s.r; s.z1 = s.z + s.r; }
    else { const p = q.poly.map(a => { const v = new V(a[0], 0, a[1]).applyMatrix4(this.m); return [v.x, v.z]; }); if (area(p) > 0) p.reverse(); s.poly = p; s.x0 = Math.min(...p.map(a => a[0])); s.x1 = Math.max(...p.map(a => a[0])); s.z0 = Math.min(...p.map(a => a[1])); s.z1 = Math.max(...p.map(a => a[1])); if (p.length === 4 && p.every((a, i) => { const b = p[(i + 1) % 4]; return Math.abs(a[0] - b[0]) < 1e-3 || Math.abs(a[1] - b[1]) < 1e-3; })) s.poly = null; }
    this.solids.push(s); return this;
  }
  solid(x0, z0, x1, z1, y1 = 60, { y0 = -1, light = true, walk = true } = {}) { return this.addSolid({ poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, light, walk }); }
  solidPoly(poly, y1, { y0 = -1, light = true, walk = true } = {}) { return this.addSolid({ poly, y0, y1, light, walk }); }
  post(x, z, r, y1 = 8, y0 = -1, light = false) { return this.addSolid({ round: true, x, z, r, y0, y1, light, walk: true }); }
  // A roof or deck: walkers pass below, the drone does not.
  cover(x0, z0, x1, z1, y0, y1) { return this.solid(x0, z0, x1, z1, y1, { y0 }); }
  addFloor(f) { const p = (f.poly ?? f.p).map(a => { const v = new V(a[0], a[2] ?? 0, a[1]).applyMatrix4(this.m); return [v.x, v.z, v.y]; }); if (area(p) > 0) p.reverse(); this.floors.push({ poly: p, x0: Math.min(...p.map(a => a[0])), x1: Math.max(...p.map(a => a[0])), z0: Math.min(...p.map(a => a[1])), z1: Math.max(...p.map(a => a[1])) }); return this; }
  floor(x0, z0, x1, z1, y, y2 = y) { return this.addFloor({ poly: [[x0, z0, y], [x1, z0, y], [x1, z1, y2], [x0, z1, y2]] }); } // y at z0, y2 at z1
  disc(x, z, r, y, n = 20) { return this.addFloor({ poly: Array.from({ length: n }, (_, i) => [x + r * Math.sin(i / n * TAU), z + r * Math.cos(i / n * TAU), y]) }); }
  // A raised slab you can stand on. Walls stop you at the sides unless stairs lead up.
  slab(x0, z0, x1, z1, y1, y0 = 0) { this.box(x0, y0, z0, x1, y1, z1, y0 <= 0 ? 'd' : ''); this.solid(x0, z0, x1, z1, y1, { y0: y0 <= 0 ? -1 : y0, light: false }); return this.floor(x0, z0, x1, z1, y1); }
  // Stairs climbing toward -z: foot at z = 0, top at z = -run.
  stairs(x0, x1, y0, y1, run, { side = false } = {}) {
    const n = Math.max(1, Math.round((y1 - y0) / .17)), r = run / n, h = (y1 - y0) / n; const c = this.c; for (let i = 0; i < n; i++) { this.c = c.clone().multiplyScalar(i % 2 ? .86 : 1); this.box(x0, y0 - (i ? 0 : .05), -run, x1, y0 + h * (i + 1), -r * i, 'db'); } this.c = c;
    if (side) this.both(s => 0); this.floor(x0, -run - .05, x1, .1, y1, y0); return this;
  }
  lamp(x, y, z, p = 1) { if (this.inDef) { const v = new V(x, y, z).applyMatrix4(this.m); this.lamps.push([v.x, v.y, v.z, p]); return this; } const v = new V(x, y, z).applyMatrix4(this.m); this.lamps.push([v.x, v.y, v.z, p]); return this; }
  seat(x, y, z, a = 0) { const v = new V(x, y, z).applyMatrix4(this.m), d = new V(Math.sin(a), 0, Math.cos(a)).transformDirection(this.m); this.seats.push([v.x, v.y, v.z, Math.atan2(d.x, d.z)]); return this; }
  // Indoor light. Box rooms and domed rooms (cylinder up to spring, then an ellipsoid of height h).
  room(x0, y0, z0, x1, y1, z1, color = '#a99a8a', k = 1) { const a = new V((x0 + x1) / 2, y0, (z0 + z1) / 2).applyMatrix4(this.m), q = this.quad(x0, z0, x1, z1), hx = (Math.max(...q.map(p => p[0])) - Math.min(...q.map(p => p[0]))) / 2, hz = (Math.max(...q.map(p => p[1])) - Math.min(...q.map(p => p[1]))) / 2; this.rooms.push({ t: 0, x: a.x, y: a.y, z: a.z, hx, hz, h: y1 - y0, spring: 0, color, k }); return this; }
  roomDome(x, z, r, y0, spring, h, color = '#a99a8a', k = 1) { const a = new V(x, y0, z).applyMatrix4(this.m); this.rooms.push({ t: 1, x: a.x, y: a.y, z: a.z, hx: r, hz: r, h, spring: spring - y0, color, k }); return this; }
}
