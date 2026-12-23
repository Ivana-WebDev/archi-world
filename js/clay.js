// Clay: soft shapes that melt into each other, for faces, hair and carved figures. It takes the same calls as the kit
// (ball, tube, xf), blends everything into one field and wraps a smooth skin around it.
import * as THREE from 'three';
export class Clay {
  constructor(cell = .006, melt = .012) { this.cell = cell; this.melt = melt; this.list = []; this.m = new THREE.Matrix4(); }
  xf(x, y, z, [rx = 0, ry = 0, rz = 0], fn) { const o = this.m; this.m = o.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))); fn(); this.m = o; return this; }
  p(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  ball(x, y, z, rx, ry = rx, rz = rx, melt = this.melt) { return this.oval(x, y, z, rx, ry, rz, melt > 1 ? this.melt : melt, 1); }
  dent(x, y, z, rx, ry = rx, rz = rx, melt = this.melt) { return this.oval(x, y, z, rx, ry, rz, melt, -1); }
  oval(x, y, z, rx, ry, rz, melt, sign) {
    const c = this.p(x, y, z), e = this.m.clone().invert().elements, R = Math.max(rx, ry, rz); this.list.push({ melt, sign, lo: [c.x - R, c.y - R, c.z - R], hi: [c.x + R, c.y + R, c.z + R], d: (X, Y, Z) => { const a = e[0] * X + e[4] * Y + e[8] * Z + e[12] - x, b = e[1] * X + e[5] * Y + e[9] * Z + e[13] - y, g = e[2] * X + e[6] * Y + e[10] * Z + e[14] - z, u = a / rx, v = b / ry, w = g / rz, k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.hypot(u / rx, v / ry, w / rz); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; } }); return this;
  }
  tube(path, r, n, r1 = r) {
    const P = path.map(q => this.p(...q)), L = P.length - 1; for (let i = 0; i < L; i++) { const a = P[i], b = P[i + 1], ra = r + (r1 - r) * i / L, rb = r + (r1 - r) * (i + 1) / L, R = Math.max(ra, rb), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz || 1e-9; this.list.push({ melt: this.melt, sign: 1, lo: [Math.min(a.x, b.x) - R, Math.min(a.y, b.y) - R, Math.min(a.z, b.z) - R], hi: [Math.max(a.x, b.x) + R, Math.max(a.y, b.y) + R, Math.max(a.z, b.z) + R], d: (X, Y, Z) => { const t = Math.max(0, Math.min(1, ((X - a.x) * dx + (Y - a.y) * dy + (Z - a.z) * dz) / q)); return Math.hypot(X - a.x - dx * t, Y - a.y - dy * t, Z - a.z - dz * t) - ra - (rb - ra) * t; } }); } return this;
  }
  field(x, y, z) { let v = 1; for (const s of this.list) { const d = s.d(x, y, z), k = s.melt; if (s.sign > 0) { const h = Math.max(k - Math.abs(v - d), 0) / k; v = Math.min(v, d) - h * h * k * .25; } else { const e = -d, h = Math.max(k - Math.abs(v - e), 0) / k; v = Math.max(v, e) + h * h * k * .25; } } return v; }
  // Surface nets: one point in every cell the skin passes through, joined to its neighbours.
  draw(k) {
    const c = this.cell, pad = this.melt * .5 + c * 2, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; if (!this.list.length) return k; for (const s of this.list) if (s.sign > 0) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.lo[i] - pad); hi[i] = Math.max(hi[i], s.hi[i] + pad); }
    const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / c) + 1), F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, q) => (q * ny + j) * nx + i;
    for (const s of this.list) { const m = s.melt + c * 1.5, A = [0, 1, 2].map(i => Math.max(0, Math.floor((s.lo[i] - m - lo[i]) / c))), B = [0, 1, 2].map(i => Math.min([nx, ny, nz][i] - 1, Math.ceil((s.hi[i] + m - lo[i]) / c))); for (let q = A[2]; q <= B[2]; q++) for (let j = A[1]; j <= B[1]; j++) for (let i = A[0]; i <= B[0]; i++) { const d = s.d(lo[0] + i * c, lo[1] + j * c, lo[2] + q * c), n = at(i, j, q), v = F[n], w = s.melt; if (s.sign > 0) { const h = Math.max(w - Math.abs(v - d), 0) / w; F[n] = Math.min(v, d) - h * h * w * .25; } else { const e = -d, h = Math.max(w - Math.abs(v - e), 0) / w; F[n] = Math.max(v, e) + h * h * w * .25; } } }
    const V = new Map(), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float64Array(8);
    for (let q = 0; q < nz - 1; q++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let neg = 0; for (let b = 0; b < 8; b++) { g[b] = F[at(i + (b & 1), j + (b >> 1 & 1), q + (b >> 2))]; if (g[b] < 0) neg++; } if (!neg || neg === 8) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } x /= n; y /= n; z /= n;
      const l = (a, b, t) => a + (b - a) * t, G = [l(l(g[1] - g[0], g[3] - g[2], y), l(g[5] - g[4], g[7] - g[6], y), z), l(l(g[2] - g[0], g[3] - g[1], x), l(g[6] - g[4], g[7] - g[5], x), z), l(l(g[4] - g[0], g[5] - g[1], x), l(g[6] - g[2], g[7] - g[3], x), y)], L = Math.hypot(...G) || 1; V.set(at(i, j, q), [[lo[0] + (i + x) * c, lo[1] + (j + y) * c, lo[2] + (q + z) * c], G.map(e => e / L)]); }
    const S = [1, nx, nx * ny], quad = (a, b, d, e) => { const Q = [V.get(a), V.get(b), V.get(d), V.get(e)]; if (Q.every(Boolean)) k.face(Q.map(e => e[0]), Q.map(e => e[1])); };
    for (let q = 1; q < nz - 1; q++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = at(i, j, q), a = F[n] < 0; for (let x = 0; x < 3; x++) if (a !== F[n + S[x]] < 0) { const u = S[(x + 1) % 3], w = S[(x + 2) % 3]; if (a) quad(n - u - w, n - w, n, n - u); else quad(n - u - w, n - u, n, n - w); } } return k;
  }
}
