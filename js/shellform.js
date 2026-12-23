// The cosmic shell: its form, its skins and the room behind the mirror. js/shell.js plays the walk through it.
import * as THREE from 'three';
import { bust } from './bust.js';

const TAU = Math.PI * 2, { lerp, clamp, smoothstep } = THREE.MathUtils;

// Both the outside and the inside are a cone wound into whorls. n counts whorls from the mouth, and every whorl is q times the size of the one before.
const spiral = ({ R, L, q, narrow = 1, lift = 0, turns }) => {
  const z = n => L * (1 - q ** n) / (1 - q), size = n => R * q ** n, y = n => size(n) + lift * (n / turns) ** 2;
  return { z, size, y, turns, point(n, a, pinch) { const w = n + a / TAU, f = w - Math.floor(w), near = smoothstep(n, 0, .5), swell = lerp(1, 1 - pinch + pinch * Math.sin(Math.PI * clamp(f, 0, 1)) ** .5, near), r = size(n) * swell; return [Math.sin(a) * r * lerp(1, narrow, clamp(n / turns, 0, 1)), y(n) - Math.cos(a) * r, -z(n)]; } };
};
export const OUT = spiral({ R: 3.4, L: 4.3, q: .79, lift: 1.1, turns: 11 }), IN = spiral({ R: 2.6, L: 3.3, q: .861, narrow: .62, turns: 7 }), START = -.35;
export const DOOR = { x: 1.12, y: 1.66, cy: 1.8 }, MIRROR = START - IN.z(IN.turns);
export const floorAt = n => IN.y(n) - IN.size(n) * .93, whorlAt = z => Math.log(Math.max(.02, 1 - (START - z) * (1 - .861) / 3.3)) / Math.log(.861);

// A skin laid along the seams, so that they stay sharp. tile holds the place on the skin: whorls along, turns around.
function skin(form, { rows, cols, pinch, inward = false }) {
  const pos = [], nor = [], tile = [], idx = [], T = form.turns, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), H = Math.round(rows * (T + 1));
  for (let i = 0; i <= H; i++) for (let j = 0; j <= cols; j++) {
    const ang = j / cols * TAU, w = i / rows, n = clamp(w - j / cols, 0, T), e = .002, f = w - Math.floor(w), side = f < .01 ? 1 : -1, p = form.point(n, ang, pinch); // beside a seam, look away from it for the slope
    a.set(...p); b.set(...form.point(n + e * side, ang, pinch)).sub(a).multiplyScalar(side); c.set(...form.point(n - e * side * 0, ang + e, pinch)).sub(a); const N = b.cross(c).normalize(); if (!inward) N.negate(); if (N.lengthSq() < .5) N.set(0, 1, 0);
    pos.push(...p); nor.push(N.x, N.y, N.z); tile.push(n + j / cols, j / cols);
  }
  const W = cols + 1; for (let i = 0; i < H; i++) for (let j = 0; j < cols; j++) { const k = i * W + j; inward ? idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W) : idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  return geometry(pos, nor, tile, idx);
}
function geometry(pos, nor, tile, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tile', new THREE.Float32BufferAttribute(tile, 2)); g.setIndex(idx); return g; }
// The rounded lip that closes the mouth of a spiral down to the oval of the door. bulge pushes it out.
function lip(form, { bulge, rows = 22, cols = 144, z = 0, inward = false, out = 1 }) {
  const pos = [], tile = [], idx = [], P = (s, a) => { const o = form.point(0, a, 0), e = [Math.sin(a) * DOOR.x, DOOR.cy - Math.cos(a) * DOOR.y], k = s * s * (3 - 2 * s) * .35 + s * .65; return [lerp(o[0] * out, e[0], k), lerp((o[1] - form.y(0)) * out + form.y(0), e[1], k), z + bulge * Math.sin(Math.PI * Math.min(1, s * 1.02)) ** .7]; };
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { pos.push(...P(i / rows, j / cols * TAU)); tile.push(-i / rows * .55, j / cols); }
  const W = cols + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const k = i * W + j; inward ? idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1) : idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  const g = geometry(pos, pos, tile, idx); g.computeVertexNormals(); return g;
}

// ---------- light and sky, shared by everything outside ----------
const SKY = /* glsl */`
  float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.17)); }
  float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
  float fbm(vec2 p) { return ns(p) * .5 + ns(p * 2.1 + 7.) * .27 + ns(p * 4.3 + 3.) * .15 + ns(p * 8.7) * .08; }
  vec3 rainbow(float t) { return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
  float panel(vec3 d, vec3 to, float inner, float outer) { return smoothstep(outer, inner, dot(d, normalize(to))); }
  // Night, a cloud of stars and a few large soft lamps that only the mirrors can see.
  vec3 heaven(vec3 d) { float up = max(d.y, 0.); vec3 c = mix(vec3(.016, .03, .06), vec3(.003, .004, .012), smoothstep(0., .55, up)); c += vec3(.05, .09, .13) * exp(-abs(d.y) * 9.); vec2 q = d.xz / (abs(d.y) + .55); float n = fbm(q * 2.2 + 3.), band = exp(-pow(q.x * .8 + q.y * .6 - .2, 2.) * 2.6); c += band * n * n * vec3(.2, .12, .3) * 1.1 + band * pow(fbm(q * 3.7 + 9.), 3.) * vec3(.1, .34, .42); return c; }
  vec3 stars(vec3 d) { vec2 q = d.xz / (abs(d.y) + .55) * 95., i = floor(q), o = h2(i) * .7 + .15; float s = h1(i + 5.); return vec3(.8, .88, 1.) * smoothstep(.17 * s, 0., length(fract(q) - o)) * step(.9, s) * (s - .87) * 9. * smoothstep(.02, .2, d.y); }
  vec3 seen(vec3 d) { vec3 c = heaven(vec3(d.x, abs(d.y), d.z)) * 1.7; c += vec3(1.5, 1.65, 1.8) * panel(d, vec3(-.7, .75, .75), .97, .9); c += vec3(1.3, .2, .75) * panel(d, vec3(.9, .28, .5), .95, .72) * .6; c += vec3(.1, .7, 1.) * panel(d, vec3(-1., .1, -.2), .94, .66) * .75; c += vec3(1.2, .66, .2) * panel(d, vec3(.15, .16, 1.), .97, .82) * .55; c += vec3(.4, .3, 1.) * panel(d, vec3(.3, 1., -.6), .95, .7) * .7; return c; }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const VERT = /* glsl */`attribute vec2 tile; varying vec2 vT; varying vec3 vP, vN; void main() { vT = tile; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`;
const shader = (uniforms, fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: fragmentShader + END + '}', ...more });

// Pieces of stained glass, mirror and chrome in dark lead. Every piece sits at its own slight angle, so that each one shows another part of the night.
const mosaic = U => shader(U, /* glsl */`varying vec2 vT; varying vec3 vP, vN; uniform float uTime, uLamp, uDim; ${SKY}
  const vec2 N = vec2(13., 78.);
  vec2 own(vec2 c) { float k = floor(c.y / N.y); return c - k * vec2(vP.z < 0. ? N.x : 0., N.y); } // the skin closes on itself one whorl further on
  void main() {
    vec2 p = vT * N, i = floor(p), f = fract(p), best = vec2(0.), at = vec2(0.); float d1 = 9., edge = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + .12 + .76 * h2(own(i + g)) - f; float d = dot(r, r); if (d < d1) { d1 = d; best = r; at = g; } }
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = at + vec2(x, y), r = g + .12 + .76 * h2(own(i + g)) - f; if (dot(best - r, best - r) > .0001) edge = min(edge, dot(.5 * (best + r), normalize(r - best))); }
    vec2 id = own(i + at); float kind = h1(id + 3.3), a = h1(id + 8.1), px = length(fwidth(p)), far = smoothstep(.5, 1.6, px);
    vec3 V = normalize(vP - cameraPosition), M = normalize(vN), n = normalize(M + (vec3(h1(id), h1(id + 1.7), h1(id + 2.9)) - .5) * .42 * (1. - far * .7) + vec3(best.x, best.y, 0.) * .08), R = reflect(V, n);
    float fres = pow(1. - max(dot(-V, n), 0.), 4.), seam = vP.z < 0. ? smoothstep(.0, .035, min(fract(vT.x), 1. - fract(vT.x))) : 1.; vec3 E = seen(R), holo = rainbow(dot(R, vec3(.9, .6, .4)) * 1.5 + a * .5 + vT.x * .15 + uTime * .02), c;
    vec3 jewel = a < .2 ? vec3(.75, .03, .1) : a < .4 ? vec3(.03, .16, .85) : a < .56 ? vec3(.0, .55, .38) : a < .72 ? vec3(.95, .42, .04) : a < .86 ? vec3(.42, .06, .7) : vec3(.05, .6, .8);
    vec3 glass = jewel * (.12 + .16 * ns(p * 1.4) + .1 * max(dot(M, normalize(vec3(-.5, .8, .6))), 0.)) + E * (.1 + .9 * fres) + jewel * E * .7, mirror = E * vec3(.93, .97, 1.) * 1.05 + holo * .035, chrome = E * mix(vec3(.8), holo * 1.5, .62) + holo * holo * .06;
    c = kind < .4 ? glass : kind < .7 ? mirror : chrome; c += pow(max(h1(id + floor(uTime * .4 + a * 9.)) - .985, 0.) * 66., 2.) * sin(3.1416 * fract(uTime * .4 + a * 9.)) * holo * .9 * (1. - far); // now and then one catches a star
    c *= uDim * mix(1., 1.25, uDim); vec3 lamp = vec3(0., 4.1, 1.7) - vP; float near = uLamp / (1. + dot(lamp, lamp) * 1.1) * max(dot(M, normalize(lamp)), 0.); c += near * (kind < .4 ? jewel : vec3(.8, .75, .68)) * .9;
    float line = smoothstep(.028 + px * .3, .05 + px * .9, edge); vec3 lead = vec3(.012, .013, .017) + E * .06; c = mix(lead, c, mix(line, .8, far)); c = mix(vec3(.004) + E * .12, c, seam); gl_FragColor = vec4(c, 1.);`);

const dome = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vD; ${SKY} void main() { vec3 d = normalize(vD), q = vec3(d.x, abs(d.y), d.z); gl_FragColor = vec4(heaven(q) + stars(q), 1.); ${END} }` });
// Still black water. What stands on it is built a second time upside down, and seen through this.
const water = U => shader(U, /* glsl */`varying vec2 vT; varying vec3 vP, vN; uniform float uTime, uLamp; ${SKY} void main() { vec3 v = normalize(cameraPosition - vP); float d = length(vP.xz - vec2(0., -8.)), r = ns(vP.xz * 2.4 + uTime * .12) * .5 + ns(vP.xz * 7. - uTime * .2) * .5; float a = mix(.9, .42, pow(1. - v.y, 3.)) + (r - .5) * .16; vec2 q = vP.xz - vec2(0., 1.9); vec3 c = heaven(vec3(-v.x, v.y, -v.z)) * .4 + vec3(.5, .44, .36) * uLamp * .09 / (1. + dot(q, q) * .7) * (.7 + r * .6); gl_FragColor = vec4(c, mix(a, 1., smoothstep(30., 90., d)));`, { transparent: true });

// Redrawn once the font has arrived.
function engraving(c) {
  const g = c.getContext('2d'); c.width = 1024; c.height = 1518; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1518); g.strokeStyle = g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const line = (text, y, size, gap) => { g.font = `${size}px Marcellus, serif`; const W = [...text].map(t => g.measureText(t).width + gap), all = W.reduce((s, w) => s + w, -gap); let x = 512 - all / 2; [...text].forEach((t, i) => { g.fillText(t, x + (W[i] - gap) / 2, y); x += W[i]; }); };
  line('ENTER', 560, 104, 34); line('THE', 690, 66, 30); line('COSMIC', 826, 122, 30); line('SHELL', 976, 122, 40);
  g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 260; i++) { const a = i / 260 * TAU * 3.1, r = 7 * Math.exp(a * .125), x = 512 + Math.cos(a) * r, y = 318 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.lineWidth = 3; g.beginPath(); g.ellipse(512, 759, 455, 700, 0, 0, TAU); g.stroke(); return c;
}
const silver = (U, map) => shader({ ...U, uMap: { value: map } }, /* glsl */`varying vec2 vT; varying vec3 vP, vN; uniform float uTime, uLamp; uniform sampler2D uMap; ${SKY}
  void main() { vec2 o = (vT - .5) * 2.; if (dot(o, o) > 1.12) discard; if (!gl_FrontFacing) { gl_FragColor = vec4(.0006, .0006, .0007, 1.); ${END} return; }
    vec2 e = vec2(.0016, .0011); float m = texture2D(uMap, vT).r, gx = texture2D(uMap, vT + vec2(e.x, 0.)).r - texture2D(uMap, vT - vec2(e.x, 0.)).r, gy = texture2D(uMap, vT + vec2(0., e.y)).r - texture2D(uMap, vT - vec2(0., e.y)).r;
    float brush = ns(vec2(vT.x * 900., vT.y * 7.)) - .5, wave = ns(vT * vec2(3., 4.)) - .5; vec3 V = normalize(vP - cameraPosition), n = normalize(vec3(brush * .1 + wave * .16 + gx * .8, wave * .12 + gy * .8, 1.)), R = reflect(V, n), l = vec3(0., 3.75, .95) - vP;
    float far = 1. / (.45 + dot(l, l) * .55), hit = max(dot(n, normalize(l)), 0.), glint = pow(max(dot(R, normalize(l)), 0.), 9.); vec3 c = seen(R) * .34 + vec3(.02, .023, .028) + uLamp * vec3(1., .93, .82) * far * (hit * .34 + glint * .7);
    c += rainbow(dot(R, vec3(.8, .5, .3)) + vT.y) * .018; c *= mix(1., .1, m); c += max(-gy, 0.) * vec3(1., .95, .86) * (.08 + uLamp * far * .5); float mid = abs(vT.x - .5); c *= smoothstep(.0, .0022, mid) * .85 + .15; gl_FragColor = vec4(c, 1.);`, { side: THREE.DoubleSide });

// ---------- inside ----------
// Sound foam in soft pyramids, painted a black that gives almost nothing back. The only lamps are threads of light in the seams, and they come with the skin.
const FOAM = /* glsl */`varying vec2 vT; varying vec3 vP, vN; uniform float uTime, uSeam, uGap, uEnd, uDawn; uniform vec3 uLid; ${SKY}
  void main() {
    vec2 p = vT * vec2(12., 54.), f = fract(p) - .5; float w = vT.x, s = fract(w), k = floor(w + .5), side = s < .5 ? 1. : -1., d = min(s, 1. - s), top = 1. - max(abs(f.x), abs(f.y)) * 2., px = length(fwidth(p)), clear = 1. - smoothstep(.35, 1.1, px);
    vec2 slope = abs(f.x) > abs(f.y) ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y)); slope *= smoothstep(0., .22, top) * smoothstep(1., .72, top) * clear; float grain = (ns(p * 26.) - .5) * clear, pit = mix(.62, smoothstep(-.1, .75, top), clear);
    float size = pow(.861, max(w - .5, 0.)), on = k > .5 && k < 3.5 ? uSeam * (k < 1.5 ? 1. : k < 2.5 ? .55 : .26) : 0.; vec3 warm = vec3(1., .82, .62);
    float reach = exp(-d * 8.) * .7 + exp(-d * 2.6) * .16, face = .62 + .55 * slope.x * -side + .2 * slope.y; vec3 c = warm * on * reach * face * .34; // light from the nearest seam
    float o = k + side; on = o > .5 && o < 3.5 ? uSeam * (o < 1.5 ? 1. : o < 2.5 ? .55 : .26) : 0.; c += warm * on * exp(-(1. - d) * 2.6) * .16 * (.62 - .55 * slope.x * -side) * .34;
    vec3 N = normalize(vN + vec3(slope.y, 0., slope.x) * .7), l = vec3(0., 1.8, .1) - vP; c += vec3(.55, .7, 1.) * uGap * max(dot(N, normalize(l)) * .8 + .2, 0.) / (1.2 + dot(l, l) * .3) * .4; // night through the closing door
    l = uLid - vP; float near = dot(l, l); c += vec3(1., .86, .7) * uEnd * max(dot(N, normalize(l)) * .75 + .25, 0.) / (.25 + near * 1.5) * .06; l = vec3(0., 1.1, ${(MIRROR - .3).toFixed(2)}) - vP; c += vec3(.95, .98, 1.) * uDawn * max(dot(N, normalize(l)) * .7 + .3, 0.) / (.4 + dot(l, l) * .35) * .3;
    c *= pit * (1. + grain * .5); k = floor(w + .5); on = k > .5 && k < 3.5 ? uSeam * (k < 1.5 ? 1. : k < 2.5 ? .55 : .26) : 0.; float thread = smoothstep(.007 + fwidth(w), .002, d); c = mix(c, warm * on * .62, thread * step(.001, on)); gl_FragColor = vec4(c, 1.);`;

export class ShellForm {
  constructor() {
    this.scene = new THREE.Scene(); this.behind = new THREE.Scene(); this.U = { uTime: { value: 0 }, uLamp: { value: 0 }, uDim: { value: 1 }, uSeam: { value: 1 }, uGap: { value: 0 }, uEnd: { value: 0 }, uDawn: { value: 0 }, uLid: { value: new THREE.Vector3(0, 1.72, MIRROR + .55) } };
    const S = this.scene, U = this.U, mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; }; this.night = new THREE.Group(); this.hollow = new THREE.Group(); S.add(this.night, this.hollow); S.background = new THREE.Color(0);
    // outside
    this.words = new THREE.CanvasTexture(engraving(document.createElement('canvas'))); this.words.anisotropy = 8;
    const skinMat = mosaic(U), body = new THREE.Group(), leafMat = silver(U, this.words), leafGeo = s => { const x0 = s < 0 ? -1.2 : 0, x1 = s < 0 ? 0 : 1.2, y0 = 0, y1 = 3.6, X = x => .5 + x / (DOOR.x * 2 + .1), Y = y => .5 + (y - DOOR.cy) / (DOOR.y * 2 + .1); return geometry([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [X(x0), Y(y0), X(x1), Y(y0), X(x1), Y(y1), X(x0), Y(y1)], [0, 1, 2, 0, 2, 3]); };
    this.coat = []; body.add(mesh(skin(OUT, { rows: 22, cols: 112, pinch: .24 }), skinMat), mesh(lip(OUT, { bulge: .75 }), skinMat)); const L = [leafGeo(-1), leafGeo(1)]; this.leaves = []; const doors = () => L.map((g, i) => { const m = mesh(g, leafMat); m.position.z = -.04; m.userData.side = i ? 1 : -1; this.leaves.push(m); return m; });
    const under = body.clone(); this.coat.push(body.children[0], under.children[0]); body.add(...doors()); under.add(...doors()); under.scale.y = -1; const sky = mesh(new THREE.SphereGeometry(400, 32, 20), dome()); sky.renderOrder = -2; const W = 260, sea = mesh(geometry([-W, 0, -W, W, 0, -W, W, 0, W, -W, 0, W], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], [0, 2, 1, 0, 3, 2]), water(U)); this.night.add(sky, body, under, sea);
    // inside: the front wall is only seen when you look back
    const foam = shader(U, FOAM), tunnel = mesh(skin(IN, { rows: 26, cols: 108, pinch: .2, inward: true }), foam); tunnel.position.z = START; const wall = mesh(lip(IN, { bulge: 0, z: START, inward: true, out: 1.02 }), foam), sleeve = mesh(this.sleeve(), foam); this.hollow.add(tunnel, wall, sleeve);
    // the mirror: a second room behind the glass, turned round, drawn first and shown on two sliding leaves
    const twin = mesh(tunnel.geometry, foam); twin.scale.z = -1; twin.position.z = 2 * MIRROR - START; this.behind.add(twin); this.behind.background = new THREE.Color(0); this.target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    this.glassU = { uMap: { value: this.target.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uOn: { value: 0 }, uEdge: { value: 0 } }; const glass = shader(this.glassU, 'varying vec2 vT; varying vec3 vP, vN; uniform sampler2D uMap; uniform vec2 uRes; uniform float uOn, uEdge; void main() { vec3 c = texture2D(uMap, gl_FragCoord.xy / uRes).rgb * vec3(.93, .97, 1.); c += vec3(.8, .9, 1.) * smoothstep(.0025, .0, vT.x) * uEdge; gl_FragColor = vec4(c * uOn, 1.);');
    this.panes = [-1, 1].map(s => { const g = geometry(s < 0 ? [-2, -1, 0, 0, -1, 0, 0, 4, 0, -2, 4, 0] : [0, -1, 0, 2, -1, 0, 2, 4, 0, 0, 4, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], s < 0 ? [2, 0, 0, 0, 0, 1, 2, 1] : [0, 0, 2, 0, 2, 1, 0, 1], [0, 1, 2, 0, 2, 3]), m = mesh(g, glass); m.position.z = MIRROR + .02; m.userData.side = s; this.hollow.add(m); return m; });
    this.beyond = mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ color: '#f4f5f2', toneMapped: false })); this.beyond.position.set(0, 1.4, MIRROR - .6); this.beyond.visible = false; this.hollow.add(this.beyond);
    this.key = new THREE.PointLight('#ffdcb4', 0, 0, 2); this.key.position.set(.42, 2.02, MIRROR - .3); this.rim = new THREE.PointLight('#8fb4ff', 0, 0, 2); this.rim.position.set(-.62, 1.9, MIRROR - 1.5); this.fill = new THREE.HemisphereLight('#aab4c8', '#241c18', 0); this.behind.add(this.key, this.rim, this.fill);
  }
  // The thickness of the wall around the door, from the silver to the foam.
  sleeve() { const pos = [], nor = [], tile = [], idx = [], n = 96; for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.sin(a), y = -Math.cos(a); for (const z of [-.06, START]) { pos.push(x * DOOR.x, DOOR.cy + y * DOOR.y, z); nor.push(-x, -y, 0); tile.push(z < -.2 ? .3 : .45, i / n); } } for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } return geometry(pos, nor, tile, idx); }
  engrave() { engraving(this.words.image); this.words.needsUpdate = true; }
  door(open) { for (const l of this.leaves) l.position.x = l.userData.side * open * 1.2; }
  within(on) { for (const c of this.coat) c.visible = !on; } // the inside tapers more slowly than the outside, and would show through
  end(on) { for (const p of this.panes) p.visible = on; if (!on) this.beyond.visible = false; } // seen through the shell from outside, otherwise
  part(open) { this.glassU.uEdge.value = Math.min(.5, .012 + open * 4); for (const p of this.panes) p.position.x = p.userData.side * open * 1.1; }
  // Someone to look back at you, made only when needed: your own camera picture, or a stranger who moves as you do.
  other() { if (!this.figure) { this.figure = bust(); this.behind.add(this.figure); } return this.figure; }
  picture(video) {
    if (!this.film) { this.film = new THREE.VideoTexture(video); this.film.colorSpace = THREE.SRGBColorSpace; const m = shader({ uMap: { value: this.film }, uRatio: { value: 1 }, uOn: { value: 0 } }, 'varying vec2 vT; varying vec3 vP, vN; uniform sampler2D uMap; uniform float uRatio, uOn; void main() { vec2 q = vT - .5; vec3 c = texture2D(uMap, vec2(.5 - q.x * uRatio, .5 + q.y)).rgb; float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, .55) * vec3(1.04, .98, .9); c = c * .62 * uOn * smoothstep(.49, .16, length(q)); gl_FragColor = vec4(c, 1.);'); this.screen = new THREE.Mesh(geometry([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]), m); m.blending = THREE.AdditiveBlending; m.transparent = true; m.depthTest = false; this.behind.add(this.screen); }
    return this.screen;
  }
  render(renderer, cam, mirror) {
    if (mirror) { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (this.target.width !== s.x || this.target.height !== s.y) this.target.setSize(s.x, s.y); this.glassU.uRes.value.copy(s); renderer.setRenderTarget(this.target); renderer.render(this.behind, cam); renderer.setRenderTarget(null); }
    renderer.render(this.scene, cam);
  }
  dispose() { const seen = new Set(); for (const s of [this.scene, this.behind]) s.traverse(o => { for (const x of [o.geometry, o.material]) if (x && !seen.has(x)) { seen.add(x); x.dispose(); } if (o.material?.uniforms?.uMap?.value?.isCanvasTexture) o.material.uniforms.uMap.value.dispose(); }); this.film?.dispose(); this.target.dispose(); }
}
