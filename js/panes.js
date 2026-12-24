// The living screens of Bio-technology, painted once: sap, rivers, bones and seeds, on glass that is shaped like a leaf. They measure and explain, and nothing on them is for sale.
import * as THREE from 'three';
import { rng } from './kit.js';
const TAU = Math.PI * 2, HEAD = 'Bellota', BODY = '"Hanken Grotesk", sans-serif', W = 640, H = 480;
export const FONTS = ['40px Bellota', '500 40px "Hanken Grotesk"'];
const say = (g, t, y, px, c, face = BODY, w = '500') => { let s = px; g.textAlign = 'center'; g.fillStyle = c; do g.font = `${w} ${s}px ${face}`; while (g.measureText(t).width > W * .62 && (s -= 1) > 10); g.fillText(t, W / 2, y); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const line = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const q of p) g.lineTo(...q); g.stroke(); };
const branch = (g, R, x, y, a, l, w, c, min = 9) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; line(g, [[x, y], [(x + X) / 2 + (R() - .5) * l * .2, (y + Y) / 2 + (R() - .5) * l * .2], [X, Y]], c, w); if (l < min) return dot(g, X, Y, 2.6, '#fff2b0'); for (const s of [1, -1]) branch(g, R, X, Y, a + s * (.38 + R() * .22), l * (.72 + R() * .12), w * .7, c, min); };
const DEEP = ['#0c3a38', '#1c6a58'], DUSK = ['#2a2348', '#7a4a6a'], SUN = ['#6a3a1c', '#d08a3a'], MOSS = ['#22361a', '#5f7f34'];
const pane = (tint, head, foot, draw, ink = '#f6f3da') => (g, R) => { const q = g.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * .56); q.addColorStop(0, tint[1]); q.addColorStop(1, tint[0]); g.fillStyle = q; g.fillRect(0, 0, W, H); draw(g, R); say(g, head, 88, 42, ink, HEAD, ''); say(g, foot, 424, 23, ink); };

const LIST = [
  // How nature draws
  pane(DEEP, 'How a leaf divides', 'Every vein carries what its branches need', (g, R) => { for (const s of [0, Math.PI]) branch(g, R, W / 2, 250, s, 74, 9, '#8ff0c0'); for (const s of [1, -1]) branch(g, R, W / 2, 250, s * Math.PI / 2, 38, 6, '#8ff0c0', 12); }),
  pane(SUN, 'The angle of a sunflower', '137.5 degrees, and no seed hides another', g => { for (let i = 1; i < 420; i++) { const a = i * 2.39996, r = Math.sqrt(i) * 6.4; dot(g, W / 2 + Math.cos(a) * r, 250 + Math.sin(a) * r, 1.6 + i * .006, i % 21 === 0 ? '#ffffff' : i % 34 === 0 ? '#5a2410' : '#ffe08a'); } }),
  pane(DUSK, 'Where a bone is thick', 'Only where it carries. We build in the same way', g => { for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) { const x = 142 + i * 25.4 + j % 2 * 12, y = 142 + j * 27, t = Math.abs(Math.sin(i * .42 + .4) * Math.cos(j * .34 - .5)); g.strokeStyle = `hsl(${330 - t * 300} 85% ${64 + t * 14}%)`; g.lineWidth = 2 + t * 8; g.beginPath(); for (let e = 0; e <= 6; e++) g.lineTo(x + Math.sin(e / 6 * TAU) * 15, y + Math.cos(e / 6 * TAU) * 15); g.stroke(); } }),
  pane(['#1a4a5a', '#7fc4c0'], 'What bubbles know', 'Three walls meet, always at 120 degrees', (g, R) => { const P = Array.from({ length: 22 }, () => [120 + R() * 400, 120 + R() * 260]); for (let y = 116; y < 392; y += 4) for (let x = 100; x < 544; x += 4) { let a = 1e9, b = 1e9; for (const p of P) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } if (b - a < 7) dot(g, x, y, 2.6, '#ffffff'); else if (b - a > 34) { g.globalAlpha = .25; dot(g, x, y, 3, '#f8c0d8'); g.globalAlpha = 1; } } }),
  // How the valley feels
  pane(DEEP, 'The river slept well', '14 degrees, clear to the bottom, 31 otters', g => { for (let j = 0; j < 9; j++) line(g, Array.from({ length: 40 }, (_, i) => [90 + i * 12, 170 + j * 21 + Math.sin(i * .28 + j * .5) * (16 - j)]), ['#8fe0ff', '#7dffd0', '#d0fff0'][j % 3], 3 + j % 3 * 2); for (const [x, y] of [[230, 214], [260, 222], [410, 300]]) { g.fillStyle = '#ffd08a'; g.beginPath(); g.ellipse(x, y, 13, 5, .3, 0, TAU); g.fill(); } }),
  pane(MOSS, 'Sap is rising', 'The old oak drank 400 litres since dawn', (g, R) => { branch(g, R, W / 2, 392, -Math.PI / 2, 74, 17, '#d8f08a', 11); }),
  pane(['#3a4a6a', '#e0b090'], 'Air, this morning', 'Hay, rain in the west, a little honey', g => { for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 62 + 38 * Math.sin(i * 1.7) ** 2 + 14 * Math.sin(i * .6); line(g, [[W / 2 + Math.cos(a) * 46, 254 + Math.sin(a) * 46], [W / 2 + Math.cos(a) * r * 1.25, 254 + Math.sin(a) * r * 1.25]], ['#fff0c0', '#ffc4a0', '#c8e8d8'][i % 3], 6); } }),
  pane(MOSS, 'Where the deer walked', 'So the new path will bend around the birches', (g, R) => { for (let j = 0; j < 7; j++) { let x = 110, y = 160 + j * 32, a = 0; const p = [[x, y]]; for (let i = 0; i < 26; i++) { a += (R() - .5) * .7; a *= .9; x += 16.4; y += Math.sin(a) * 15; p.push([x, Math.max(130, Math.min(388, y))]); } line(g, p, j === 3 ? '#ffd46a' : '#c8e08a88', j === 3 ? 7 : 3); } for (const [x, y] of [[250, 170], [290, 190], [380, 340], [420, 320]]) dot(g, x, y, 14, '#f4f0dc55'); }),
  // At work
  pane(['#3a2a22', '#a8745a'], 'Ten thousand houses', 'This one stands with the least. Shall we ask the family?', (g, R) => { for (let i = 0; i < 40; i++) { const x = 130 + i % 10 * 42, y = 152 + (i / 10 | 0) * 66, n = 3 + (R() * 4 | 0), l = .1 + R() * .22, on = i === 24; g.fillStyle = on ? '#ffe28a' : '#f0d8c066'; g.beginPath(); for (let e = 0; e <= 30; e++) { const a = e / 30 * TAU, r = (on ? 27 : 17) * (1 + l * Math.cos(a * n + i)); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }),
  pane(DUSK, 'Threads under the meadow', 'The birch has sent sugar to the small fir', (g, R) => { const P = Array.from({ length: 26 }, () => [120 + R() * 400, 128 + R() * 250]); P.forEach((p, i) => P.forEach((q, j) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (j > i && d < 96) line(g, [p, [(p[0] + q[0]) / 2 + (R() - .5) * 26, (p[1] + q[1]) / 2 + (R() - .5) * 26], q], '#ffb8d0aa', 2 + R() * 4); })); P.forEach((p, i) => dot(g, ...p, 5 + i % 4 * 2.4, i % 5 ? '#ffe0b0' : '#9affd0')); }),
  pane(['#4a4030', '#f0e4c4'], 'The colours of June', 'Read from petals, bark and one wet beetle', (g, R) => { const C = ['#c8452f', '#e88a2a', '#f2c23a', '#8fae3f', '#3f7f5a', '#2f7f8f', '#5a4a8f', '#a83f7a', '#e79ab4', '#7a4a2a']; for (let i = 0; i < 110; i++) { const a = i * 2.39996, r = Math.sqrt(i) * 12; g.fillStyle = C[(i * 7 + (R() * 3 | 0)) % 10]; g.save(); g.translate(W / 2 + Math.cos(a) * r * 1.5, 252 + Math.sin(a) * r); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, TAU); g.fill(); g.restore(); } }, '#3a2a1a'),
  pane(DEEP, 'This wall is well', 'Warm, dry, and four centimetres taller than in May', g => { for (let i = 0; i < 9; i++) { const x = 142 + i * 44, h = 60 + 120 * Math.abs(Math.sin(i * .8 + .5)); const p = Array.from({ length: 14 }, (_, j) => [x + Math.sin(j * .7 + i) * 8, 384 - j / 13 * h]); line(g, p, '#8ff0c0', 8); dot(g, ...p.at(-1), 11, '#fff2b0'); } }),
];
const COLS = 4, ROWS = 3;
export function panes() {
  const c = Object.assign(document.createElement('canvas'), { width: COLS * W, height: ROWS * H }), g = c.getContext('2d'), R = rng(77);
  LIST.forEach((fn, i) => { g.save(); g.translate(i % COLS * W, (i / COLS | 0) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); fn(g, R); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { map: t };
}
// A screen in the shape of a pebble. at(u, v) gives the place of a point, u and v from -1 to 1 as the viewer sees them; n: which picture; turns: go on to the next one in its row.
export function screen(k, at, n, { turns = true, rim = ['nacre', '#f3e6cf'], r = .05, glow = true } = {}) {
  const c = n % COLS, row = (n / COLS | 0) % ROWS, E = 2.7, tall = u => (1 - Math.abs(u) ** E) ** (1 / E), N = 22, U = i => -Math.cos(i / N * Math.PI), uv = (u, v) => [(c + .5 + u * .47) / COLS, 1 - (row + .5 - v * .47) / ROWS];
  return k.keep(() => {
    k.mat('panes', '#ffffff'); k.c.r = k.R(); k.c.g = turns ? 1 : 0;
    for (let i = 0; i < N; i++) { const a = U(i), b = U(i + 1), s = tall(a), t = tall(b), q = [[a, -s], [b, -t], [b, t], [a, s]].filter((p, j) => !(i === 0 && j === 3) && !(i === N - 1 && j === 2)); k.face(q.map(p => at(...p)), null, q.map(p => uv(...p))); }
    const edge = (m, e) => Array.from({ length: 49 }, (_, i) => { const a = i / 48 * TAU, x = Math.cos(a), y = Math.sin(a); return at(Math.sign(x) * Math.abs(x) ** (2 / E) * m, Math.sign(y) * Math.abs(y) ** (2 / E) * m, e); });
    k.mat(...rim).tube(edge(1.02, 0), r, 7); if (glow) k.mat('neon', '#1fbd88').tube(edge(1.05, .02), r * .3, 4);
  });
}
