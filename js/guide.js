// Helps visitors find the people of a world: signs over their heads, a list, dots on the map and a trail of light to walk along.
import * as THREE from 'three';
const $ = id => document.getElementById(id), V = THREE.Vector3, el = (tag, textContent, className = '') => Object.assign(document.createElement(tag), { textContent, className });
const metres = d => d < 10 ? `${Math.max(1, Math.round(d))} m` : `${Math.round(d / 5) * 5} m`;

// The shortest way on foot from one spot to another on a grid of 1 m, moving as the walker does and riding lifts. Returns [x, y, z] points, or null.
export function route(ctl, from, to, { near = 2.2, limit = 90000, cell = 1 } = {}) {
  const key = (i, j, y) => (i + 1200) * 2401 + j + 1200 + Math.round(y / 1.5 + 8) * 6e6, far = (x, y, z) => Math.hypot(x - to.x, z - to.z) + Math.abs(y - to.y) * .5, heap = [], up = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; }, down = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const best = new Map(), add = (i, j, y, g, back) => { const k = key(i, j, y); if (best.has(k) && best.get(k) <= g) return; best.set(k, g); up({ i, j, y, g, k, back, f: g + far(i * cell, y, j * cell) * 1.15 }); }, i0 = Math.round(from.x / cell), j0 = Math.round(from.z / cell);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = (i0 + a) * cell, z = (j0 + b) * cell, p = { x, z }; ctl.collide(p, from.y, .3); if (Math.hypot(p.x - x, p.z - z) < .3) { const y = ctl.ground(p.x, p.z, from.y + .7); if (Math.abs(y - from.y) < .8) add(i0 + a, j0 + b, y, Math.hypot(a, b) * cell, null); } }
  for (let n = 0; heap.length && n < limit; n++) {
    const c = down(), cx = c.i * cell, cz = c.j * cell; if (best.get(c.k) < c.g) continue;
    if (Math.hypot(cx - to.x, cz - to.z) < near && Math.abs(c.y - to.y) < 1) { const out = []; for (let q = c; q; q = q.back) out.push([q.i * cell, q.y, q.j * cell]); return out.reverse(); }
    for (const l of ctl.lifts) if (Math.hypot(l.x - cx, l.z - cz) < l.r - .3 && l.levels.some(h => Math.abs(h - c.y) < .4)) for (const h of l.levels) if (Math.abs(h - c.y) > .4) add(c.i, c.j, h, c.g + 12, c);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // two half steps, so that thin walls and stairs are noticed
      let x = cx, z = cz, y = c.y, ok = true; for (let s = 0; s < 2 && ok; s++) { x += a * cell / 2; z += b * cell / 2; const p = { x, z }; ctl.collide(p, y, .32); if (Math.hypot(p.x - x, p.z - z) > .24) { ok = false; break; } y = ctl.ground(x, z, y + .7); if (ctl.wet(x, z, y)) ok = false; } if (ok && Math.hypot(x, z) < ctl.R) { let tight = 0; if (ctl.over(x, z, .9).some(s => s.y1 > y + .5 && s.y0 < y + 1.6)) tight = .8; /* rather down the middle of the street */ add(c.i + a, c.j + b, y, c.g + cell * (1 + tight), c); }
    }
  }
  return cell > .5 ? route(ctl, from, to, { near, limit: limit * 2, cell: .5 })?.filter((_, i) => i % 2 === 0) ?? null : null; // a door that stands askew may need a finer grid
}

export class Guide {
  // go: moves the visitor, note: shows a line of text, met: reads and keeps who has been spoken to.
  constructor({ scene, cam, ctl, meet, go, note, load, save, onMet = () => {} }) {
    Object.assign(this, { scene, cam, ctl, meet, go, note, keep: { load, save }, onMet, list: [], to: null, path: null, t: 0, wait: 0, on: load('signs') !== '0' });
    this.box = $('signs'); this.rows = $('folk'); this.arrow = $('way'); this.arrow.onclick = () => this.follow(null);
    const g = new THREE.CircleGeometry(.17, 18); g.rotateX(-Math.PI / 2); this.trail = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .85, depthWrite: false, toneMapped: false, fog: false }), 34); Object.assign(this.trail, { count: 0, frustumCulled: false, renderOrder: 3 }); this.trail.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(34 * 3).fill(1), 3); scene.add(this.trail);
  }
  load(world, meta) {
    this.follow(null); this.id = meta.id; this.met = new Set((this.keep.load('met.' + meta.id) ?? '').split(',').filter(Boolean)); this.colour = new THREE.Color(meta.accent); this.box.replaceChildren(); this.rows.replaceChildren();
    this.list = world.cast.map(p => {
      const sign = el('div', '', 'sign'), dot = el('i', ''), text = el('span', p.name), far = el('em', ''); text.append(far); sign.append(dot, text); this.box.append(sign);
      const row = el('div', '', 'one'), show = el('button', '', 'show'), jump = el('button', 'Go there', 'jump'), dist = el('em', ''); show.append(el('b', p.name), el('span', p.role), dist); show.title = 'Show the way'; jump.setAttribute('aria-label', `Go to ${p.name} now`); show.onclick = () => { this.follow(this.to?.p === p ? null : this.list.find(q => q.p === p), true); if (this.to && innerWidth < 720) $('people').querySelector('[data-close]').click(); }; // on a phone the list would hide the way
       jump.onclick = () => this.jump(p); row.append(show, jump); this.rows.append(row);
      return { p, sign, far, row, show, dist };
    }); this.count();
  }
  count() { const n = this.list.filter(q => this.met.has(q.p.id)).length; $('folk-n').textContent = n === this.list.length ? `You have met all ${n} of them.` : `${n} of ${this.list.length} met. Choose somebody, and lights on the ground show you the way.`; for (const q of this.list) { const m = this.met.has(q.p.id); q.sign.classList.toggle('met', m); q.row.classList.toggle('met', m); } }
  greet(p) { if (!this.met.has(p.id)) { this.met.add(p.id); this.keep.save('met.' + this.id, [...this.met].join(',')); this.count(); } if (this.to?.p === p) this.follow(null); }
  setSigns(on) { this.on = on; this.keep.save('signs', on ? 1 : 0); }
  // Where to stand to talk to somebody: in front of them, on open ground and in sight.
  stand(p) { const { ctl, meet } = this, at = new V(p.x, p.y + 1.45, p.z); for (const d of [2.2, 1.8, 2.8, 1.4]) for (const a of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 3]) { const x = p.x + Math.sin(p.a + a) * d, z = p.z + Math.cos(p.a + a) * d, y = ctl.ground(x, z, p.y + .8), q = { x, z }; if (Math.abs(y - p.y) > .5) continue; ctl.collide(q, y, .32); if (Math.hypot(q.x - x, q.z - z) < .02 && meet.sees(new V(x, y + 1.68, z), at, .8)) return [x, y + 1.7, z]; } return [p.x + Math.sin(p.a) * 1.6, p.y + 1.7, p.z + Math.cos(p.a) * 1.6]; }
  jump(p) { this.follow(null); this.go(this.stand(p), [p.x, p.y + 1.5, p.z]); }
  follow(q, say) {
    this.to = q; this.path = null; this.wait = 0; this.trail.count = 0; this.arrow.hidden = !q; for (const o of this.list) o.show.setAttribute('aria-pressed', o === q); document.body.classList.toggle('led', !!q);
    if (!q) return; $('way-n').textContent = q.p.name; if (this.ctl.fly) { if (say) this.note(`Fly towards the arrow. ${q.p.name} is marked.`, 5000); return; } this.plan(); if (say) this.note(this.path ? `Follow the lights to ${q.p.name}.` : `Follow the arrow to ${q.p.name}.`, 5000);
  }
  plan() { const { cam, ctl, to } = this, f = ctl.feet ?? cam.position.y - 1.68; this.path = route(ctl, { x: cam.position.x, y: f, z: cam.position.z }, to.p); this.at = 0; }
  // Small marks on the plan of the place.
  dots(g, X) { for (const { p } of this.list) { const met = this.met.has(p.id), on = this.to?.p === p; g.beginPath(); g.arc(X(p.x), X(p.z), on ? 11 : 7, 0, 7); g.fillStyle = met ? '#ffffffb0' : '#ffd24a'; g.strokeStyle = '#1c1a1c'; g.lineWidth = 3; g.stroke(); g.fill(); } }
  update(dt, shown) {
    this.t += dt; const { cam, ctl } = this, o = cam.position, W = innerWidth, H = innerHeight, v = new V(); this.box.hidden = !shown || !this.on && !this.to; this.arrow.hidden = !shown || !this.to; this.trail.visible = !!shown && !!this.path && !ctl.fly; if (!shown) return;
    const spots = []; for (const q of this.list) {
      const p = q.p, d = Math.hypot(p.x - o.x, p.y + 1.6 - o.y, p.z - o.z), on = this.to === q; q.d = d; v.set(p.x, p.y + 2.25 + Math.min(1.6, d * .012), p.z).project(cam); const seen = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02, show = seen && d > 7 && (on || this.on && d < 150); q.sign.hidden = !show; if (!show) continue;
      spots.push({ q, d, on, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H });
    }
    // Near ones first. Signs that would cover a nearer one shrink to their dot.
    spots.sort((a, b) => b.on - a.on || a.d - b.d); const kept = []; for (const s of spots) { const full = (s.on || s.d < 70) && kept.every(k => Math.abs(k.x - s.x) > 170 || Math.abs(k.y - s.y) > 34); if (full) kept.push(s); const e = s.q.sign; e.classList.toggle('full', full); e.classList.toggle('on', s.on); e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; e.style.opacity = s.on ? 1 : (this.met.has(s.q.p.id) ? .55 : 1) * (s.d > 100 ? .7 : 1); const m = metres(s.d); if (full && s.q.far.textContent !== m) s.q.far.textContent = m; }
    this.wait -= dt; if (this.wait < 0) { this.wait = .4; if (!$('people').hidden) for (const q of this.list) q.dist.textContent = metres(q.d) + (this.met.has(q.p.id) ? ', met' : ''); if (this.to) this.check(); }
    if (this.to) { const { p, d } = this.to, a = Math.atan2(p.x - o.x, p.z - o.z) - Math.atan2(-Math.sin(ctl.yaw), -Math.cos(ctl.yaw)); $('way-a').style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(1)}deg)`; const m = metres(d); if ($('way-d').textContent !== m) $('way-d').textContent = m; if (this.trail.visible) this.light(); }
  }
  // Keeps the trail in step with the walker, and finds a new way for those who stray.
  check() {
    const o = this.cam.position, { ctl } = this, f = ctl.feet ?? o.y - 1.68; if (this.to.d < 3.4) { const n = this.to.p.name; this.follow(null); this.note(`Here is ${n}. Walk up and say hello.`, 4500); return; } if (ctl.fly) { this.path = null; return; }
    let bi = -1, bd = 7; const P = this.path; if (P) for (let i = 0; i < P.length; i++) { const d = Math.hypot(P[i][0] - o.x, P[i][2] - o.z) + Math.abs(P[i][1] - f) * 2; if (d < bd) { bd = d; bi = i; } } if (bi < 0) { if ((this.tried ?? -9) < this.t - 3) { this.tried = this.t; this.plan(); } } else this.at = bi;
  }
  light() { const P = this.path, m = new THREE.Matrix4(), c = new THREE.Color(); let n = 0; for (let i = this.at + 1; i < P.length && n < 34; i++) { if ((i & 1) && P.length > 12) continue; const [x, y, z] = P[i], q = P[Math.min(P.length - 1, i + 1)], s = 1 + .35 * Math.sin(this.t * 5 - i * .55); m.makeScale(s, 1, s).setPosition((x + q[0]) / 2, Math.max(y, q[1]) + .09, (z + q[2]) / 2); this.trail.setMatrixAt(n, m); c.copy(this.colour).lerp(new THREE.Color('#ffffff'), .35 + .3 * Math.sin(this.t * 5 - i * .55)); this.trail.instanceColor.setXYZ(n, c.r, c.g, c.b); n++; } this.trail.count = n; this.trail.instanceMatrix.needsUpdate = this.trail.instanceColor.needsUpdate = true; }
}
