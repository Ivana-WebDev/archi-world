// Meeting people and looking closely at art: what is near, what was clicked, the close-up view and its panel.
import * as THREE from 'three';
import { PHOTOS } from './photos.js';
const $ = id => document.getElementById(id), V = THREE.Vector3, el = (tag, textContent, className = '') => Object.assign(document.createElement(tag), { textContent, className });
const ease = t => t * t * (3 - 2 * t);

export class Meet {
  constructor({ cam, ctl, view, onOpen, onClose, calm, touch }) {
    Object.assign(this, { cam, ctl, view, onOpen, onClose, calm, touch, items: [], near: null, open: null, t: 0, u: 0, tick: 0 }); this.ray = new THREE.Raycaster(); this.act = $('act'); this.box = $('meet');
    let down = null; view.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; if (this.open) this.drag = [e.clientX, e.clientY]; });
    view.addEventListener('pointermove', e => { if (this.open && this.drag && e.buttons) { this.orbit[0] -= (e.clientX - this.drag[0]) * .004; this.orbit[1] += (e.clientY - this.drag[1]) * .003; const m = this.open.view ? .1 : this.open.art && !this.open.flat ? 1.1 : .5; this.orbit[0] = Math.max(-m, Math.min(m, this.orbit[0])); this.orbit[1] = Math.max(this.open.view ? -.04 : -.25, Math.min(this.open.view ? .06 : .5, this.orbit[1])); this.drag = [e.clientX, e.clientY]; } else if (!e.buttons && !this.open && !touch && ctl.enabled && document.pointerLockElement !== view) { const n = performance.now(); if (n - (this.hov ?? 0) > 90) { this.hov = n; view.style.cursor = this.pick(e.clientX, e.clientY) ? 'pointer' : ''; } } });
    addEventListener('pointerup', () => { this.drag = null; });
    view.addEventListener('pointerup', e => { if (!down) return; const d = Math.hypot(e.clientX - down[0], e.clientY - down[1]), q = performance.now() - down[2]; down = null; if (d > 7 || q > 600 || this.open || !ctl.enabled) return; const it = document.pointerLockElement === view ? this.pick(innerWidth / 2, innerHeight / 2) : this.pick(e.clientX, e.clientY); if (it) this.show(it); });
    view.addEventListener('wheel', e => { if (this.open) { e.preventDefault(); this.zoom = Math.max(.5, Math.min(1.35, this.zoom * (1 + e.deltaY * .0009))); } }, { passive: false });
    this.act.onclick = () => { if (this.near) this.show(this.near); }; this.box.querySelector('[data-close]').onclick = $('m-back').onclick = () => this.close(); addEventListener('resize', () => this.open && this.shift(1));
  }
  // Everything in this world that answers: people from life.people and art from life.art.
  load(world, life, cast, views = []) {
    this.close(true); this.life = life; this.cast = cast; this.items = []; for (const c of world.cast) this.items.push({ p: c, at: new V(c.x, c.y + 1.45, c.z), r: .75, name: c.name }); for (const a of world.arts) { const at = new V().setFromMatrixPosition(a.m), n = new V().setFromMatrixColumn(a.m, 2).normalize(), s = new V().setFromMatrixScale(a.m).x, d = life.art[a.id]; if (d) this.items.push({ art: d, id: a.id, at, n, m: a.m, inv: a.m.clone().invert(), flat: a.flat, w: a.w * s, h: a.h * s, r: Math.max(a.w, a.h) * s / 2, name: d.name }); }
    for (const t of world.things) { const at = new V().setFromMatrixPosition(t.m), s = new V().setFromMatrixScale(t.m), w = t.w * s.x, h = t.h * s.y, d = t.d * s.z, e = t.m.elements; this.items.push({ art: t.art, thing: true, front: t.front, at: h > 5 ? at.setY(at.y - h / 2 + Math.min(h / 2, 5)) : at, n: new V(e[8], 0, e[10]).normalize(), w: Math.max(w, d), h, r: Math.min(Math.max(w, d) / 2 + .2, 3.2), m: t.m, inv: t.m.clone().invert(), half: [t.w / 2 + .06, t.h / 2 + .06, t.d / 2 + .06], name: t.art.name }); }
    for (const v of views) { const T = new V(...v.aim), E = new V(...v.eye), n = E.clone().sub(T), d = n.length(); this.items.push({ art: v, view: true, at: T, eye: E, n: n.normalize(), d, r: 1, name: v.name }); }
  }
  // A straight line of sight, with walls and furniture in the way counted.
  sees(a, b, stop = .5, step = .3) { const d = a.distanceTo(b), n = Math.ceil(d / step); for (let i = 1; i < n; i++) { const t = i / n; if (d * (1 - t) < stop || d * t < .3) continue; const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; if (this.ctl.over(x, z).some(s => s.y1 > y && s.y0 < y)) return false; } return true; }
  // The point of a thing that is nearest to you, and whether you see it: a long shelf must not answer through its wall.
  nearest(it, o) { const p = o.clone().applyMatrix4(it.inv); ['x', 'y', 'z'].forEach((c, i) => { p[c] = Math.max(-it.half[i], Math.min(it.half[i], p[c])); }); return p.applyMatrix4(it.m); }
  plain(it, o) { return it.thing ? this.sees(o, this.nearest(it, o), .3, .1) : this.sees(o, it.at, this.gap(it)); }
  gap(it) { return it.flat ? .25 : it.r + .45; }
  pick(cx, cy) {
    this.ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), this.cam); const { origin: o, direction: d } = this.ray.ray; let best = null, bt = 26;
    for (const it of this.items) { let t = 0; if (it.view) continue; if (it.thing) { t = this.enter(it, o, d); if (t === null) continue; t += .9; } else if (it.flat) { const q = it.n.dot(d); if (q > -.05) continue; t = it.at.clone().sub(o).dot(it.n) / q; const l = o.clone().addScaledVector(d, t).applyMatrix4(it.inv); if (t < 0 || Math.abs(l.x) > it.w / 2 + .1 || Math.abs(l.y) > it.h / 2 + .1) continue; } else { const c = it.at.clone(); t = c.sub(o).dot(d); if (t < 0) continue; const h = o.clone().addScaledVector(d, t); if (it.p) { if (Math.hypot(h.x - it.p.x, h.z - it.p.z) > .42 || h.y < it.p.y || h.y > it.p.y + 2.1) continue; } else if (h.distanceTo(it.at) > it.r * 1.05) continue; } if (t < bt && this.plain(it, o)) { bt = t; best = it; } }
    return best ?? this.items.find(i => i.view && i.eye.distanceTo(o) < 9 && i.at.clone().sub(o).normalize().dot(d) > .97) ?? null;
  }
  // Where a line of sight enters the box around a thing, or null. The .9 above lets a work of art on a table win over the table.
  enter(it, o, d) { const p = o.clone().applyMatrix4(it.inv), e = o.clone().add(d).applyMatrix4(it.inv).sub(p); let a = 0, b = 1e9; for (const [i, c] of ['x', 'y', 'z'].entries()) { const H = it.half[i]; if (Math.abs(e[c]) < 1e-9) { if (Math.abs(p[c]) > H) return null; continue; } const u = (-H - p[c]) / e[c], v = (H - p[c]) / e[c]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a <= b ? a : null; }
  // The thing worth offering: close by, in front of you and in plain sight.
  find() { const o = this.cam.position, f = this.cam.getWorldDirection(new V()); let best = null, bs = 1e9; for (const it of this.items) { const v = it.at.clone().sub(o), d = it.thing ? this.nearest(it, o).distanceTo(o) + .5 : v.length(); if (it.view) { if (!best && it.eye.distanceTo(o) < 5 && v.dot(f) / d > .8) best = it; continue; } if (d > (it.p ? 3.6 : it.thing ? 3.2 : 3 + it.r * 1.4)) continue; const c = v.dot(f) / v.length(); if (c < .72 || it.flat && it.n.dot(v) > 0) continue; const s = d * (2.4 - c * 1.4) - (it.p ? .4 : 0) + (it.thing ? .3 : 0); if (s < bs && this.plain(it, o)) { bs = s; best = it; } } return best; }
  offer(it) { if (it === this.near) return; this.near = it; this.act.hidden = !it; document.body.classList.toggle('offer', !!it); if (it) this.act.replaceChildren(el('span', it.p ? `Talk to ${it.name}` : `Look closer: ${it.name}`), ...(this.touch ? [] : [el('kbd', 'E')])); }
  show(it) {
    if (this.open || !this.items.includes(it)) return; const { cam, ctl } = this; this.offer(null); this.open = it; this.from = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }; this.u = this.calm ? 1 : 0; this.orbit = [0, it.art && !it.flat && !it.view && it.h < it.w * .6 ? .4 : 0]; // low things are seen from above
    this.zoom = 1; ctl.enabled = false; ctl.keys.clear(); ctl.vel.set(0, 0, 0); this.fill(it); this.aim(it); if (it.thing) this.orbit[1] = it.h < it.w * .6 && it.h < 1.2 ? Math.asin(Math.min(it.h < .2 ? .6 : .35, (it.h < .2 ? 1.4 : .9) / this.d)) : 0; // never so high that a ceiling gets in between
    document.exitPointerLock?.(); this.view.style.cursor = ''; document.body.classList.add('meeting'); this.box.hidden = false; this.box.scrollTop = 0; this.onOpen?.(it); this.box.querySelector('[data-close]').focus({ preventScroll: true });
  }
  // Works out where to stand: straight in front of a picture, or towards you for people and things in the round.
  aim(it) {
    if (it.view) { this.T = it.at; this.n = it.n; this.d = it.d; this.f = 62; return; }
    const o = this.cam.position, y0 = it.p ? it.p.y + 1.42 : it.at.y, T = new V(it.at.x, y0, it.at.z); let n, want; const fov = 40, tan = Math.tan(fov * Math.PI / 360), wide = innerWidth > 820, A = wide ? (innerWidth - 440) / innerHeight : innerWidth / (innerHeight * .5), k = wide ? 1 : 2;
    if (it.p) want = wide ? 1.75 : 2.5; else want = Math.max(it.h / 2 / tan * k, it.w / 2 / tan / A * (wide ? 1 : k)) * (it.flat ? 1.16 : 1.3) + (it.flat ? 0 : it.w * .4); if (it.flat) n = it.n.clone(); else { n = new V(o.x - T.x, 0, o.z - T.z).normalize(); if (it.front || it.art && !this.plain(it, o)) n = it.n.clone(); }
    const free = q => { let d = want; for (let s = it.flat ? .15 : it.p ? .5 : it.thing ? it.w * .6 + .35 : it.r * .8 + .35; s < want + .3; s += .1) { const x = T.x + q.x * s, z = T.z + q.z * s; if (this.ctl.over(x, z, .12).some(b => b.y1 > T.y + .05 && b.y0 < T.y + .3)) { d = Math.max(.6, s - .3); break; } } return d; };
    let d = free(n); const n0 = n.clone(); if (!it.flat && d < want * .9) for (const a of [.4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 2.8]) { if (it.front && Math.abs(a) > 1.3) continue; const q = n0.clone().applyAxisAngle(new V(0, 1, 0), a), e = free(q); if (e > d + .15) { d = e; n = q; if (d >= want) break; } } this.T = T; this.n = n; this.d = d; this.f = Math.min(78, fov * (d < want ? Math.atan(tan * want / d) / Math.atan(tan) : 1));
  }
  shift(u) { const w = innerWidth, h = innerHeight; if (w > 820) this.cam.setViewOffset(w, h, 212 * u, 0, w, h); else this.cam.setViewOffset(w, h, 0, h * .24 * u, w, h); }
  update(dt, person) {
    const { cam } = this; if (!this.open && !this.leaving) { this.tick += dt; if (this.tick > .2) { this.tick = 0; this.offer(this.ctl.enabled && !this.ctl.fly ? this.find() : null); } return false; }
    this.u = Math.max(0, Math.min(1, this.u + (this.leaving ? -1 : 1) * dt / .9)); if (this.calm) this.u = this.leaving ? 0 : 1; const u = ease(this.u), a = this.orbit[0], q = this.n.clone().applyAxisAngle(new V(0, 1, 0), a), P = this.T.clone().addScaledVector(q, this.d * Math.cos(this.orbit[1])); P.y += Math.sin(this.orbit[1]) * this.d + (this.open?.p || this.was?.p ? .1 : 0); const m = new THREE.Matrix4().lookAt(P, this.T, new V(0, 1, 0)), Q = new THREE.Quaternion().setFromRotationMatrix(m);
    cam.position.lerpVectors(this.from.p, P, u); cam.quaternion.slerpQuaternions(this.from.q, Q, u); cam.fov = this.from.f + (this.f * this.zoom - this.from.f) * u; this.shift(u); if (this.leaving && this.u === 0) { this.leaving = false; cam.clearViewOffset(); cam.position.copy(this.from.p); cam.fov = this.from.f; cam.updateProjectionMatrix(); this.ctl.apply(); this.ctl.enabled = true; this.was = null; } else cam.updateProjectionMatrix(); return true;
  }
  close(now) { if (!this.open && !(now && this.leaving)) return; this.was = this.open ?? this.was; this.open = null; this.leaving = true; this.box.hidden = true; document.body.classList.remove('meeting'); this.onClose?.(); if (now) { this.u = 0; this.update(0); } else this.view.focus({ preventScroll: true }); }
  get speaking() { return this.open?.p ?? null; }
  // Where a photograph comes from, with a link to its page and its licence.
  credit(it) { const p = it.flat && PHOTOS[it.id]; if (!p || p.failed) return null; const link = (href, text) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener' }), e = el('p', 'Photograph: ', 'small'); e.append(link(p.source, p.credit ?? 'Wikimedia Commons'), ', ', p.url ? link(p.url, p.licence) : p.licence.toLowerCase(), '.'); return e; }
  fill(it) {
    const B = $('m-body'), k = $('m-kind'), n = $('m-name'), y = $('m-years'); n.textContent = it.name;
    if (it.p) {
      const p = it.p, say = el('p', p.hello, 'say'), ask = el('div', '', 'ask'); say.setAttribute('aria-live', 'polite'); k.textContent = p.role; y.textContent = p.years; for (const [q, a] of p.ask) { const b = el('button', q); b.onclick = () => { say.textContent = a; for (const c of ask.children) c.setAttribute('aria-pressed', c === b); b.classList.add('done'); this.box.scrollTop = 0; }; ask.append(b); } B.replaceChildren(say, el('h3', 'Ask'), ask, el('p', this.life.invented ? 'An invented person in an imagined future.' : p.folk ? "An imagined person, based on how people of the time lived and worked." : `An imagined conversation, based on what is known about ${p.name}.`, 'small')); $('m-back').textContent = 'Say goodbye';
    } else {
      const a = it.art, L = el('ul', ''); L.append(...a.look.map(s => el('li', s))); k.textContent = a.kind; y.textContent = a.year ? `${a.by}, ${a.year}` : a.by; B.replaceChildren(el('h3', 'Why it matters'), el('p', a.why), el('h3', 'Look closely'), L, ...(a.now ? [el('h3', it.view || this.life.invented ? 'Where to find it' : 'Where the original is'), el('p', a.now)] : []), this.credit(it) ?? el('p', a.note ?? (this.life.invented ? 'Made in code for this imagined future.' : it.thing ? 'Made in code after pieces of the age. It is not a copy of one original.' : null) ?? 'Made again in code for this world, so small details differ from the original.', 'small')); $('m-back').textContent = 'Step back';
    }
  }
}
