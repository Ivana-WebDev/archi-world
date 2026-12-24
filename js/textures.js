// All surfaces are painted here at start-up; the project ships no image files.
import * as THREE from 'three';
import { rng } from './kit.js';
import { sheet } from './ads.js';
import { boards, earth } from './boards.js';
import { panes } from './panes.js';

const N = 256;
// Seamless cloud noise, 0..1, on a 256 grid.
function cloud(seed, base = 4, oct = 5) {
  const out = new Float32Array(N * N), R = rng(seed); let amp = 1, sum = 0;
  for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= .5) {
    const g = Float32Array.from({ length: f * f }, R); sum += amp;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % f, j1 = (j + 1) % f;
      out[y * N + x] += amp * ((g[j * f + i] * (1 - s) + g[j * f + i1] * s) * (1 - t) + (g[j1 * f + i] * (1 - s) + g[j1 * f + i1] * s) * t);
    }
  }
  return out.map(v => v / sum);
}
const C1 = cloud(1), C2 = cloud(2, 8), C3 = cloud(3, 32, 3);
const at = (c, x, y) => c[((y | 0) & 255) * N + ((x | 0) & 255)];

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
function finish(c, metres, srgb) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres[0], 1 / metres[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// px(x, y) returns [height, r, g, b]; the normal map is worked out from the heights.
function surface(S, metres, strength, px) {
  const H = new Float32Array(S * S), a = new ImageData(S, S), b = new ImageData(S, S);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const p = px(x, y); H[i] = p[0]; a.data[i * 4] = p[1]; a.data[i * 4 + 1] = p[2]; a.data[i * 4 + 2] = p[3]; a.data[i * 4 + 3] = 255; }
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const dx = (H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S]) * strength, dy = (H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]) * strength, l = 127 / Math.hypot(dx, dy, 1);
    b.data[i * 4] = 128 - dx * l; b.data[i * 4 + 1] = 128 + dy * l; b.data[i * 4 + 2] = 128 + l; b.data[i * 4 + 3] = 255;
  }
  const put = im => canvas(S, S, g => g.putImageData(im, 0, 0)), m = [metres, metres];
  return { map: finish(put(a), m, true), normalMap: finish(put(b), m) };
}
// Rows of cut blocks. Returns distance to the nearest joint plus a value unique to each block.
function courses(S, rows, minW, maxW, seed) {
  const R = rng(seed), h = S / rows, list = Array.from({ length: rows }, () => { const cuts = [0]; let x = 0; while (x < S) { x += h * (minW + R() * (maxW - minW)); if (S - x < h * minW) x = S; cuts.push(x); } return { cuts, off: R() * S | 0, id: cuts.map(() => R()) }; });
  return (x, y) => { const j = Math.min(rows - 1, y / h | 0), r = list[j], u = (x + r.off) % S; let i = 0; while (r.cuts[i + 1] <= u) i++; return [Math.min(u - r.cuts[i], r.cuts[i + 1] - u, y - j * h, (j + 1) * h - y), r.id[i]]; };
}

const S = 512, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const grey = (h, v, r = 0, g = 0, b = 0) => [h, v + r, v + g, v + b];
const painted = (w, h, metres, draw, srgb = true) => { const t = finish(canvas(w, h, draw), metres, srgb); return t; };
// Cut stone. rows of blocks over a square of so many metres.
const ashlar = (size, metres, rows, lo, hi, { seed = 7, joint = 4, tone = 34, rough = 1, wob = 3, dark = .2 } = {}) => () => { const c = courses(size, rows, lo, hi, seed); return surface(size, metres, 3.4, (x, y) => {
  const [d, id] = c(x + (at(C3, x, y) - .5) * wob, y), e = sm(.5, joint, d), n = at(C1, x / 2, y / 2), f = at(C3, x * 1.3, y * 1.3), pit = sm(.68, .8, at(C2, x, y)) * rough, v = (206 + id * tone + (n - .5) * 44 * rough + (f - .5) * 34 * rough) * (1 - dark + dark * e) - pit * 18, w = (id * 7 % 1 - .5) * 16 * rough; return [e * .75 + f * .2 * rough + id * .15 * rough - pit * .3, v + 8 + w, v + 2, v - 8 - w]; }); };
// Squares of tile, one colour function per cell.
const cells = (metres, n, joint, col, strength = 2) => () => surface(S, metres, strength, (x, y) => { const c = S / n, i = x / c | 0, j = y / c | 0, u = x % c, v = y % c, d = Math.min(u, v, c - 1 - u, c - 1 - v), e = sm(-.5, joint, d), [r, g, b] = col(i, j, u / c, v / c, x, y), k = (.72 + .28 * e) * (.94 + .12 * at(C3, i * 31 + 7, j * 17 + 3)); return [e, r * k, g * k, b * k]; });
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], pal = (...a) => a.map(hex), h2 = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
const bricks = (metres, rows, a, b, mortar) => () => surface(S, metres, 3, (x, y) => { const h = S / rows, j = y / h | 0, w = h * 3.2, n = Math.round(S / w), W = S / n, u = (x + (j % 2) * W / 2) % S, i = u / W | 0, d = Math.min(u % W, W - u % W, y % h, h - y % h), e = sm(.4, 2.4, d), t = h2(i, j), f = at(C3, x, y) * 26 - 13; return [e * .7 + f * .01, ...[0, 1, 2].map(q => (a[q] + (b[q] - a[q]) * t + f) * e + mortar[q] * (1 - e))]; });
// Star-and-cross and strapwork patterns, drawn once and repeated.
const starTile = (base, colours, line) => () => ({ map: painted(512, 512, [2, 2], g => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); const c = 128; g.lineWidth = 6; g.strokeStyle = line;
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { const x = i * c, y = j * c; for (const [r, col] of [[60, colours[(i + j) % 2]], [36, line], [28, colours[2]], [12, line]]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? r * .76 : r; g.lineTo(x + Math.sin(a) * q, y + Math.cos(a) * q); } g.closePath(); g.fill(); } }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * c + 64, y = j * c + 64; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = colours[3]; g.fillRect(-17, -17, 34, 34); g.strokeRect(-17, -17, 34, 34); g.fillStyle = line; g.fillRect(-6, -6, 12, 12); g.restore(); }
}) });
const leafSpray = (n, rx, ry, spread, [r, g0, b]) => () => { const t = new THREE.CanvasTexture(canvas(128, 128, g => { const R = rng(41); for (let i = 0; i < n; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * spread, v = 120 + R() * 110; g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(R() * 6.3); g.fillStyle = `rgb(${v * r},${v * g0},${v * b})`; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.restore(); } })); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { map: t }; };
const MAKE = {
  stone: ashlar(1024, 5.2, 14, 1.1, 2.6), smooth: ashlar(S, 5, 7, 1.6, 2.8, { rough: .3, tone: 14, joint: 2, wob: 0, dark: .16 }), blocks: ashlar(S, 7, 6, 1.2, 2.4, { rough: 1.3, joint: 5, seed: 3 }), rubble: ashlar(1024, 4.6, 20, .8, 2, { rough: 1.6, tone: 60, joint: 6, wob: 11, seed: 9, dark: .3 }), rustic: ashlar(S, 4.4, 6, 1.5, 2.1, { rough: .8, joint: 16, dark: .4, seed: 5 }),
  paving: ashlar(1024, 5, 8, 1, 2.1, { seed: 11, dark: .3 }), slabs: ashlar(S, 6, 5, 1, 1.7, { seed: 13, rough: .5, tone: 20, joint: 3, wob: 0, dark: .25 }),
  marble: () => surface(S, 4, .6, (x, y) => { const n = at(C1, x / 2, y / 2), w = at(C2, x / 2 + n * 60, y / 2 + n * 90), v = 236 - sm(.1, 0, Math.abs(w - .5)) * 46 * n - (n - .5) * 24; return [n * .3, v, v - 2, v - 5]; }),
  plaster: () => surface(S, 4, 2, (x, y) => { const n = at(C1, x / 2, y / 2), f = at(C3, x, y), v = 240 + (n - .5) * 16 + (f - .5) * 10; return [f * .3, v, v - 1, v - 3]; }),
  floor: cells(2.4, 2, 2, (i, j, u, v, x, y) => { const c = (i + j) & 1, k = (c ? 150 : 226) + (at(C1, x, y) - .5) * 60; return [k, k * .96, k * .9]; }, 1), stucco: () => surface(S, 4, 2.2, (x, y) => { const n = at(C1, x / 2, y / 2), f = at(C3, x, y), m = at(C2, x / 2 + 90, y / 2), p = sm(.6, .66, n) * 16, v = 228 + (m - .5) * 46 + (f - .5) * 18 - p; return [f * .35 + p * .02, v, v - 2, v - 5]; }),
  mud: () => surface(S, 4, 3.4, (x, y) => { const c = courses1(x, y), n = at(C1, x / 2, y / 2), f = at(C3, x, y), v = 210 + (n - .5) * 70 + (f - .5) * 40 - (1 - c) * 22; return [f * .6 + c * .3, v + 6, v, v - 10]; }),
  board: () => surface(S, 4, 3, (x, y) => { const p = y / S * 16, r = p % 1, e = sm(0, .08, Math.min(r, 1 - r)), g = at(C2, x / 3, y * 3), m = at(C1, x / 2, y / 2), hole = Math.hypot((x % 256) - 128, (y % 256) - 128) < 5 ? 1 : 0, v = (206 + h2(p | 0, 3) * 24 + (g - .5) * 34 + (m - .5) * 50) * (.84 + .16 * e) - hole * 90; return [e * .6 + g * .4 - hole, v + 2, v, v - 3]; }),
  panel: () => surface(S, 6, 1.6, (x, y) => { const c = 256, d = Math.min(x % c, y % 170, c - x % c, 170 - y % 170), e = sm(0, 3, d), m = at(C1, x / 2, y / 2), f = at(C3, x, y), v = (222 + (m - .5) * 36 + (f - .5) * 12 + h2(x / c | 0, y / 170 | 0) * 10) * (.72 + .28 * e); return [e + f * .1, v, v, v - 2]; }),
  brick: bricks(2.4, 26, hex('#b87860'), hex('#98604c'), hex('#b8a992')), pale: bricks(2.4, 26, hex('#dcc9a6'), hex('#c4ac84'), hex('#cfc4ae')), roman: bricks(2.2, 32, hex('#c9805c'), hex('#b0694a'), hex('#d2c2a8')),
  band: () => { const c = courses(S, 7, 1.4, 2.4, 15); return surface(S, 5, 3, (x, y) => { const p = y / S * 4 % 1, n = at(C1, x / 2, y / 2), f = at(C3, x, y); if (p < .42) { const q = p / .42 * 5, r = q % 1, e = sm(0, .2, Math.min(r, 1 - r)) * sm(0, 3, Math.min((x + (q | 0) * 20) % 40, 40 - (x + (q | 0) * 20) % 40)), k = .65 + .35 * e; return [e * .5, (190 + f * 30) * k, (128 + f * 26) * k, (104 + f * 20) * k]; } const [d, id] = c(x, y), e = sm(0, 4, d), v = (208 + id * 24 + (n - .5) * 50) * (.8 + .2 * e); return [e * .7 + f * .2, v + 6, v - 4, v - 20]; }); },
  roof: () => surface(S, 2.6, 5, (x, y) => { const u = (x / 512 * 10) % 1, row = y / 512 * 6, r = row % 1, id = at(C3, (x / 51.2 | 0) * 37 + (row | 0) * 91, (row | 0) * 53), arc = Math.sin(u * Math.PI), v = (150 + id * 95) * (.45 + .55 * arc) * (.75 + .25 * sm(0, .14, r)); return [arc * .9 + r * .35, v * 1.04, v * .93, v * .86]; }),
  slate: () => surface(S, 3, 3, (x, y) => { const row = y / S * 12, j = row | 0, r = row % 1, u = (x / S * 14 + (j % 2) * .5) % 14, i = u | 0, d = Math.min(u % 1, 1 - u % 1), v = (170 + h2(i, j) * 70) * (.6 + .4 * sm(0, .06, d)) * (.7 + .3 * sm(0, .18, r)); return [r * .7 + sm(0, .06, d) * .3, v, v, v + 3]; }),
  wood: () => surface(S, 1.6, 3, (x, y) => { const p = x / 512 * 8, d = Math.min(p % 1, 1 - p % 1), e = sm(0, .06, d), g = at(C2, x * 3, y / 5 + (p | 0) * 40), v = (195 + g * 80) * (.5 + .5 * e); return [e * .7 + g * .3, v, v, v * .97]; }),
  parquet: cells(1.6, 4, 1.5, (i, j, u, v, x, y) => { const h = (i + j) & 1, s = (h ? v : u) * 4, g = at(C2, h ? x / 4 : x * 3, h ? y * 3 : y / 4), k = 170 + g * 70 - sm(.1, 0, Math.min(s % 1, 1 - s % 1)) * 50; return [k, k * .94, k * .84]; }),
  sand: () => surface(S, 9, 2.4, (x, y) => { const n = at(C1, x, y), r = Math.sin((y + n * 90) / 512 * 6.283 * 14) * .5 + .5, f = at(C3, x * 2, y * 2), v = 214 + n * 24 + f * 16 + r * 6; return [r * .35 + f * .3, v, v * .98, v * .93]; }),
  gravel: () => surface(S, 3, 3.4, (x, y) => { const f = at(C3, x * 2, y * 2), n = at(C2, x, y), v = 180 + f * 70 + (n - .5) * 40; return [f, v, v, v * .96]; }),
  grass: () => surface(S, 5, 3.4, (x, y) => { const n = at(C2, x, y), f = at(C3, x * 2, y), m = at(C1, x, y), v = 118 + n * 80 + f * 90; return [n * .4 + f, v * (.9 + m * .25), v, v * .8]; }),
  hedge: () => surface(256, .9, 6, (x, y) => { const f = at(C3, x * 1.5, y * 1.5), v = 90 + f * 190; return [f * 2, v, v, v * .9]; }),
  cobble: () => { const pts = []; const n = 14; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + .5 + (j % 2) * .5 + (h2(i, j) - .5) * .4) * S / n, (j + .5 + (h2(j, i) - .5) * .35) * S / n, h2(i + 9, j)]); return surface(S, 2.6, 4, (x, y) => { let a = 1e9, b = 1e9, id = 0; const cj = y / S * n | 0; for (let j = cj - 1; j <= cj + 1; j++) { const jj = (j + n) % n, ci = x / S * n - (jj % 2) * .5 | 0; for (let i = ci - 1; i <= ci + 1; i++) { const p = pts[jj * n + (i + n) % n]; let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = p[2]; } else if (d < b) b = d; } } const e = sm(1, 9, b - a), v = (170 + id * 60 + at(C3, x, y) * 24) * (.5 + .5 * e); return [e, v + 3, v, v - 4]; }); },
  setts: bricks(2.2, 12, [205, 202, 196], [158, 156, 152], [104, 100, 94]), asphalt: () => surface(S, 5, 1.6, (x, y) => { const f = at(C3, x * 3, y * 3), n = at(C1, x, y), v = 180 + f * 50 + (n - .5) * 50; return [f, v, v, v]; }),
  terrazzo: () => surface(S, 2, .3, (x, y) => { const f = at(C3, x * 1.4, y * 1.4), g = at(C3, x * 1.4 + 99, y * 1.4 + 31), v = 226; return f > .66 ? [1, 150, 120, 96] : g > .67 ? [1, 96, 110, 108] : f < .32 ? [1, 250, 248, 244] : [1, v, v - 3, v - 8]; }),
  mosaic: cells(1.1, 32, 1, (i, j) => { const t = h2(i, j), k = .72 + t * .42; return [240 * k, 186 * k, 78 * k]; }, 2.4), tiles: starTile('#1f6f8f', ['#1d4f9a', '#1f8f8c', '#f3e6c4', '#e0a93a'], '#f7f1e0'), tilesGreen: starTile('#e9dcc0', ['#2f7d5c', '#1c4f7d', '#c9892f', '#8c2f2a'], '#fbf5e6'),
  trencadis: () => { const P = pal('#2f6fb0', '#e8b23c', '#4c9a6a', '#f2eee2', '#c9523a', '#7ab6cf', '#e7d9b8', '#2a4f86'), n = 12, pts = Array.from({ length: n * n }, (_, k) => [(k % n + h2(k, 1)) * S / n, ((k / n | 0) + h2(k, 2)) * S / n, P[h2(k, 3) * P.length | 0]]); return surface(S, 2, 3, (x, y) => { let a = 1e9, b = 1e9, c = P[0]; const ci = x / S * n | 0, cj = y / S * n | 0; for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const p = pts[((j + n) % n) * n + (i + n) % n]; let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = dx + dy * .9; if (d < a) { b = a; a = d; c = p[2]; } else if (d < b) b = d; } const e = sm(2, 5, b - a); return [e, ...c.map(v => v * e + 205 * (1 - e))]; }); },
  // Rows of incised signs, invented shapes in the spirit of temple reliefs
  relief: () => { const c = canvas(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = '#000'; const R = rng(5); g.lineWidth = 3; for (let x = 0; x < 512; x += 64) { g.fillRect(x, 0, 2, 512); for (let y = 6; y < 500; y += 42) { const k = R() * 8 | 0, X = x + 32, Y = y + 20; g.beginPath(); if (k === 0) g.arc(X, Y, 11, 0, 7); else if (k === 1) { g.ellipse(X, Y, 17, 7, 0, 0, 7); g.moveTo(X + 4, Y); g.arc(X, Y, 4, 0, 7); } else if (k === 2) for (let q = -16; q < 16; q += 4) g.lineTo(X + q, Y + (q % 8 ? 4 : -4)); else if (k === 3) { g.moveTo(X - 10, Y + 14); g.lineTo(X - 8, Y - 8); g.quadraticCurveTo(X + 2, Y - 18, X + 6, Y - 6); g.lineTo(X + 16, Y + 8); g.lineTo(X + 2, Y + 14); } else if (k === 4) { g.moveTo(X, Y + 16); g.lineTo(X, Y - 2); g.moveTo(X - 9, Y + 2); g.lineTo(X + 9, Y + 2); g.moveTo(X + 5, Y - 9); g.ellipse(X, Y - 9, 5, 7, 0, 0, 7); } else if (k === 5) g.rect(X - 14, Y - 8, 28, 16); else if (k === 6) { g.moveTo(X - 14, Y + 12); g.lineTo(X, Y - 12); g.lineTo(X + 14, Y + 12); } else { g.moveTo(X - 6, Y + 16); g.lineTo(X - 6, Y - 14); g.quadraticCurveTo(X + 14, Y - 14, X + 2, Y); } g.stroke(); } } }), d = c.getContext('2d').getImageData(0, 0, 512, 512).data, col = pal('#b4552f', '#2f6f8a', '#c99a3a', '#4f7f5a'); return surface(S, 5, 5, (x, y) => { const k = d[(y * 512 + x) * 4] / 255, n = at(C1, x / 2, y / 2), f = at(C3, x, y), v = 214 + (n - .5) * 50 + (f - .5) * 26, q = col[((x / 64 | 0) + (y / 42 | 0) * 3) % 4], m = (1 - k) * .55; return [k * .6 + f * .15, (v + 8) * (1 - m) + q[0] * m, v * (1 - m) + q[1] * m, (v - 14) * (1 - m) + q[2] * m]; }); },
  fresco: () => ({ map: painted(1024, 512, [24, 12], g => { // clouds and small robed figures, soft as old plaster
    const R = rng(3), s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#8fb2cf'); s.addColorStop(.55, '#cfd3c4'); s.addColorStop(1, '#8fb2cf'); g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 210; i++) { const x = R() * 1024, y = R() * 512, r = 18 + R() * 62; for (const o of [-1024, 0, 1024]) for (const p of [-512, 0, 512]) { const q = g.createRadialGradient(x + o - r * .25, y + p - r * .3, 2, x + o, y + p, r); q.addColorStop(0, ['rgba(255,247,228,.85)', 'rgba(250,226,186,.8)', 'rgba(242,214,196,.75)'][i % 3]); q.addColorStop(1, 'rgba(214,190,166,0)'); g.fillStyle = q; g.fillRect(x + o - r, y + p - r, r * 2, r * 2); } }
    for (let i = 0; i < 40; i++) { const k = .8 + R() * .6, c = ['#a8584a', '#5a779c', '#c9a25c', '#83906a', '#b98672', '#ded2ba'][i % 6]; g.save(); g.translate(40 + (i * 157) % 944, 40 + (i * 89) % 432); g.rotate((R() - .5) * 1.1); g.scale(k, k); g.globalAlpha = .72; g.fillStyle = c; g.beginPath(); g.moveTo(-5, -22); g.bezierCurveTo(-12, -4, -18, 14, -22, 30); g.bezierCurveTo(-8, 36, 10, 24, 26, 32); g.bezierCurveTo(18, 12, 12, -6, 5, -22); g.fill(); g.strokeStyle = 'rgba(70,50,40,.35)'; g.lineWidth = 1.6; for (const u of [-8, 0, 9]) { g.beginPath(); g.moveTo(u * .3, -16); g.quadraticCurveTo(u * .8, 8, u * 1.7, 28); g.stroke(); } g.strokeStyle = '#d9ad88'; g.lineWidth = 4; g.beginPath(); g.moveTo(-5, -16); g.lineTo(-17, -22 - R() * 10); g.moveTo(5, -16); g.lineTo(17, -8 - R() * 18); g.stroke(); g.fillStyle = '#dcb28e'; g.beginPath(); g.arc(0, -29, 6, 0, 7); g.fill(); g.fillStyle = '#6a4a34'; g.beginPath(); g.arc(0, -31.5, 5.6, 3, 6.4); g.fill(); g.restore(); }
  }) }),
  stained: () => ({ map: painted(512, 1024, [1, 1], (g, w, h) => {
    const R = rng(21), p = ['#1d3f9e', '#2458c4', '#a81f2c', '#d8a62c', '#1f7a55', '#7c2a86', '#e6d9b0', '#3a86c8', '#c9512a'], pick = () => p[R() * p.length | 0]; g.fillStyle = '#16245c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0a0a0c'; g.lineWidth = 4; const c = 32;
    for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) { g.fillStyle = R() < .6 ? p[R() * 2 | 0] : pick(); g.globalAlpha = .75 + R() * .25; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + c, y + 16); g.lineTo(x + 16, y + c); g.lineTo(x, y + 16); g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1; }
    for (let y = 85; y < h; y += 171) for (const x of [85, 256, 427]) { for (let r = 66, k = 0; r > 10; r -= 17, k++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = k === 0 ? p[i % 2 ? 2 : 3] : pick(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + .5236); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#f1dfae'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.stroke(); } }) }),
  curtain: () => cells(1, 1, 5, () => [255, 255, 255], 1.5)(), rail: () => ({ map: painted(128, 128, [1, 1], g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 9); g.fillRect(0, 116, 128, 8); for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 6, 0, 4, 128); }, false) }), curl: () => ({ map: painted(256, 256, [1.6, 1.1], g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 12); g.fillRect(0, 240, 256, 12); for (const s of [-1, 1]) { g.save(); g.translate(128, 0); g.scale(s, 1); g.beginPath(); g.moveTo(0, 240); g.bezierCurveTo(20, 120, 130, 170, 112, 70); g.bezierCurveTo(100, 20, 50, 40, 62, 80); g.moveTo(0, 14); g.bezierCurveTo(10, 90, 60, 130, 40, 180); g.moveTo(128, 240); g.lineTo(128, 12); g.stroke(); g.restore(); } }, false) }),
  leaf: leafSpray(34, 9, 4.6, 46, [.86, 1, .5]), needle: leafSpray(70, 13, 1.8, 46, [.75, 1, .62]), blossom: leafSpray(60, 6, 5, 48, [1.1, .82, .92]),
  memphis: () => ({ map: painted(512, 512, [4, 4], g => { const R = rng(8); g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 512, 512); const c = ['#ef5b7b', '#23b5af', '#f6c338', '#2b2b33', '#6f63c9']; for (let i = 0; i < 90; i++) { const x = 20 + R() * 472, y = 20 + R() * 472; g.save(); g.translate(x, y); g.rotate(R() * 6.3); g.strokeStyle = g.fillStyle = c[i % 5]; g.lineWidth = 7; g.beginPath(); if (i % 3 === 0) { for (let q = 0; q < 5; q++) g.lineTo(q * 9 - 18, q % 2 ? 8 : -8); g.stroke(); } else if (i % 3 === 1) { g.moveTo(-10, 9); g.lineTo(10, 9); g.lineTo(0, -10); g.fill(); } else { g.arc(0, 0, 7, 0, 7); g.stroke(); } g.restore(); } }) }),
  info: () => boards('wide'), infoTall: () => boards('tall'), earth,
  panes, ads: () => sheet('wide'), adsTall: () => sheet('tall'),
  // The only blue sky in the city of Conformism: a printed ceiling.
  fakesky: () => ({ map: painted(512, 512, [40, 40], g => { const im = g.createImageData(512, 512); for (let y = 0, i = 0; y < 512; y++) for (let x = 0; x < 512; x++, i += 4) { const c = sm(.5, .68, at(C1, x / 2, y / 2) * .7 + at(C2, x / 2, y / 2) * .3); im.data[i] = 70 + 185 * c; im.data[i + 1] = 160 + 92 * c; im.data[i + 2] = 245 + 8 * c; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }) }),
  squares: cells(2, 4, 1, (i, j) => (i + j) & 1 ? [40, 38, 44] : [244, 240, 232], .8),
  noise: () => { const nz = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { nz[i * 4] = C1[i] * 255; nz[i * 4 + 1] = C2[i] * 255; nz[i * 4 + 2] = C3[i] * 255; nz[i * 4 + 3] = 255; } const t = new THREE.DataTexture(nz, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; } };
const mudRows = courses(512, 18, 1.8, 2.6, 23), courses1 = (x, y) => sm(0, 5, mudRows(x + (at(C3, x, y) - .5) * 8, y)[0]);
export const TEXTURES = Object.keys(MAKE);
const made = new Map();
// Painted on first use and kept, so only the surfaces a style needs are ever made.
export function tex(name) { if (!made.has(name)) made.set(name, MAKE[name]()); return made.get(name); }
