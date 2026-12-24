// Runs the show: the style menu, the world you are in, the controls around it and the frame loop.
import * as THREE from 'three';
import { STYLES, FUTURES, load as loadStyle } from './styles/index.js';
import { FACTS } from './styles/facts.js';
import { future } from './future.js';
import { CosmicShell } from './shell.js';
import { Sky, U, inRoom } from './light.js';
import { holdPhotos } from './paint.js';
import { World, construct, LIMITS } from './world.js';
import { Birds } from './nature.js';
import { Crowd } from './people.js';
import { Cast } from './cast.js';
import { Meet } from './meet.js';
import { Guide } from './guide.js';
import { Controls } from './controls.js';
import { Sound } from './sound.js';

const ALL = [...STYLES, ...FUTURES], known = id => ALL.some(s => s.id === id);
const $ = id => document.getElementById(id), view = $('view'), save = (k, v) => { try { localStorage.setItem('archi.' + k, v); } catch {} }, saved = k => { try { return localStorage.getItem('archi.' + k); } catch { return null; } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, tick = () => new Promise(r => setTimeout(r, 20));
const bar = p => { $('bar').firstChild.style.width = p + '%'; return tick(); };

let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch { $('intro').lastElementChild.textContent = 'This browser can’t show 3D right now. Turn on hardware acceleration in its settings, or try another browser.'; $('line').hidden = true; throw new Error('WebGL 2 is not available'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .15, 3200), sky = new Sky(renderer, scene), sound = new Sound(), ctl = new Controls(cam, view, $('stick')); ctl.calm = calm;
const sh = sky.sun.shadow; sh.bias = -.0004; sh.normalBias = .1; sh.camera.near = 1; sh.camera.far = 640;
let world = null, cast = null, crowd = null, birds = null, meta = null, style = null, hour = 12, live = false, busy = false, t = 0;

// ---------- quality ----------
let mode = saved('quality') ?? 'auto', level = mode === 'auto' ? (touch ? 'low' : 'mid') : mode, ratio = 1, composer = null, reach = 80, base = 80;
const setReach = v => { reach = v; Object.assign(sh.camera, { left: -v, right: v, top: v, bottom: -v }); sh.camera.updateProjectionMatrix(); };
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer?.setPixelRatio(ratio); composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
async function setQuality(lv) {
  level = lv; const map = lv === 'low' ? 2048 : 4096; base = lv === 'low' ? 62 : 88; if (world) { world.scale = { low: .65, mid: 1, high: 1.4 }[lv]; world.update(0, cam.position, true); } if (sh.mapSize.x !== map) { sh.mapSize.set(map, map); sh.map?.dispose(); sh.map = null; } setReach(base); ratio = Math.min(devicePixelRatio, lv === 'low' ? 1 : lv === 'mid' ? 1.5 : 2);
  if (lv === 'high' && !composer) { const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(['EffectComposer', 'RenderPass', 'GTAOPass', 'UnrealBloomPass', 'OutputPass'].map(n => import(`../vendor/addons/postprocessing/${n}.js`))); const s = renderer.getSize(new THREE.Vector2()), c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 })); c.addPass(new RenderPass(scene, cam)); const ao = new GTAOPass(scene, cam, s.x, s.y); ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 12 }); ao.blendIntensity = .85; c.addPass(ao); c.bloom = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), .22, .6, 1.1); c.addPass(c.bloom); c.addPass(new OutputPass()); composer = c; }
  size();
}
addEventListener('resize', size);

// ---------- people and art ----------
const meet = new Meet({ cam, ctl, view, calm, touch, onOpen: it => { note(''); if (it.p) guide.greet(it.p); }, onClose: () => {} });
const guide = new Guide({ scene, cam, ctl, meet, go: (p, look) => arrive(p, look), note: (s, ms) => note(s, ms), load: saved, save }); $('signs-on').checked = guide.on; $('signs-on').onchange = e => guide.setSigns(e.target.checked);

// ---------- entering a style ----------
const dress = m => { for (const [k, v] of [['--plate', m.plate], ['--accent', m.accent], ['--face', `'${m.font}'`]]) document.body.style.setProperty(k, v); };
async function enter(id, { quiet = false } = {}) {
  if (busy) return; const m = ALL.find(s => s.id === id) ?? STYLES[0]; busy = true; holdPhotos(quiet);
  if (!quiet) { dress(m); $('v-name').textContent = m.name; $('v-years').textContent = m.years; $('veil').classList.add('on'); await bar(5); await new Promise(r => setTimeout(r, calm ? 0 : 380)); }
  try {
    const st = await loadStyle(m.id); await Promise.all([`40px '${m.font}'`, ...st.fonts ?? []].map(f => document.fonts?.load(f).catch(() => {}))); await bar(18); const k = construct(st); await bar(48);
    meet.close(true); world?.dispose(); cast?.dispose(); crowd?.dispose(); birds?.dispose(); world = cast = crowd = birds = null; style = st; meta = m; dress(m); world = new World(scene, st, k); world.scale = { low: .65, mid: 1, high: 1.4 }[level]; await bar(70);
    ctl.load({ solids: world.solids, floors: world.floors, H: world.H, R: st.walk ?? LIMITS.walk, far: LIMITS.fly, lifts: world.lifts }); cast = new Cast(scene, world.cast, m.font); guide.load(world, m); meet.load(world, st.life, cast, st.life.views); sky.setMood(st.mood ?? {}); setHour(st.hour ?? 14);
    crowd = new Crowd(scene, ctl, st.crowd?.spots ?? [], world.seats, Math.round((st.crowd?.count ?? 70) * (touch ? .6 : 1)), st.crowd, undefined, world.cast); birds = new Birds(scene, (x, z) => ctl.ground(x, z, 3), st.birds?.home ?? [[0, 20]], st.birds); sound.setStyle(st.sound ?? {}); await bar(82);
    const p = st.places.at(-st.life.homes.length); ctl.place(p[1], p[2]); ctl.zoom = 62; expo = 1.1; for (let i = 0; i < 12; i++) crowd.update(.05, i * .05, cam.position); showFly(false); fillPanels(); step(.016); renderer.shadowMap.needsUpdate = true; if (renderer.compileAsync) await renderer.compileAsync(scene, cam).catch(() => {}); await bar(100); render();
    if (!quiet) { live = true; ctl.place(p[1], p[2]); world.update(0, cam.position, true); /* the menu view had moved the camera */ ctl.enabled = true; $('hud').hidden = false; $('b-doors').hidden = !FUTURES.includes(m); $('cover').classList.add('gone'); $('back').hidden = false; if (STYLES.includes(m)) save('style', m.id); if (location.hash !== '#' + m.id) history.replaceState(null, '', '#' + m.id); if (saved('info') !== '0' && innerWidth > 820) panel('info', true); note(st.life.wake, 14000); view.focus({ preventScroll: true }); }
  } catch (e) { console.error(e); $('v-years').textContent = 'This world could not be opened. Reload the page to try again.'; busy = false; return; }
  $('veil').classList.remove('on'); busy = false;
}
// A future lies between the last age and the first.
const remembered = () => STYLES.some(s => s.id === saved('style')) ? saved('style') : 'renaissance', neighbour = d => { const at = STYLES.indexOf(meta), i = at < 0 ? d < 0 ? STYLES.length : -1 : at, n = STYLES[(i + d + STYLES.length) % STYLES.length]; startSound(); return enter(n.id); };
$('line').innerHTML = STYLES.map(s => `<button class="era" data-id="${s.id}" style="--accent:${s.accent};background:${s.plate}"><img data-src="thumbs/${s.id}.webp" alt="" width="432" height="270"><b style="font-family:'${s.font}',serif">${s.name}</b><span>${s.years}</span></button>`).join('') + '<button class="era beyond"><i></i><b>And then?</b><span>Look into the future</span></button>';
// The browser's own lazy loading fetches nearly the whole row at once. This one fetches a picture when its card is about to come into view.
const near = new IntersectionObserver(seen => { for (const { isIntersecting, target } of seen) if (isIntersecting) { target.src = target.dataset.src; near.unobserve(target); } }, { rootMargin: '240px', scrollMargin: '240px' }); for (const im of $('line').querySelectorAll('img')) near.observe(im);
const ahead = future({ root: $('future'), cover: $('cover'), worlds: FUTURES, here: () => inside() ? meta.name : null, onReturn: () => { if (inside()) menu(true); }, onEnter: id => { startSound(); enter(id); }, onOpen: () => { $('hud').inert = true; ctl.enabled = false; ctl.keys.clear(); history.replaceState(null, '', '#future'); }, onClose: () => { $('hud').inert = false; ctl.enabled = inside(); history.replaceState(null, '', live ? '#' + meta.id : location.pathname + location.search); if (!world) enter(remembered(), { quiet: true }); } });
// From inside a future the doors are one step away, without the walk through the shell.
const inside = () => live && $('cover').classList.contains('gone'), toDoors = () => { if (busy || !FUTURES.includes(meta)) return; meet.close(true); panel(null); ahead.show(true); }; $('b-doors').onclick = toDoors;
// The way to the four futures leads through the cosmic shell. #shell in the address leads back to its door, for when the browser reloads the page after a yes to the camera.
let resume = false; const shell = new CosmicShell({ root: $('shell'), view, renderer, calm, heard: () => saved('sound') !== '0', onStart: () => { resume = sound.on; sound.stop(); $('cover').inert = true; history.replaceState(null, '', '#shell'); }, onEnd: skipped => { if (resume) sound.start(); size(); if (!skipped) { $('future').style.transition = 'none'; setTimeout(() => { $('future').style.transition = ''; }, 100); /* the white outside is already the white around the doors */ } ahead.show(true); } }), look = () => { ahead.load(); shell.start(); }; $('ahead').onclick = look;
const startSound = () => { if (saved('sound') !== '0' && !sound.on) setSound(true); };
$('line').addEventListener('click', e => { const b = e.target.closest('.era'); if (b?.dataset.id) { startSound(); enter(b.dataset.id); } else if (b) look(); });
$('line').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const all = [...$('line').children], n = all[all.indexOf(document.activeElement) + d]; if (n) { e.preventDefault(); n.focus(); n.scrollIntoView({ inline: 'center', block: 'nearest' }); } });
$('line').addEventListener('wheel', e => { if ($('cover').scrollHeight <= $('cover').clientHeight && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('line').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
const menu = on => { $('cover').classList.toggle('gone', !on); $('hud').hidden = on; ctl.enabled = !on; ctl.keys.clear(); if (on) { panel(null); for (const b of $('line').children) b.setAttribute('aria-current', b.dataset.id === meta?.id); const c = $('line').querySelector('[aria-current=true]'); c?.scrollIntoView({ inline: 'center', block: 'nearest' }); c?.focus({ preventScroll: true }); } else view.focus(); };
$('b-styles').onclick = () => menu(true); $('back').onclick = () => menu(false); $('prev').onclick = () => neighbour(-1); $('next').onclick = () => neighbour(1);
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id === 'shell' && !shell.open) { if (live) menu(true); return look(); } if (id === 'future') { if (live) menu(true); return ahead.show(true); } if (known(id) && (id !== meta?.id || !live)) { ahead.show(false); enter(id); } });

// ---------- panels ----------
let noteT; const note = (s, ms = 9000) => { $('note').textContent = s; $('note').classList.toggle('on', !!s); clearTimeout(noteT); noteT = setTimeout(() => $('note').classList.remove('on'), ms); };
const PANELS = { info: 'b-info', map: 'b-map', people: 'b-people', more: 'b-more' };
function panel(id, want) { // info sits on the left and can stay open with another panel on wide screens
  for (const [p, b] of Object.entries(PANELS)) { const el = $(p); let on = !el.hidden; if (p === id) on = want ?? !on; else if (id === null || (id !== 'info' && p !== 'info') || innerWidth < 1100) on = false; el.hidden = !on; $(b).setAttribute('aria-expanded', on); }
  document.body.classList.toggle('right', !$('map').hidden || !$('more').hidden || !$('people').hidden); if (id === 'info') save('info', $('info').hidden ? 0 : 1); if (!$('map').hidden) drawMap();
}
for (const [p, b] of Object.entries(PANELS)) { $(b).onclick = () => panel(p); $(p).querySelector('[data-close]').onclick = () => { panel(p, false); view.focus(); }; }
function fillPanels() {
  $('s-name').textContent = $('i-name').textContent = meta.name; $('s-years').textContent = meta.where; $('i-years').textContent = meta.years; $('i-about').textContent = meta.about; $('i-context').textContent = meta.context;
  const facts = FACTS[meta.id], el = (tag, textContent) => Object.assign(document.createElement(tag), { textContent }); $('i-how').textContent = facts.how; $('i-after').textContent = facts.after; $('i-look').replaceChildren(...facts.look.map(s => el('li', s))); for (const n of ['materials', 'people']) $('i-' + n).replaceChildren(...meta[n].map(s => el('li', s))); for (const n of ['works', 'words']) $('i-' + n).replaceChildren(...facts[n].flatMap(([a, b]) => [el('dt', a), el('dd', b)])); for (const [n, text] of Object.entries({ works: 'Great buildings', how: 'How it was built', words: 'Words to know', after: 'What it left behind', ...facts.heads })) $('i-' + n).closest('details').firstElementChild.textContent = text; $('info').scrollTop = 0;
  $('places').innerHTML = style.places.map((p, i) => `<button data-i="${i}"><b>${i + 1}</b>${p[0]}</button>`).join(''); paintBase();
}
$('places').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };

// ---------- moving about ----------
let veilT; const arrive = (p, look, fly) => { document.body.style.setProperty('--plate', meta.plate); view.style.transition = calm ? '' : 'opacity .25s'; view.style.opacity = calm ? 1 : 0; clearTimeout(veilT); veilT = setTimeout(() => { ctl.place(p, look, fly); ctl.zoom = 62; showFly(!!fly); world.update(0, cam.position, true); view.style.opacity = 1; }, calm ? 0 : 260); if (innerWidth < 820) panel(null); view.focus(); };
const go = i => { const p = style.places[i]; if (!p) return; arrive(p[1], p[2], p[4]); note(p[3]); };
const showFly = on => { document.body.classList.toggle('flying', on); $('b-fly').setAttribute('aria-pressed', on); $('b-fly').textContent = on ? 'Land' : 'Fly'; }; ctl.onLand = () => showFly(false); ctl.onLift = (l, i, came) => note(came ? `${l.names[i]}. Step out, or stand still to ride on.` : `${l.names[i]}. Stand still and the lift takes you to: ${l.names[(i + 1) % l.names.length]}.`, 6000);
const setFly = on => { if (on && !ctl.fly) { if (!ctl.takeOff()) return note('There is a roof above you. Step outside first, then take off.', 4500); showFly(true); note(touch ? 'Drone up. The stick moves you level; Up, Down and the slider change your height.' : 'Drone up. W A S D move you level, E goes up, Q goes down, or drag the height slider. Shift is faster.', 7000); } else if (on && ctl.landing) { ctl.landing = null; ctl.goal = cam.position.y + 8; showFly(true); } else if (!on && ctl.fly) { ctl.land(); showFly(false); note('Landing on the nearest open ground.', 3000); } };
$('b-fly').onclick = () => { setFly(!ctl.fly || !!ctl.landing); view.focus(); }; $('alt').addEventListener('input', e => ctl.setAltitude(+e.target.value));
for (const [id, c] of [['up', 'KeyE'], ['down', 'KeyQ']]) { $(id).onpointerdown = () => ctl.keys.add(c); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(n, () => ctl.keys.delete(c)); }
const setHour = h => { hour = h; $('hour').value = h; const m = Math.round(h * 60 / 5) * 5; $('time').textContent = String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }; $('hour').addEventListener('input', e => setHour(+e.target.value));
const setSound = on => { try { on ? sound.start() : sound.stop(); } catch { on = false; } $('b-sound').setAttribute('aria-pressed', on); $('b-sound').textContent = on ? 'Sound on' : 'Sound off'; }; $('b-sound').onclick = () => { setSound(!sound.on); save('sound', sound.on ? 1 : 0); };
$('quality').value = mode; $('quality').onchange = e => { mode = e.target.value; save('quality', mode); setQuality(mode === 'auto' ? 'mid' : mode); };
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT' || !live || busy) return; if (meet.open) { if (e.code === 'Escape' || e.code === 'KeyE' && e.target.tagName !== 'BUTTON') meet.close(); return; } if (e.code === 'KeyE' && meet.near && !ctl.fly) { e.preventDefault(); return meet.show(meet.near); } if (!$('cover').classList.contains('gone')) { if (e.code === 'Escape' || e.code === 'KeyT') menu(false); return; } const f = { KeyF: () => $('b-fly').click(), KeyI: () => panel('info'), KeyM: () => panel('map'), KeyG: () => panel('people'), KeyN: () => $('b-sound').click(), KeyH: () => panel('more'), KeyT: () => menu(true), KeyO: toDoors, KeyP: () => { $('hud').classList.toggle('off'); panel(null); }, BracketLeft: () => neighbour(-1), BracketRight: () => neighbour(1), Escape: () => { panel(null); $('hud').classList.remove('off'); } }[e.code]; if (f) f(); else if (/^Digit[1-9]$/.test(e.code)) go(e.code[5] - 1); });

// ---------- plan of the place ----------
let W = 245; const plan = $('plan'), bg = document.createElement('canvas'), S = 560, X = v => (v + W) / (2 * W) * S; bg.width = bg.height = S;
function paintBase() { W = (style.walk ?? LIMITS.walk) + 20; const g = bg.getContext('2d'), land = new THREE.Color(meta.accent).lerp(new THREE.Color('#ffffff'), .72), wall = new THREE.Color(meta.plate).lerp(new THREE.Color(meta.accent), .35), css = c => '#' + c.getHexString(); g.fillStyle = css(land); g.fillRect(0, 0, S, S); g.fillStyle = '#7fb0bb'; for (let i = 0; i < 80; i++) for (let j = 0; j < 80; j++) if (world.H((i + .5) / 40 * W - W, (j + .5) / 40 * W - W) < -.6) g.fillRect(i * 7, j * 7, 7.5, 7.5); g.fillStyle = css(wall); for (const s of world.solids) { if (!s.light || s.y1 < 2.4) continue; g.beginPath(); if (s.round) g.arc(X(s.x), X(s.z), s.r / W * S / 2, 0, 7); else if (s.poly) s.poly.forEach(p => g.lineTo(X(p[0]), X(p[1]))); else g.rect(X(s.x0), X(s.z0), X(s.x1) - X(s.x0), X(s.z1) - X(s.z0)); g.globalAlpha = s.y0 > 3 ? .45 : .9; g.fill(); } g.globalAlpha = .4; for (const f of world.floors) if (f.poly.every(p => p[2] > 5)) { g.beginPath(); f.poly.forEach(p => g.lineTo(X(p[0]), X(p[1]))); g.fill(); } g.globalAlpha = 1; }
function drawMap() { const g = plan.getContext('2d'); g.drawImage(bg, 0, 0); g.font = '700 20px "Hanken Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; style.places.forEach((p, i) => { g.fillStyle = p[4] ? '#a83a24' : meta.plate; g.beginPath(); g.arc(X(p[1][0]), X(p[1][2]), 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(i + 1, X(p[1][0]), X(p[1][2]) + 1); }); guide.dots(g, X); const c = v => X(Math.max(-W + 5, Math.min(W - 5, v))); g.save(); g.translate(c(cam.position.x), c(cam.position.z)); g.rotate(-ctl.yaw); g.fillStyle = '#d6127e'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.stroke(); g.fill(); g.restore(); }
plan.onclick = e => { const r = plan.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 * W - W, z = (e.clientY - r.top) / r.height * 2 * W - W; let b = -1, bd = 12; style.places.forEach((p, i) => { const d = Math.hypot(p[1][0] - x, p[1][2] - z); if (d < bd) { bd = d; b = i; } }); if (b >= 0) return go(b); const d = cam.getWorldDirection(new THREE.Vector3()); if (ctl.fly) return arrive([x, cam.position.y, z], [x + d.x, cam.position.y + d.y, z + d.z], true); const [x1, z1] = ctl.open(x, z); arrive([x1, 2, z1], [x1 + d.x, 2 + d.y, z1 + d.z]); };

// ---------- frame ----------
const fwd = new THREE.Vector3(), foc = new THREE.Vector3(); let last = performance.now(), expo = 1, slow = 0, frame = 0, coverT = 0, bell = 0;
function step(dt) {
  if (!world) return; t += dt; U.uTime.value = t % 3600; if ($('flow').checked && live) { let h = hour + dt * .045; if (h > 24) h = 4; setHour(h); } const fl = Math.floor(hour); if (fl !== bell) { if (live && Math.abs(fl - bell) === 1) sound.strike(1); bell = fl; }
  if (live) { if ($('cover').classList.contains('gone') && !meet.update(dt)) ctl.update(dt); if (ctl.fly) { if ($('alt') !== document.activeElement || ctl.keys.size) $('alt').value = ctl.goal; $('meters').textContent = Math.max(0, Math.round(cam.position.y - Math.max(0, world.H(cam.position.x, cam.position.z)))) + ' m'; } }
  else { coverT += calm ? 0 : dt; const v = style.cover ?? { r: 60, y: 14, look: [0, 10, -20], a: .35 }, a = v.a + Math.sin(coverT * .06) * .2; cam.position.set(v.look[0] + Math.sin(a) * v.r, v.y, v.look[2] + Math.cos(a) * v.r); cam.lookAt(v.look[0], v.look[1] - 4, v.look[2]); }
  const p = cam.position, inside = inRoom(world.rooms, p); sky.set(hour, renderer); scene.fog.density *= 1 - .4 * THREE.MathUtils.smoothstep(p.y, 20, 90); cam.getWorldDirection(fwd); sky.dome.position.copy(p);
  const wantR = base * (p.y < 24 ? 1 : p.y < 60 ? 1.5 : 2.3); if (wantR !== reach) setReach(wantR); const nr = p.y > 24 ? .8 : .15; if (cam.near !== nr) { cam.near = nr; cam.updateProjectionMatrix(); } foc.copy(p).addScaledVector(fwd, reach * .5); foc.y = Math.max(0, Math.min(foc.y, 20)); const tx = reach * 2 / sh.mapSize.x * 8; foc.set(Math.round(foc.x / tx) * tx, Math.round(foc.y / tx) * tx, Math.round(foc.z / tx) * tx); sky.sun.target.position.copy(foc); sky.sun.position.copy(foc).addScaledVector(sky.dir, 260); sky.sun.target.updateMatrixWorld();
  const want = sky.exposure * (style.mood?.exposure ?? 1) * (inside ? 1.5 : 1); expo += (want - expo) * Math.min(1, dt * 2.2); renderer.toneMappingExposure = expo; if (composer) composer.bloom.strength = .1 + sky.night * .4;
  world.update(dt, p); crowd?.update(dt, t, p); cast?.update(dt, p, meet.speaking); guide.update(dt, live && !meet.open && !meet.leaving && $('cover').classList.contains('gone') && !$('hud').classList.contains('off')); if (birds?.update(dt, t, p, sky.night)) sound.flutter(); if (live && ctl.stepped) sound.step(inside ? 1 : .3); sound.update(p, fwd, { night: sky.night, inside, height: p.y, drone: ctl.fly ? 1 + Math.min(1.5, Math.hypot(ctl.vel.x, ctl.vel.z) / 22) : 0 }); if (!$('map').hidden && frame % 6 === 0) drawMap();
}
const draw = () => level === 'high' && composer ? composer.render() : renderer.render(scene, cam), render = () => { if (level === 'high' || frame % (level === 'low' ? 3 : 2) === 0) renderer.shadowMap.needsUpdate = true; draw(); };
function loop(now) { const raw = (now - last) / 1000; last = now; if (shell.open) { if (!document.hidden) { shell.step(Math.min(.25, raw)); shell.draw(); } return; } if (busy || document.hidden || ahead.open) return; frame++; step(Math.min(.05, raw)); render(); if (mode === 'auto' && frame > 60 && raw < .5) { slow = slow * .96 + (raw > .03 ? .04 : 0); if (slow > .7) { slow = 0; frame = 1; if (ratio > .85) { ratio = Math.max(.8, ratio * .82); size(); } else if (level !== 'low') setQuality('low').then(() => { ratio = .85; size(); }); else if (ratio > .6) { ratio = .6; size(); } } } }
view.addEventListener('webglcontextlost', e => { e.preventDefault(); $('v-name').textContent = 'The graphics card reset'; $('v-years').textContent = 'Reload the page to continue.'; $('veil').classList.add('on'); });

window.archi = { cam, shell, ctl, step, render: () => { renderer.shadowMap.needsUpdate = true; draw(); }, setHour, setQuality, scene, renderer, sky, go, enter, setFly, STYLES, FUTURES, meet, guide, get cast() { return cast; }, hold: () => renderer.setAnimationLoop(null), get world() { return world; }, get style() { return style; }, get meta() { return meta; }, get crowd() { return crowd; }, get busy() { return busy; }, get live() { return live; } };
await setQuality(level); const want = location.hash.slice(1), deep = known(want); if (want === 'shell') { size(); shell.start(true); } else if (!deep) await enter(remembered(), { quiet: true }); if (!new URLSearchParams(location.search).has('hold')) renderer.setAnimationLoop(loop); if (deep) await enter(want); if (want === 'future') ahead.show(true); window.archi.ready = true;
