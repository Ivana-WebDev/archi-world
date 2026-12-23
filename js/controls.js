// Walking with collision, a camera drone that holds its height, and touch. Drag anywhere to look around.
import * as THREE from 'three';
export class Controls {
  constructor(cam, el, stick) {
    Object.assign(this, { cam, el, keys: new Set(), yaw: 0, pitch: 0, fly: false, vel: new THREE.Vector3(), joy: [0, 0], feet: 0, bob: 0, enabled: false, vy: 0, goal: 0, roll: 0, tilt: 0, landing: null });
    this.load({ solids: [], floors: [], H: () => 0, R: 140, far: 300 });
    const drag = new Map(); let moved = 0;
    el.addEventListener('pointerdown', e => { if (!this.enabled) return; el.setPointerCapture?.(e.pointerId); drag.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; el.focus(); });
    el.addEventListener('pointermove', e => { const p = drag.get(e.pointerId); if (document.pointerLockElement === el) this.look(e.movementX, e.movementY, .0022); else if (p) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); this.look(-dx, -dy, e.pointerType === 'touch' ? .0052 : .0036); drag.set(e.pointerId, [e.clientX, e.clientY]); } });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => drag.delete(e.pointerId));
    el.addEventListener('dblclick', () => { if (this.enabled && matchMedia('(pointer:fine)').matches) try { el.requestPointerLock()?.catch?.(() => {}); } catch {} });
    el.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this.zoom = THREE.MathUtils.clamp((this.zoom ?? 62) + e.deltaY * .02, 24, 72); }, { passive: false });
    addEventListener('keydown', e => { if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) && !/^(Key|Space)/.test(e.code)) return; if (/^(Key[WASDQECR]|Arrow|Space|Shift)/.test(e.code)) { if (/Arrow|Space/.test(e.code) && e.target.tagName !== 'BUTTON') e.preventDefault(); this.keys.add(e.code); this.used = true; } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    let id = null; const nub = stick.firstElementChild, mv = e => { const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.joy = [x, y]; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
    stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); mv(e); this.used = true; }); stick.addEventListener('pointermove', e => e.pointerId === id && mv(e)); for (const n of ['pointerup', 'pointercancel']) stick.addEventListener(n, () => { id = null; this.joy = [0, 0]; nub.style.transform = ''; });
  }
  // Takes a world: what is solid, what can be stood on, the shape of the land, how far you may walk (R) and fly (far).
  load({ solids, floors, H, R, far, lifts = [] }) {
    const bucket = list => { const grid = new Map(); for (const s of list) for (let i = Math.floor(s.x0 / 8 - .1); i <= Math.floor(s.x1 / 8 + .1); i++) for (let j = Math.floor(s.z0 / 8 - .1); j <= Math.floor(s.z1 / 8 + .1); j++) { const k = i + ',' + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(s); } return grid; };
    this.grid = bucket(solids.filter(s => s.walk)); this.air = bucket(solids); this.fl = bucket(floors); this.H = H; this.R = R; this.far = far; this.lifts = lifts; this.ride = null; this.wait = 0;
  }
  // Height of the highest thing you could stand on here without it being above y.
  ground(x, z, y = 1e9) { let g = this.H(x, z); for (const f of this.fl.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) ?? []) { if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const P = f.poly; let ok = true; for (let i = 0, j = P.length - 1; i < P.length && ok; j = i++) if ((x - P[j][0]) * -(P[i][1] - P[j][1]) + (z - P[j][1]) * (P[i][0] - P[j][0]) > 1e-6) ok = false; if (!ok) continue; const [a, b, c] = P, d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / d, h = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (h <= y && h > g) g = h; } return g; }
  // Low ground is under water, except in rooms that were dug on purpose.
  wet(x, z, y, low = -.45) { return y < low && !this.H.pits?.some(p => x > p[0] && x < p[2] && z > p[1] && z < p[3]); }
  look(dx, dy, s) { const z = this.cam.fov / 62; this.yaw -= dx * s * z; this.pitch = THREE.MathUtils.clamp(this.pitch - dy * s * z, -1.45, 1.45); this.used = true; }
  place(p, look, fly) { this.cam.position.set(...p); const d = new THREE.Vector3(...look).sub(this.cam.position); this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); this.fly = !!fly; this.landing = null; this.ride = null; this.wait = 0; this.goal = p[1]; this.roll = this.tilt = 0; this.vel.set(0, 0, 0); this.vy = 0; if (!fly) { this.feet = this.ground(p[0], p[2], p[1] - 1); this.cam.position.y = this.feet + 1.68; } this.apply(); }
  apply() { this.cam.rotation.set(this.pitch + this.tilt, this.yaw, this.roll, 'YXZ'); }
  // Push a circle of radius r out of anything solid at this height.
  collide(p, y, r, grid = this.grid) { const near = grid.get(Math.floor(p.x / 8) + ',' + Math.floor(p.z / 8)); if (!near) return; for (let n = 0; n < 3; n++) for (const s of near) { if (s.y1 < y + .5 || s.y0 > y + 1.8) continue; if (s.round) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || .001, m = s.r + r; if (d < m) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } } else if (s.poly) { // convex outline: push out through the nearest side
        const P = s.poly; let best = -1e9, bi = 0, bx = 0, bz = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[i][0] - P[j][0], ez = P[i][1] - P[j][1], L = Math.hypot(ex, ez) || 1, nx = -ez / L, nz = ex / L, d = (p.x - P[j][0]) * nx + (p.z - P[j][1]) * nz; if (d > best) { best = d; bi = j; bx = nx; bz = nz; } } if (best < r) { p.x += bx * (r - best); p.z += bz * (r - best); }
      } else { const cx = Math.max(s.x0, Math.min(s.x1, p.x)), cz = Math.max(s.z0, Math.min(s.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else { const o = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], i = o.indexOf(Math.min(...o)); if (i === 0) p.x = s.x0 - r; else if (i === 1) p.x = s.x1 + r; else if (i === 2) p.z = s.z0 - r; else p.z = s.z1 + r; } } } }
  // Everything that covers this spot, seen from above.
  over(x, z, m = 0) { return (this.air.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) ?? []).filter(s => { if (s.round) return Math.hypot(x - s.x, z - s.z) < s.r + m; if (x < s.x0 - m || x > s.x1 + m || z < s.z0 - m || z > s.z1 + m) return false; if (!s.poly) return true; const P = s.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[i][0] - P[j][0], ez = P[i][1] - P[j][1], L = Math.hypot(ex, ez) || 1; if (((x - P[j][0]) * -ez + (z - P[j][1]) * ex) / L > m) return false; } return true; }); }
  // The closest open ground to a point, searched in widening rings.
  open(x, z) { for (let r = 0; r < 120; r += 2) for (let i = 0, n = Math.max(1, r * 2); i < n; i++) { const X = x + Math.sin(i / n * 6.283) * r, Z = z + Math.cos(i / n * 6.283) * r; if (Math.hypot(X, Z) < this.R && this.H(X, Z) > -.4 && !this.over(X, Z, .6).length) return [X, Z]; } return [x, z]; }
  takeOff(h = 20) { const p = this.cam.position; if (this.over(p.x, p.z).some(s => !s.round && s.y1 > p.y + 1)) return false; this.fly = true; this.landing = null; this.goal = p.y + h; this.aim = -.32; this.vel.set(0, 0, 0); return true; }
  land() { const p = this.cam.position, [x, z] = this.open(p.x, p.z); this.landing = { x, z, y: this.ground(x, z, p.y) + 1.68, clear: Math.hypot(x - p.x, z - p.z) < 1 }; }
  setAltitude(y) { this.goal = THREE.MathUtils.clamp(y, 1.7, 180); this.landing = null; }
  update(dt) {
    const k = this.keys, h = c => k.has(c) ? 1 : 0; let f = h('KeyW') + h('ArrowUp') - h('KeyS') - h('ArrowDown') - this.joy[1], s = h('KeyD') - h('KeyA') + this.joy[0]; this.yaw += (h('ArrowLeft') - h('ArrowRight')) * dt * 1.5;
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } const run = h('ShiftLeft') || h('ShiftRight'), p = this.cam.position, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); this.stepped = false;
    if (this.fly) this.drone(dt, f, s, h('KeyE') + h('KeyR') + h('Space') - h('KeyQ') - h('KeyC'), run, sy, cy);
    else { const sp = run ? 6.2 : 2.9; this.vel.lerp(new THREE.Vector3(-sy * f + cy * s, 0, -cy * f - sy * s).multiplyScalar(sp), 1 - Math.exp(-dt * 11)); const n = Math.ceil(this.vel.length() * dt / .15) || 1; for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n; this.collide(p, this.feet, .34); if (this.H(p.x, p.z) < -.45 && this.wet(p.x, p.z, this.ground(p.x, p.z, this.feet + .7))) { p.x = ox; p.z = oz; } } // banks stop you at the water
      const D = Math.hypot(p.x, p.z); if (D > this.R) { p.x *= this.R / D; p.z *= this.R / D; }
      const lift = this.lift(dt), g = this.ground(p.x, p.z, this.feet + .7); if (lift) this.vy = 0; else if (this.feet > g + .6) { this.vy -= 12 * dt; this.feet = Math.max(g, this.feet + this.vy * dt); } else { this.vy = 0; this.feet += (g - this.feet) * (1 - Math.exp(-dt * 12)); } const v = Math.hypot(this.vel.x, this.vel.z), b0 = Math.floor(this.bob); this.bob += v * dt * (run ? .95 : 1.3); if (v > .5 && Math.floor(this.bob) !== b0) this.stepped = true; p.y = this.feet + 1.68 + Math.sin(this.bob * Math.PI * 2) * .018 * Math.min(1, v / 2) * (this.calm ? 0 : 1); this.roll *= Math.exp(-dt * 6); this.tilt *= Math.exp(-dt * 6); }
    const fv = this.zoom ?? 62; if (Math.abs(this.cam.fov - fv) > .05) { this.cam.fov += (fv - this.cam.fov) * Math.min(1, dt * 8); this.cam.updateProjectionMatrix(); } this.apply(); }
  // Lifts: stand still on the plate and it rises to the next level, waits, and goes on. From the top it returns to the ground.
  lift(dt) {
    const p = this.cam.position; let L = this.ride?.L;
    if (!L) { L = this.lifts.find(l => Math.hypot(p.x - l.x, p.z - l.z) < l.r - .15); const i = L ? L.levels.findIndex(y => Math.abs(y - this.feet) < .4) : -1; if (i < 0) { this.wait = 0; this.rode = false; return false; } if (!this.wait) this.onLift?.(L, i, false); L.y = L.levels[i]; this.wait += Math.hypot(this.vel.x, this.vel.z) < .7 ? dt : 0.0001; if (this.wait < (this.rode ? 4 : 1.3)) return false; const j = (i + 1) % L.levels.length; this.ride = { L, i: j, a: this.feet, b: L.levels[j] + .02, t: 0, T: 1.2 + Math.abs(L.levels[j] - this.feet) / 13 }; }
    const q = this.ride, dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz), m = L.r - .5; if (d > m) { p.x = L.x + dx / d * m; p.z = L.z + dz / d * m; }
    q.t = Math.min(1, q.t + dt / q.T); this.feet = q.a + (q.b - q.a) * q.t * q.t * (3 - 2 * q.t); L.y = this.feet; if (q.t === 1) { this.ride = null; this.wait = .001; this.rode = true; this.onLift?.(L, q.i, true); } return true;
  }
  // Forward and sideways stay level wherever you look. Height only changes when you ask for it, and holds when you let go.
  drone(dt, f, s, lift, run, sy, cy) {
    const p = this.cam.position, L = this.landing;
    if (L) { if (f || s || lift) { this.landing = null; this.goal = p.y; } else { const d = Math.hypot(L.x - p.x, L.z - p.z), t = 1 - Math.exp(-dt * 2.2); p.x += (L.x - p.x) * t; p.z += (L.z - p.z) * t; const low = d > 1.2 ? Math.max(L.y, p.y) : L.y; p.y += Math.max(-26 * dt, (low - p.y) * (1 - Math.exp(-dt * 2.4)) - .5 * dt * (d <= 1.2 ? 1 : 0)); this.pitch += (0 - this.pitch) * t; this.roll *= 1 - t; this.tilt *= 1 - t; if (p.y <= L.y + .05) { p.y = L.y; this.feet = L.y - 1.68; this.fly = false; this.landing = null; this.vel.set(0, 0, 0); this.onLand?.(); } return; } }
    if (this.aim !== undefined) { this.pitch += (this.aim - this.pitch) * (1 - Math.exp(-dt * 1.8)); if (this.used && (f || s) || Math.abs(this.aim - this.pitch) < .02) this.aim = undefined; }
    const sp = (run ? 32 : 11) * (1 + Math.min(1, p.y / 110)), vx = this.vel.x, vz = this.vel.z; const e = 1 - Math.exp(-dt * (f || s ? 2.6 : 3.4)); this.vel.x += ((-sy * f + cy * s) * sp - vx) * e; this.vel.z += ((-cy * f - sy * s) * sp - vz) * e;
    if (lift) this.goal = THREE.MathUtils.clamp(this.goal + lift * dt * (run ? 26 : 10), 1.7, 180);
    const n = Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .4) || 1; for (let i = 0; i < n; i++) { p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n; const ox = p.x, oz = p.z; this.collide(p, p.y - 1.2, .7, this.air); if (Math.hypot(p.x - ox, p.z - oz) > .01) { this.vel.x *= .8; this.vel.z *= .8; } }
    const D = Math.hypot(p.x, p.z); if (D > this.far) { p.x *= this.far / D; p.z *= this.far / D; }
    let floor = Math.max(-1, this.H(p.x, p.z)) + 1.2; for (const q of this.over(p.x, p.z, .4)) if (q.y1 < p.y + .2) floor = Math.max(floor, q.y1 + 1.2); const want = Math.max(this.goal, floor); if (lift < 0) this.goal = Math.max(this.goal, floor);
    const dy = want - p.y, vy = THREE.MathUtils.clamp(dy * 1.9, run ? -30 : -14, run ? 30 : 16); this.vy += (vy - this.vy) * (1 - Math.exp(-dt * 5)); p.y = Math.max(floor, p.y + this.vy * dt); this.hover = (this.hover ?? 0) + dt;
    const side = (this.vel.x * cy - this.vel.z * sy) / sp, fwd = (-this.vel.x * sy - this.vel.z * cy) / sp, m = this.calm ? 0 : 1, a = 1 - Math.exp(-dt * 4); this.roll += (-side * .1 * m - this.roll) * a; this.tilt += (-fwd * .055 * m - this.tilt) * a; if (m) p.y += Math.sin(this.hover * 1.7) * .012;
  }
}
