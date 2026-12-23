// Trees for every climate, birds, and drifting petals.
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { patch } from './light.js';

// Leaves are small cards that all face away from the middle of the crown, so the light rolls over them softly.
function spray(k, R, pts, c, h, s, pal, each, spread = .17) {
  const N = p => [p[0] - c[0], (p[1] - c[1]) * 1.2 + h * .12, p[2] - c[2]];
  for (const t of pts) for (let i = 0; i < each; i++) {
    const p = [t[0] + (R() - .5) * h * spread, t[1] + (R() - .4) * h * spread * .7, t[2] + (R() - .5) * h * spread], a = R() * 6.3, e = (R() - .5) * 1.6, q = s * (.8 + R() * .5), u = [Math.cos(a) * q, 0, Math.sin(a) * q], v = [-Math.sin(a) * Math.sin(e) * q, Math.cos(e) * q, Math.cos(a) * Math.sin(e) * q];
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [p[0] + u[0] * i + v[0] * j, p[1] + v[1] * j, p[2] + u[2] * i + v[2] * j]), ns = P.map(N), uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; k.tint(pal[R() * pal.length | 0]); k.face(P, ns, uv); k.face([...P].reverse(), [...ns].reverse(), [...uv].reverse());
  }
}
const GREEN = ['#93a552', '#a4b05c', '#7f9549', '#b3b566'];
// Defines a tree type. kind: broad, small (orchard size), olive, poplar, pine, umbrella, cypress, palm, birch, blossom
export function treeType(k, name, kind = 'broad', { h = 10, seed = 1, pal = GREEN, bark = '#8f8168', leaves = 'leaf', near = 0 } = {}) {
  return k.def(name, k => {
    const R = rng(seed * 97 + 5), tips = [];
    if (kind === 'palm') return palm(k, h, R);
    if (kind === 'cypress' || kind === 'poplar') { k.mat('bark', bark).prism(6, h * .018, h * .012, 0, h * .3); const pts = [], w = kind === 'cypress' ? .075 : .11; for (let i = 0; i < 46; i++) { const t = i / 46, a = i * 2.4, r = h * w * Math.sin(Math.PI * Math.min(1, .18 + t * .86)) ** .7; pts.push([Math.sin(a) * r, h * (.08 + t * .88), Math.cos(a) * r]); } k.mat('hedge', pal[0]).shell([[h * w * .4, h * .06], [h * w * .82, h * .25], [h * w * .86, h * .5], [h * w * .5, h * .8], [0, h * .97]], { n: 8 }); k.mat(leaves); spray(k, R, pts, [0, h * .5, 0], h, h * .055, pal, 3, .03); k.post(0, 0, .35, h * .6); return; }
    if (kind === 'pine') { k.mat('bark', bark).prism(7, h * .02, .02, 0, h * .96); k.mat(leaves); const pts = []; for (let l = 0; l < 9; l++) { const y = h * (.16 + l * .088), r = h * .24 * (1 - l / 9.6); for (let i = 0; i < 9 - l * .6; i++) { const a = i / (9 - l * .6 | 0) * 6.283 + l; for (const q of [.45, .9]) pts.push([Math.sin(a) * r * q, y - r * q * .25, Math.cos(a) * r * q]); } } spray(k, R, pts, [0, h * .4, 0], h, h * .062, pal, 2, .04); k.post(0, 0, .3, h); return; }
    const flat = kind === 'umbrella', birch = kind === 'birch', small = kind === 'small' || kind === 'olive' || kind === 'blossom';
    const limb = (p, d, len, r, lvl) => { const path = [p]; let q = p, v = d.clone(); for (let i = 0; i < 4; i++) { v.x += (R() - .5) * .25; v.z += (R() - .5) * .25; v.y += .04; v.normalize(); q = [q[0] + v.x * len / 4, q[1] + v.y * len / 4, q[2] + v.z * len / 4]; path.push(q); } k.mat('bark', bark).tube(path, r, lvl ? 4 : 7, r * .62); if (lvl >= 2) { tips.push(q, path[2]); return; } const n = lvl ? 3 : 5, a0 = R() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; limb(i % 2 && lvl === 0 && !flat ? path[3] : q, new THREE.Vector3(Math.cos(a) * (birch ? .45 : flat ? 1.1 : .75), flat ? .42 : .55 + R() * .5, Math.sin(a) * (birch ? .45 : flat ? 1.1 : .75)).normalize(), len * (flat ? .36 : .62 + R() * .15), r * .5, lvl + 1); } };
    limb([0, -.15, 0], new THREE.Vector3(kind === 'olive' ? .3 : 0, 1, 0), h * (flat ? .66 : small ? .26 : .36), h * (kind === 'olive' ? .045 : .022), 0); k.mat(leaves); spray(k, R, tips, [0, h * (flat ? .85 : .66), 0], h, h * (flat ? .085 : small ? .1 : .085), pal, flat ? 8 : 7, flat ? .13 : .17); k.post(0, 0, Math.max(.2, h * .03), h * .5);
  }, near);
}
function palm(k, h, R) {
  const lean = [(R() - .5) * 1.2, (R() - .5) * 1.2], path = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [lean[0] * t * t, -.1 + h * t, lean[1] * t * t]; }); k.mat('bark', '#9d8763').tube(path, .28, 8, .18); for (let i = 1; i < 10; i++) k.prism(8, .3 - i * .009, .22 - i * .006, path[i][1] - .5, path[i][1] - .1, { x: path[i][0], z: path[i][2], cap: false }); const top = path[9]; k.mat('frond');
  for (let f = 0; f < 26; f++) { const a = f * 2.4, up = 1.15 - f / 26 * 1.7, L = 3 + R() * .8, D = [Math.cos(a), Math.sin(a)], P = t => { const r = L * (t * Math.cos(up * .8) + .1 * t); return [top[0] + D[0] * r, top[1] + .1 + Math.sin(up) * L * t - t * t * 2.1, top[2] + D[1] * r]; }; k.tint(['#7d9450', '#8a9f58', '#6a8445', '#969f5c'][f % 4]); for (let i = 1; i < 12; i++) { const t = i / 12, p = P(t), q = P(t + .055), w = .6 * Math.sin(Math.PI * Math.min(1, t * .9 + .12)); for (const s of [-1, 1]) k.face([p, q, [p[0] - D[1] * s * w + D[0] * .28, p[1] - .22 * w, p[2] + D[0] * s * w + D[1] * .28]], [[D[0] * .3, 1, D[1] * .3], [D[0] * .3, 1, D[1] * .3], [D[0] * .3, 1, D[1] * .3]]); } }
  k.post(0, 0, .35, h);
}

// ---------- birds: the vertex colour's blue channel above 1 marks a wing ----------
export function geo(build) { const k = new Kit(); k.mat('m', '#ffffff'); build(k); const b = k.zones.main.m, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; }
const WING = 'if(color.b>1.5){ float a=iF.x*(position.x>0.?1.:-1.), r=abs(position.x); transformed.x=position.x*cos(a)*iF.y; transformed.y=position.y+r*sin(a*sign(position.x))*iF.y; transformed.z=mix(position.z*.7,position.z,iF.y); } ';
const flapMat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { vertexHead: 'attribute vec2 iF;', vertex: WING, color: 'diffuseColor.rgb*=vec3(vColor.rg,min(vColor.b,1.));if(vColor.b>1.5)diffuseColor.rgb=vec3(vColor.r,vColor.g,vColor.b-2.);', key: 'wing' });
const birdGeo = (body, wing, neck) => geo(k => { k.tint(body); k.ball(0, .1, 0, .055, .06, .12, 8, 6); k.tint(neck); k.ball(0, .17, .1, .032, .05, .035, 6, 5); k.ball(0, .215, .125, .028, .028, .034, 6, 5); k.tint('#3a3230'); k.box(-.006, .2, .15, .006, .212, .18); k.tint(body); k.face([[-.035, .1, -.1], [.035, .1, -.1], [.05, .1, -.22], [-.05, .1, -.22]]); k.tint('#b0503e'); for (const s of [-1, 1]) k.box(s * .02 - .005, 0, 0, s * .02 + .005, .06, .012); k.tint(wing); k.c.b += 2; for (const s of [-1, 1]) k.face([[s * .03, .13, .07], [s * .16, .13, .06], [s * .3, .13, -.05], [s * .14, .13, -.09], [s * .03, .13, -.08]]); });
const COATS = { pigeon: ['#8b8f98', '#a3a7ae', '#4d5b60'], dove: ['#efece4', '#fbfaf6', '#efece4'], gull: ['#f2f2f0', '#b9c0c6', '#f2f2f0'], swift: ['#26221f', '#1d1a18', '#26221f'], egret: ['#fbfaf5', '#ffffff', '#fbfaf5'] };
export class Birds {
  constructor(scene, ground, home, { feet = 'pigeon', sky = 'swift', n = 48, high = 22, centre = [0, 0] } = {}) {
    if (!home.length) n = 0; this.scene = scene; const m = this.m = new THREE.InstancedMesh(birdGeo(...COATS[feet]), flapMat(), Math.max(1, n)); m.count = n; this.f = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 2), 2); m.geometry.setAttribute('iF', this.f); m.castShadow = true; m.frustumCulled = false; scene.add(m);
    const R = rng(77); this.R = R; this.g = ground; this.o = new THREE.Object3D(); this.b = Array.from({ length: n }, (_, i) => { const h = home[i % home.length], x = h[0] + (R() - .5) * 7, z = h[1] + (R() - .5) * 6; return { x, z, y: ground(x, z), a: R() * 6.3, h, st: 0, t: R() * 3, ph: R() * 6, s: 1.1 + R() * .25 }; });
    const N = 24; this.w = new THREE.InstancedMesh(birdGeo(...COATS[sky]), flapMat(), N); this.wf = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.w.geometry.setAttribute('iF', this.wf); this.w.frustumCulled = false; scene.add(this.w); const big = sky === 'swift' ? 1.5 : 2.8; this.slow = sky === 'swift' ? 17 : 7; this.sw = Array.from({ length: N }, () => ({ r: 14 + R() * 38, y: high + R() * 30, sp: (.22 + R() * .2) * (sky === 'swift' ? 1 : .5), ph: R() * 6.3, cx: centre[0] + (R() - .5) * 60, cz: centre[1] + (R() - .5) * 60, w: R() * 5, s: big }));
  }
  update(dt, t, cam, night) {
    const o = this.o, R = this.R; let flew = 0;
    this.b.forEach((b, i) => {
      b.t -= dt; const d = Math.hypot(b.x - cam.x, b.z - cam.z);
      if (b.st === 0) { if (d < 3.4 && cam.y - b.y < 4) { b.st = 1; b.t = 5 + R() * 5; b.a = Math.atan2(b.x - cam.x, b.z - cam.z) + (R() - .5); b.v = 3; flew++; } else if (b.t < 0) { b.t = .5 + R() * 2.5; b.walk = R() < .5; b.a += (R() - .5) * 2; if (Math.hypot(b.x - b.h[0], b.z - b.h[1]) > 5) b.a = Math.atan2(b.h[0] - b.x, b.h[1] - b.z); } if (b.walk) { b.x += Math.sin(b.a) * dt * .35; b.z += Math.cos(b.a) * dt * .35; } b.y = this.g(b.x, b.z); }
      else { b.v = Math.min(8, b.v + dt * 5); const land = b.t < 0, tx = b.h[0] - b.x, tz = b.h[1] - b.z, want = land ? Math.atan2(tx, tz) : b.a + .9, da = ((want - b.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; b.a += Math.max(-1.6, Math.min(1.6, da)) * dt * (land ? 1.8 : .8); b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt; const dist = Math.hypot(tx, tz), gy = this.g(b.x, b.z), goal = land ? gy + Math.min(11, Math.max(0, dist - 3) * .6) : gy + 9 + (i % 5); b.y += (goal - b.y) * dt * (land ? 1.4 : .9); if (land && dist < 5 && b.y - gy < .5) { b.st = 0; b.t = 1; b.walk = false; } }
      const peck = b.st === 0 && !b.walk ? Math.max(0, Math.sin(t * 5 + b.ph) - .3) * .7 : 0; o.position.set(b.x, b.y, b.z); o.rotation.set(peck, b.a, 0, 'YXZ'); o.scale.setScalar(b.s * 1.25); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.f.setXY(i, b.st ? Math.sin(t * 26 + b.ph) * .9 : 0, b.st ? 1 : .22);
    });
    this.m.instanceMatrix.needsUpdate = this.f.needsUpdate = true; this.w.visible = night < .6;
    if (this.w.visible) { this.sw.forEach((s, i) => { const a = t * s.sp + s.ph, r = s.r * (1 + .3 * Math.sin(a * 1.7 + s.w)); o.position.set(s.cx + Math.cos(a) * r, s.y + Math.sin(a * 2.3 + s.w) * 5, s.cz + Math.sin(a) * r * .8); o.rotation.set(0, -a, .6, 'YXZ'); o.scale.setScalar(s.s); o.updateMatrix(); this.w.setMatrixAt(i, o.matrix); this.wf.setXY(i, Math.sin(t * this.slow + s.w) * .5 * (Math.sin(t * .8 + s.w) > 0 ? 1 : .1), 1); }); this.w.instanceMatrix.needsUpdate = this.wf.needsUpdate = true; }
    return flew;
  }
  dispose() { for (const m of [this.m, this.w]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}
