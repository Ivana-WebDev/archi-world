// Turns one style into a living world: runs its builder, uploads the meshes, bakes the light and cleans up afterwards.
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { clear } from './parts.js';
import { avenue } from './civic.js';
import { home, stage } from './home.js';
import { podHome } from './grow.js';
import { paint } from './paint.js';
import { Controls } from './controls.js';
import { material, picture, bakeLight, setRooms, NO_SHADOW, MATERIALS, U } from './light.js';

export const LIMITS = { walk: 225, fly: 400 };
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const wave = (x, z, s) => Math.sin(x * .013 + s) * Math.cos(z * .011 + s * 2) * .5 + Math.sin(x * .031 + z * .017 + s * 3) * .25 + Math.sin(z * .043 - x * .021 + s) * .13 + .4;

// The lie of the land: flat in the middle, rising into hills or falling into water outside.
export function landform({ flat = 165, amp = 0, seed = 1, sea = null, seaDepth = 7, shape = null, pits = [] } = {}) {
  const base = (x, z) => { const r = Math.hypot(x, z); let h = amp ? Math.max(0, wave(x, z, seed)) * amp * smooth(flat, flat + 190, r) : 0; if (shape) h = shape(x, z, h, smooth); if (sea) { const s = sea(x, z); if (s > 0) h = h * (1 - smooth(0, 14, s)) - seaDepth * smooth(0, 14, s); } return h; };
  if (!pits.length) return base;
  // Rooms dug into the ground: [x0, z0, x1, z1, depth], on the 4 m grid of the land. `base` is the surface as if nobody had dug.
  return Object.assign((x, z) => { const p = pits.find(p => x > p[0] && x < p[2] && z > p[1] && z < p[3]); return p ? -p[4] : base(x, z); }, { base, pits });
}
const grid = half => { const a = []; for (let v = -half; v <= half; v += 4) a.push(v); let s = 6, v = half; while (v < 1400) { v += s; s *= 1.22; a.push(v); a.unshift(-v); } return a; };
// How far the fine ground and the light map go: a little past the edge of the walk.
const reach = style => (style.walk ?? LIMITS.walk) > 240 ? 300 : 240;
function land(k, style) {
  const { ground = () => ['grass', '#8a9a55'] } = style, up = k.H.base ?? k.H, cuts = [...style.cuts ?? [], ...k.H.pits ?? []], LINES = grid(reach(style)), n = LINES.length, H = LINES.map(z => LINES.map(x => up(x, z)));
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x0 = LINES[i], x1 = LINES[i + 1], z0 = LINES[j], z1 = LINES[j + 1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (cuts.some(c => cx > c[0] && cx < c[2] && cz > c[1] && cz < c[3])) continue;
    const N = (x, z) => { const e = 3; return [up(x - e, z) - up(x + e, z), 2 * e, up(x, z - e) - up(x, z + e)]; }, [m, t] = ground(cx, cz); k.mat(m, t); k.face([[x0, H[j + 1][i], z1], [x1, H[j + 1][i + 1], z1], [x1, H[j][i + 1], z0], [x0, H[j][i], z0]], [N(x0, z1), N(x1, z1), N(x1, z0), N(x0, z0)]); }
}
// Street lamps around each new square, kept out of the view from every place.
function lightSquares(k, style, free) {
  const g = style.grand, lamp = g.road?.items?.find(n => k.defs.get(n)?.lamps.length); if (!lamp) return; const inView = (x, z) => style.places.some(([, p, l]) => { const dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz), lx = l[0] - p[0], lz = l[2] - p[2]; return d < 4 || (d < 34 && (dx * lx + dz * lz) / d / Math.hypot(lx, lz) > .72); });
  for (const [x, z, r] of g.spots ?? []) for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2, X = x + Math.sin(a) * (r + 3), Z = z + Math.cos(a) * (r + 3); if (free(X, Z) && !inView(X, Z) && Math.abs(k.H(X, Z)) < .2) k.put(lamp, X, 0, Z, a + Math.PI); }
}
// Pure geometry, no graphics card needed: the tests run this for every style.
export function construct(style) {
  const k = new Kit(); k.R = rng(style.seed ?? 11); k.H = landform(style.land); k.zone('land'); land(k, style); if (style.water) { const { y = -1.4, tint = '#3d7280', size = 1400 } = style.water; k.mat('water', tint).face([[-size, y, size], [size, y, size], [size, y, -size], [-size, y, -size]]); }
  const g = style.grand; k.zone('main'); k.mat('stone', '#ffffff');
  if (g) { k.keepOut = (g.roads ?? []).map(([x0, z0, x1, z1, w = 9]) => { const m = w / 2 + 2; return [Math.min(x0, x1) - m, Math.min(z0, z1) - m, Math.max(x0, x1) + m, Math.max(z0, z1) + m]; }).filter(q => Math.min(q[2] - q[0], q[3] - q[1]) < 22); k.keepOut.push(...(g.open ?? [])); for (const h of style.life?.homes ?? []) (h.pod ? podHome : home)(k, h); g.build(k); k.mat('stone', '#ffffff'); } // public buildings first, so that trees and houses keep clear of them
  style.build(k); g?.after?.(k); if (g) { k.zone('decor'); const free = clear(k, 1.1); for (const r of g.roads ?? []) avenue(k, r, g.road, free); g.decor?.(k, free); lightSquares(k, style, free); } k.settle(); const ctl = Object.create(Controls.prototype); ctl.load({ solids: k.solids, floors: k.floors, H: k.H, R: style.walk ?? LIMITS.walk, far: LIMITS.fly, lifts: k.lifts }); stage(k, style, ctl); k.things = things(k, style); return k;
}
// The everyday things of js/life/things.js, found where they stand: in the homes by kind, in the streets by the name of the shape.
function things(k, style) {
  const out = [], T = style.life?.things ?? {}, V = new THREE.Vector3(), clearOf = p => k.cast.every(c => Math.hypot(c.x - p.x, c.z - p.z) > 1.5) && k.arts.every(a => V.setFromMatrixPosition(a.m).distanceTo(p) > .5);
  for (const [key, [name, by, kind, why, ...look]] of Object.entries(T)) {
    const art = { name, by, kind, why, look }, add = (m, w, h, d, front = false) => { const c = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0)); out.push({ key, art, m: c, w, h, d, front }); };
    const [, home, what, n = 1] = key.match(/^([abcd])\.([a-z]+)(\d*)$/) ?? []; if (home) { const p = (k.pieces ?? []).filter(q => q.home === 'home-' + home && q.kind === what)[(+n || 1) - 1]; if (p) add(p.m, p.w, p.h, p.d, !['light', 'pots', 'plant', 'rug', 'table'].includes(what)); continue; }
    const D = k.defs.get(key); if (!D) continue; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const b of Object.values(D.zone)) for (let i = 0; i < b.p.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], b.p[i]); hi[a] = Math.max(hi[a], b.p[i]); }
    const at = D.puts.map(q => ({ m: q.m, p: new THREE.Vector3().setFromMatrixPosition(q.m) })).filter(q => Math.hypot(q.p.x, q.p.z) < (style.walk ?? LIMITS.walk) - 15 && Math.abs(q.p.y - k.H(q.p.x, q.p.z)) < 2.5 && clearOf(q.p)).sort((a, b) => Math.hypot(a.p.x, a.p.z) - Math.hypot(b.p.x, b.p.z)), kept = [];
    for (const q of at) if (kept.length < 4 && kept.every(o => o.p.distanceTo(q.p) > 22)) { kept.push(q); add(q.m.clone().multiply(new THREE.Matrix4().makeTranslation((lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2)), hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); }
  }
  return out;
}
function geometry(b) { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g; }
const casts = (n, zone) => zone !== 'land' && !NO_SHADOW.test(n);

export class World {
  constructor(scene, style, k = construct(style)) {
    Object.assign(this, { scene, style, group: new THREE.Group(), near: [], movers: [], tris: 0, calls: 0, solids: k.solids, floors: k.floors, H: k.H, rooms: k.rooms, seats: k.seats, lamps: k.lamps, lifts: k.lifts, scale: 1, at: new THREE.Vector3(1e9, 0, 0) });
    for (const [zn, mats] of Object.entries(k.zones)) for (const [mn, b] of Object.entries(mats)) { const m = new THREE.Mesh(geometry(b), material(mn)); m.name = zn + ':' + mn; m.castShadow = casts(mn, zn); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); this.tris += b.p.length / 9; this.calls++; mats[mn] = null; }
    for (const d of k.defs.values()) { if (!d.puts.length) continue; const n = d.puts.length, M = new Float32Array(n * 16), C = new Float32Array(n * 3), G = new Float32Array(n * 3), white = [1, 1, 1]; d.puts.forEach((p, i) => { p.m.toArray(M, i * 16); (p.tint ? [p.tint.r, p.tint.g, p.tint.b] : white).forEach((v, j) => { C[i * 3 + j] = v; }); G[i * 3] = p.r; G[i * 3 + 1] = .4 + .6 * ((p.r * 97) % 1); G[i * 3 + 2] = 1; });
      const mAttr = new THREE.InstancedBufferAttribute(M, 16), cAttr = new THREE.InstancedBufferAttribute(C, 3), gAttr = new THREE.InstancedBufferAttribute(G, 3), meshes = [];
      for (const [mn, b] of Object.entries(d.zone)) { const m = new THREE.InstancedMesh(geometry(b), material(mn), 1); m.instanceMatrix = mAttr; m.instanceColor = mn === 'glass' ? gAttr : cAttr; m.count = n; m.name = d.name + ':' + mn; m.castShadow = casts(mn); m.receiveShadow = true; this.group.add(m); meshes.push(m); this.calls++; m.computeBoundingSphere(); }
      if (d.near) this.near.push({ d, meshes, mAttr, cAttr, gAttr, M: M.slice(), C: C.slice(), G: G.slice(), n }); this.tris += d.tris * n; }
    for (const v of k.movers) { const d = k.defs.get(v.name), g = new THREE.Group(); for (const [mn, b] of Object.entries(d.zone)) { const m = new THREE.Mesh(geometry(b), material(mn)); m.castShadow = casts(mn); m.receiveShadow = true; g.add(m); this.calls++; } const L = [0], P = v.loop ? [...v.path, v.path[0]] : v.path; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); this.movers.push({ ...v, g, P, L, s: v.offset * L.at(-1) }); this.group.add(g); }
    for (const l of k.lifts) { const g = l.g = new THREE.Group(); for (const [mn, b] of Object.entries(k.defs.get(l.plate).zone)) { g.add(new THREE.Mesh(geometry(b), material(mn))); this.calls++; } g.position.set(l.x, l.y, l.z); this.group.add(g); }
    this.arts = k.arts; this.cast = k.cast; this.things = k.things ?? []; for (const a of k.arts) if (a.flat) { const g = new THREE.PlaneGeometry(a.w, a.h); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); const m = new THREE.Mesh(g, picture(paint(a.id))); m.applyMatrix4(a.m); m.receiveShadow = true; m.userData.own = true; this.group.add(m); this.calls++; }
    scene.add(this.group); setRooms(k.rooms); const half = reach(style); U.uVisMin.value.set(-half, 0, -half); U.uVisSize.value.set(half * 2, 64, half * 2); bakeLight(k.solids, k.lamps); this.update(0, new THREE.Vector3(), true);
  }
  update(dt, p, force) {
    for (const v of this.movers) { const T = v.L.at(-1); v.s += v.speed * dt; let s = v.loop ? v.s % T : T - Math.abs(T - v.s % (2 * T)), back = !v.loop && v.s % (2 * T) > T, i = 1; while (i < v.L.length - 1 && v.L[i] < s) i++; const a = v.P[i - 1], b = v.P[i], t = (s - v.L[i - 1]) / (v.L[i] - v.L[i - 1] || 1); v.g.position.lerpVectors(a, b, t); if (v.bob) v.g.position.y += Math.sin(v.s * .7 / Math.max(.3, v.speed) + v.offset * 9) * v.bob; const want = Math.atan2(b.x - a.x, b.z - a.z) + (back && v.turn ? Math.PI : 0), da = ((want - (v.a ?? want) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; v.a = (v.a ?? want) + da * Math.min(1, dt * 2.5); v.g.rotation.y = v.a; }
    for (const l of this.lifts) l.g.position.y += (l.y - l.g.position.y) * Math.min(1, dt * 14);
    if (!force && this.at.distanceTo(p) < 7) return; this.at.copy(p); // small things are only drawn close to you
    for (const e of this.near) { const r = e.d.near * this.scale; let n = 0; for (let i = 0; i < e.n; i++) { if (Math.hypot(e.M[i * 16 + 12] - p.x, e.M[i * 16 + 13] - p.y, e.M[i * 16 + 14] - p.z) > r) continue; e.mAttr.array.set(e.M.subarray(i * 16, i * 16 + 16), n * 16); e.cAttr.array.set(e.C.subarray(i * 3, i * 3 + 3), n * 3); e.gAttr.array.set(e.G.subarray(i * 3, i * 3 + 3), n * 3); n++; } for (const a of [e.mAttr, e.cAttr, e.gAttr]) a.needsUpdate = true; for (const m of e.meshes) { m.count = n; m.visible = n > 0; } }
  }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); } }); }
}
export { MATERIALS };
