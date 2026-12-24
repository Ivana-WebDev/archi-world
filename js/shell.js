// The cosmic shell, a pavilion by Ivana Beshlikj Zdravkovska: the walk into the dark that comes before the four futures.
// It plays by itself, like a film. You open the door, you may look about you, and you can leave at any moment.
import * as THREE from 'three';
import { ShellForm, IN, DOOR, MIRROR, START, floorAt, whorlAt } from './shellform.js';
import { VISIONS } from './visions.js';

const { lerp, clamp, smoothstep, smootherstep } = THREE.MathUtils, ramp = (t, a, b) => smoothstep(t, a, b), hump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
// Seconds after the door has been touched.
export const T = { shut: 10.6, dark: 31, storm: 90, still: 97, bump: 98.4, light: 102, words: [106.5, 113.5], open: 121, white: 126, end: 128.5 };
const LAST = ['Every future could come from within you. From your own choices, your consciousness, your empathy.', 'Which future are you building?'];

// How fast the heart goes. It never beats three times a second, so the pictures that come with it never flash that fast.
const rate = t => { const v = VISIONS.find(v => t >= v.from - 1 && t < v.to); return v ? v.pulse : t < T.dark ? 62 : t < T.storm ? 70 : t < T.still ? 130 : t < T.light ? 84 : 60; };
export const BEATS = (() => { const b = []; for (let t = T.shut + .8; t < T.white; t += 60 / rate(t)) b.push(t); return b; })();
// Where you are on the way in, as distance along z. The steps are slower in the dark.
const WAY = [[0, 3.6], [3.2, 3.6], [7.4, -1.5], [13, -1.7], [T.dark, START - IN.z(2.75)], [T.storm, START - IN.z(5.6)], [T.bump, MIRROR + .52], [T.bump + 1.6, MIRROR + .8], [T.open + 1.5, MIRROR + .74], [T.end, MIRROR - 1.2]];
const along = t => { let i = 1; while (i < WAY.length - 1 && t > WAY[i][0]) i++; const [a, x] = WAY[i - 1], [b, y] = WAY[i], k = clamp((t - a) / (b - a), 0, 1); return lerp(x, y, i === 4 || i === 5 ? k : k * k * (3 - 2 * k)); };

// ---------- what you hear: the night outside, the door, and then nothing but your own heart ----------
class Pulse {
  constructor(on) { this.on = on; const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; this.out = G(on ? .9 : 0, c.destination); this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.air = G(0, this.out); this.hiss('lowpass', 340, .4, this.air); this.hiss('bandpass', 900, .06, this.air); for (const [f, v] of [[196, .02], [294.4, .014], [441, .008]]) { const o = c.createOscillator(), g = G(v, this.air), l = c.createOscillator(), lg = G(v * .8, g.gain); o.frequency.value = f; l.frequency.value = .07 + f / 5000; l.connect(lg); o.connect(g); o.start(); l.start(); } }
  hiss(type, f, v, to, len = 0) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = v; s.connect(b); b.connect(g); g.connect(to); s.start(); if (len) s.stop(c.currentTime + len); return [g, b]; }
  outside(v) { this.air.gain.setTargetAtTime(v, this.c.currentTime, .12); }
  thump(f, f1, v, at, len) { const c = this.c, t = c.currentTime + at; for (const [r, a] of [[1, 1], [2.02, .34], [3.1, .1]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * r, t); o.frequency.exponentialRampToValueAtTime(f1 * r, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + .02); } }
  beat(v, gap) { this.thump(66, 40, v * .74, 0, .2); this.thump(82, 48, v * .46, gap, .16); }
  slide(len) { const c = this.c, t = c.currentTime, [g, b] = this.hiss('lowpass', 190, 0, this.out, len + .4); g.gain.linearRampToValueAtTime(.5, t + .4); g.gain.setValueAtTime(.5, t + len - .25); g.gain.linearRampToValueAtTime(0, t + len); b.frequency.linearRampToValueAtTime(110, t + len); }
  mute(on) { this.on = !on; this.out.gain.setTargetAtTime(on ? 0 : .9, this.c.currentTime, .05); }
  end() { this.out.gain.setTargetAtTime(0, this.c.currentTime, .4); setTimeout(() => this.c.close().catch(() => {}), 2500); }
}

// ---------- the pictures in the dark ----------
const FLASH = /* glsl */`varying vec2 v; uniform sampler2D uA, uB; uniform float uGlow, uMix, uLook, uZoom, uRatio, uRa, uRb, uSeed, uKick; 
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  vec3 pic(sampler2D m, float r, vec2 q) { q *= r > uRatio ? vec2(uRatio / r, 1.) : vec2(1., r / uRatio); q = q / uZoom + .5; float s = .004 * uKick; return vec3(texture2D(m, q + vec2(s, 0.)).r, texture2D(m, q).g, texture2D(m, q - vec2(s, 0.)).b); }
  void main() { vec2 q = v - .5; q += (vec2(n(v * 3. + uSeed), n(v * 3. + uSeed + 40.)) - .5) * .03 * (1. - uGlow); vec3 c = mix(pic(uA, uRa, q), pic(uB, uRb, q), uMix); float g = dot(c, vec3(.3, .59, .11));
    vec3 a = mix(vec3(g), c, .3) * vec3(1.02, .97, .86), b = mix(vec3(g), c, 1.25) * vec3(1.03, 1.05, .92) * 1.12, w = mix(vec3(g), c, .5); w = pow(max(w, 0.), vec3(1.35)) * vec3(1.34, 1.12, .98); vec3 u = mix(vec3(g), c, 1.05) * vec3(.94, 1.03, 1.16) * 1.1; c = uLook < .5 ? a : uLook < 1.5 ? b : uLook < 2.5 ? w : u;
    float edge = length(q * vec2(1.05, 1.2)) + (n(v * 4.5 + uSeed) - .5) * .3 + (n(v * 14. + uSeed) - .5) * .09, mask = smoothstep(.62, .2, edge / (.55 + .5 * uGlow)); c *= mask * uGlow; c += (h(v * 900. + uSeed) - .5) * .06 * uGlow * mask; gl_FragColor = vec4(max(c, 0.), 1.); }`;
class Flashes {
  constructor() { const load = new THREE.TextureLoader(), none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true; this.none = none; this.sets = VISIONS.map(v => v.pictures.map(p => load.load(`visions/${p}.jpg`, undefined, undefined, () => {})));
    this.u = { uA: { value: none }, uB: { value: none }, uGlow: { value: 0 }, uMix: { value: 1 }, uLook: { value: 0 }, uZoom: { value: 1 }, uRatio: { value: 1 }, uRa: { value: 1 }, uRb: { value: 1 }, uSeed: { value: 0 }, uKick: { value: 0 } }; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FLASH, depthTest: false, depthWrite: false, toneMapped: false })); m.frustumCulled = false; this.scene.add(m); }
  // The picture for beat number i of a run; every beat brings the next one.
  show(set, i, look, age, gap, zoom, calm, power) {
    const L = this.sets[set].filter(t => t.image?.width), u = this.u; if (!L.length || power <= 0) { u.uGlow.value = 0; return; } const b = L[i % L.length], a = L[(i + L.length - 1) % L.length], r = t => t.image.width / t.image.height; u.uA.value = a; u.uB.value = b; u.uRa.value = r(a); u.uRb.value = r(b); u.uLook.value = look; u.uSeed.value = i * 7.3 % 50; u.uZoom.value = zoom;
    const k = age / gap, on = calm ? 1 : ramp(age, 0, .09); u.uMix.value = calm ? ramp(k, 0, .8) : on; u.uKick.value = calm ? 0 : Math.exp(-age * 7); u.uGlow.value = power * (calm ? .75 : lerp(.34, 1, on * Math.exp(-Math.max(0, age - .09) * 1.7)));
  }
  dispose() { for (const t of this.sets.flat()) t.dispose(); this.none.dispose(); this.scene.children[0].geometry.dispose(); this.scene.children[0].material.dispose(); }
}

export class CosmicShell {
  // onStart quiets the world, onEnd(skipped) opens what lies behind the shell.
  constructor({ root, view, renderer, calm, onStart, onEnd, heard }) {
    Object.assign(this, { root, view, renderer, calm, onStart, onEnd, heard, open: false }); this.$ = id => root.querySelector('#sh-' + id); this.cam = new THREE.PerspectiveCamera(45, 1, .05, 900); this.look = { x: 0, y: 0, tx: 0, ty: 0 }; this.idle = 0;
    this.$('skip').onclick = () => this.finish(); this.$('door').onclick = () => this.enter(); this.$('sound').onclick = () => { this.loud = !this.loud; this.pulse?.mute(!this.loud); this.label(); };
    root.addEventListener('keydown', e => { e.stopPropagation(); this.idle = 0; if (e.key === 'Escape') this.finish(); });
    root.addEventListener('pointermove', e => { this.idle = 0; this.look.tx = e.clientX / innerWidth * 2 - 1; this.look.ty = e.clientY / innerHeight * 2 - 1; }); root.addEventListener('pointerdown', () => { this.idle = 0; });
  }
  label() { this.$('sound').textContent = this.loud ? 'Sound on' : 'Sound off'; this.$('sound').setAttribute('aria-pressed', this.loud); }
  // atDoor: skip the approach, for someone who has already seen it.
  start(atDoor = false) {
    if (this.open) return; this.open = true; this.t = atDoor ? 15 : 0; this.at = null; this.beat = -1; this.said = ''; this.cues = new Set(); this.wasMapping = this.renderer.toneMappingExposure; this.renderer.toneMappingExposure = 1; this.form = new ShellForm(); this.flashes = new Flashes(); this.loud = this.heard(); this.label(); document.fonts?.load('100px Marcellus').then(() => { if (this.open && !this.engraved) { this.engraved = true; this.form.engrave(); } }).catch(() => {});
    this.root.hidden = false; this.root.className = ''; this.root.inert = false; document.body.classList.add('shelled'); for (const id of ['say', 'camera']) this.$(id).textContent = ''; this.$('gate').inert = true; this.$('white').style.opacity = 0; this.onStart(); try { this.pulse = new Pulse(this.loud); this.pulse.outside(.5); } catch { this.pulse = null; } this.$('skip').focus({ preventScroll: true }); this.form.other(); this.form.figure.visible = false;
  }
  // A touch on the silver door. The mirror at the end asks for the camera now, because later it is dark.
  async enter() {
    if (this.at !== null || this.asking || !this.open) return; this.asking = true; this.pulse?.c.resume(); this.root.classList.add('asking'); this.$('camera').textContent = 'Waiting for your answer about the camera'; let stream = null;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }); } catch { /* refused, missing or not allowed here: someone else will stand in the mirror */ }
    this.asking = false; if (!this.open || this.at !== null) { stream?.getTracks().forEach(t => t.stop()); return; } this.root.classList.remove('asking'); this.$('camera').textContent = ''; if (stream) { this.stream = stream; this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream }); this.video.play().catch(() => {}); this.$('camera').textContent = 'Camera on, seen only by you'; }
    this.at = 0; this.root.classList.add('inside'); this.root.classList.remove('gate'); this.$('gate').inert = true; this.root.focus({ preventScroll: true });
  }
  finish() {
    if (!this.open) return; this.open = false; const skipped = !(this.at >= T.white); this.stream?.getTracks().forEach(t => t.stop()); if (this.video) this.video.srcObject = null; this.stream = this.video = null; this.pulse?.end(); this.pulse = null; this.root.classList.remove('gate', 'asking'); this.root.classList.add('gone'); this.root.inert = true; this.onEnd(skipped); this.renderer.toneMappingExposure = this.wasMapping;
    setTimeout(() => { if (this.open) return; this.root.hidden = true; document.body.classList.remove('shelled'); }, this.calm ? 0 : 1700); this.form.dispose(); this.flashes.dispose(); this.form = this.flashes = null; this.engraved = false;
  }
  cue(name, when, fn) { if (this.at >= when && !this.cues.has(name)) { this.cues.add(name); if (this.at < when + 1) fn(); } }
  say(text, place = '') { if (text === this.said) return; this.said = text; const s = this.$('say'); if (text) { s.textContent = text; s.className = place; } s.classList.toggle('on', !!text); if (!text) s.classList.remove('on'); }

  step(dt) {
    if (!this.open) return; this.t += dt; this.idle += dt; const { form, cam, look, calm } = this, U = form.U, t = this.t; U.uTime.value = t; const w = innerWidth, h = innerHeight; cam.aspect = w / h; look.x += (look.tx - look.x) * Math.min(1, dt * 2.5); look.y += (look.ty - look.y) * Math.min(1, dt * 2.5);
    if (this.at === null) this.outside(t); else { this.at += dt; if (this.at >= T.end) return this.finish(); this.inside(this.at); }
    this.root.classList.toggle('quiet', this.at !== null && this.at > 2 && this.idle > 3); cam.updateProjectionMatrix();
  }
  // From the tip, along the whole length of the shell, to its mouth.
  outside(t) {
    const { form, cam, look } = this, tall = cam.aspect < 1, k = this.calm ? 1 : smootherstep(t, 5, 14.5), wide = tall ? 1.75 : 1; form.U.uLamp.value = ramp(t, 9, 14.5) * (.93 + .07 * Math.sin(t * 1.3)); form.U.uSeam.value = 1; form.U.uDim.value = lerp(1, .42, k); form.night.visible = form.hollow.visible = true; form.door(0); form.end(false); form.within(false);
    const drift = Math.min(t, 6) * .35, a = [15.5 * wide - drift, 2.6 + drift * .1, 5.5 * wide - drift * .4], b = [7, 2.6, 10.5], c = [0, 1.95, 6 * (tall ? 1.45 : 1)], u = 1 - k, p = [0, 1, 2].map(i => u * u * a[i] + 2 * u * k * b[i] + k * k * c[i]); cam.position.set(p[0] + look.x * .35, p[1] - look.y * .12, p[2]); cam.fov = lerp(40, 44, k); cam.lookAt(lerp(-1.5, 0, k) + look.x * .1, lerp(3.5, 1.38, k), lerp(tall ? -1.5 : -7.5, 0, k)); cam.rotation.z = 0;
    const gate = t > (this.calm ? 1 : 12.5); if (gate !== this.root.classList.contains('gate')) { this.root.classList.toggle('gate', gate); this.$('gate').inert = !gate; if (gate) this.$('door').focus({ preventScroll: true }); }
  }
  inside(at) {
    const { form, cam, look, calm, pulse } = this, U = form.U, open = smootherstep(at, 1, 4.2) * (1 - smootherstep(at, 7.8, T.shut)), z = along(at), n = clamp(whorlAt(z), 0, IN.turns), end = at > T.bump - 3; form.door(open);
    this.cue('open', .9, () => pulse?.slide(3.3)); this.cue('close', 7.7, () => pulse?.slide(2.9)); this.cue('shut', T.shut - .08, () => { pulse?.thump(58, 30, 1.1, 0, .5); pulse?.outside(0); }); this.cue('in', 6, () => pulse?.outside(.2));
    form.night.visible = at < T.shut + .1; U.uLamp.value = 1 - ramp(at, 5, 8) * .5; U.uGap.value = open * ramp(at, 5, 7); U.uSeam.value = lerp(1, .75, ramp(at, 20, 30)) * (1 - ramp(at, T.dark - 1.2, T.dark));
    // the walk
    const pace = clamp(Math.abs(along(at + .1) - along(at - .1)) * 5, 0, 1), bob = calm || at > T.storm ? 0 : pace, step = at * Math.PI * 1.15, eye = lerp(1.64, 1.46, ramp(n, 3, 7)), low = z > START ? 0 : floorAt(n) * ramp(z, START, START - 1.5) * .6; let y = eye + low * (1 - ramp(n, 2, 6)) + Math.abs(Math.sin(step)) * .035 * bob, yaw = 0, pitch = 0;
    const back = calm ? 0 : hump(at, 7, 8.9, 11.3, 13.2); yaw = back * Math.PI * .97; const hit = at > T.bump && at < T.bump + 1.5 ? Math.sin((at - T.bump) * 9) * Math.exp(-(at - T.bump) * 4) : 0; pitch = -hit * .05 - ramp(at, T.still, T.bump) * .045;
    cam.position.set(Math.sin(step / 2) * .03 * bob + look.x * .02, y - hit * .02, z - hit * .015); const free = back > .01 || at < 7 ? .15 : end ? .1 : .5; cam.rotation.order = 'YXZ'; cam.rotation.set(pitch - look.y * free * .6, yaw - look.x * free, Math.sin(step / 2) * .006 * bob); cam.fov = lerp(lerp(44, 66, ramp(at, 3, 7)), cam.aspect < .8 ? 30 : 23, end ? 1 : 0);
    // the heart
    let i = this.beat; while (i + 1 < BEATS.length && BEATS[i + 1] <= at) i++; while (i >= 0 && BEATS[i] > at) i--; if (i !== this.beat) { if (i > this.beat && at - BEATS[i] < .3) { const v = .5 + .5 * ramp(at, T.shut, T.dark); pulse?.beat(v * (1 - ramp(at, T.open, T.white)), Math.min(.3, 60 / rate(at) * .32)); } this.beat = i; } const age = i < 0 ? 9 : at - BEATS[i], gap = i < 0 ? 1 : (BEATS[i + 1] ?? at + 1) - BEATS[i];
    // the visions, and then all of them at once
    const v = VISIONS.find(v => at >= v.from && at < v.to); this.flash = false; if (v) { const first = BEATS.findIndex(b => b >= v.from), j = i - first; this.flash = j >= 0; if (j >= 0) this.flashes.show(VISIONS.indexOf(v), j, v.look, age, gap, 1.04 + (at - v.from) / (v.to - v.from) * .16, calm, 1 - ramp(at, v.to - .7, v.to)); }
    else if (at > T.storm && at < T.still) { const first = BEATS.findIndex(b => b >= T.storm), j = i - first; this.flash = j >= 0; if (j >= 0) this.flashes.show(j % 4, j * 3 + 1, j % 4, age, gap, 1.05 + (at - T.storm) * .03, calm, 1 - ramp(at, T.still - .15, T.still)); }
    this.think(at, v);
    // yourself
    const lit = ramp(at, T.light, T.light + 4), dawn = ramp(at, T.open + .4, T.white), part = smootherstep(at, T.open, T.white + 1); this.mirror = at > T.light - .3; if (this.mirror) this.reflect(at, lit, dawn); this.cue('bump', T.bump, () => pulse?.thump(90, 44, .35, 0, .22)); this.cue('part', T.open, () => { pulse?.slide(5); pulse?.outside(.9); });
    U.uEnd.value = lit; U.uDawn.value = dawn; form.end(at > .9); form.within(at > .9); form.part(part); form.glassU.uOn.value = Math.max(lit, .0001); form.beyond.visible = at > T.open; this.$('white').style.opacity = ramp(at, T.white - 2, T.end - .4);
  }
  // Thoughts come and go with the pictures, never twice in the same place.
  think(at, v) {
    if (v) { const L = v.thoughts, each = (v.to - v.from - .6) / L.length, k = Math.floor((at - v.from - .4) / each), f = (at - v.from - .4) - k * each; return this.say(k >= 0 && k < L.length && f < each - .3 ? L[k] : '', 'p' + (VISIONS.indexOf(v) * 2 + k) % 5); }
    const [a, b] = T.words; this.say(at > a && at < b - .8 ? LAST[0] : at > b && at < T.open - .8 ? LAST[1] : '', at > b ? 'last' : 'end');
  }
  reflect(at, lit, dawn) {
    const { form, cam, look, video } = this, real = video && video.videoWidth > 0 && video.readyState >= 2, far = 2 * MIRROR - cam.position.z, who = form.figure, glow = 1 + dawn * 1.2; who.visible = !real; if (form.screen) form.screen.visible = real;
    if (real) { const s = form.picture(video), dist = cam.position.z - far + .02, H = 2 * Math.tan(cam.fov * Math.PI / 360) * dist * 1.2; s.visible = true; s.position.set(cam.position.x, cam.position.y, far); s.scale.set(H, H, 1); s.material.uniforms.uRatio.value = video.videoHeight / video.videoWidth; s.material.uniforms.uOn.value = lit * glow; if (this.film !== video) { this.film = video; form.film.image = video; } }
    else { const { head, lids } = who.userData, br = Math.sin(at * 1.5) * .003; who.position.set(cam.position.x - look.x * .015, cam.position.y - who.userData.sight + br, far - .08); who.rotation.y = -cam.rotation.y * .35 + look.x * .05; head.rotation.y = -cam.rotation.y * .8 + Math.sin(at * .37) * .02; head.rotation.x = -cam.rotation.x * .7 + Math.sin(at * .53) * .012; const q = (at * .27 + Math.sin(at * .11)) % 1; lids.visible = q > .965; }
    form.key.intensity = lit * .62 * glow; form.rim.intensity = lit * 1.1; form.fill.intensity = lit * .42 + dawn * 1.1; form.key.position.set(.34, cam.position.y + .3, MIRROR - .2); form.rim.position.y = cam.position.y + .5;
  }
  draw() { if (!this.open) return; const r = this.renderer; if (this.flash) { this.flashes.u.uRatio.value = this.cam.aspect; r.render(this.flashes.scene, this.flashes.cam); } else this.form.render(r, this.cam, this.mirror); this.root.classList.add('lit'); }
}
