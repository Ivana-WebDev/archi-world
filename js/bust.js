// The stranger in the mirror of the cosmic shell: head and shoulders, seen from close by in a dim light, so finer than the people in the worlds.
import * as THREE from 'three';
import { Clay } from './clay.js';

const SKIN = new THREE.Color('#b5866a'), LIP = new THREE.Color('#96584c'), WARM = new THREE.Color('#ad6f55'), SHADE = new THREE.Color('#6f4636'), HAIR = '#1b1411', near = (v, r) => Math.max(0, 1 - Math.abs(v) / r);
function mesh(clay, material, paint) {
  const p = [], n = [], c = [], col = new THREE.Color(); clay.draw({ face: (q, m) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); n.push(...m[i]); if (paint) { paint(col, ...q[i]); c.push(col.r, col.g, col.b); } } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (paint) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const o = new THREE.Mesh(g, material); o.frustumCulled = false; return o;
}
const both = fn => { fn(1); fn(-1); };
const flesh = (c, x, y, z) => { c.copy(SKIN); const front = z > .05 ? 1 : 0; c.lerp(WARM, front * .5 * (near(Math.abs(x) - .042, .026) * near(y - .083, .03) + near(x, .018) * near(y - .083, .02))); c.lerp(SHADE, front * .55 * near(Math.abs(x) - .031, .02) * near(y - .113, .014)); const mouth = z > .08 ? near(x, .026) ** .4 : 0, m = y - .0445 + Math.abs(x) * .06; c.lerp(LIP, mouth * Math.min(1, near(m, .0125) * 2.2) * .8); c.lerp(SHADE, mouth * near(m, .0024)); if (y < 0) c.lerp(SHADE, Math.min(.35, -y * 4)); };

export function bust() {
  const root = new THREE.Group(), head = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56 }), H = new Clay(.0036, .022);
  // skull, jaw and neck
  H.ball(0, .147, -.012, .073, .086, .096); H.ball(0, .152, .03, .056, .046, .052); H.ball(0, .066, .022, .051, .06, .058); H.ball(0, .015, .067, .019, .014, .015); H.tube([[0, .06, -.028], [0, -.02, -.024], [0, -.07, -.027]], .046, 0, .05);
  both(s => { H.tube([[s * .061, .088, -.004], [s * .051, .045, .012], [s * .02, .012, .058]], .014, 0, .012); H.ball(s * .043, .092, .051, .021, .017, .022); H.ball(s * .036, .058, .043, .024, .03, .026);  H.tube([[s * .056, .055, -.02], [s * .034, -.03, .008], [s * .014, -.062, .018]], .01, 0, .01); });
  H.tube([[-.05, .131, .06], [-.022, .1345, .0815], [0, .132, .082], [.022, .1345, .0815], [.05, .131, .06]], .0088); H.ball(0, .048, .06, .028, .025, .025); both(s => H.dent(s * .031, .1175, .094, .0185, .0115, .013, .012));
  // nose, lids, lips and ears
  H.melt = .009; H.tube([[0, .134, .083], [0, .108, .0985], [0, .088, .1095]], .0068, 0, .0088); H.ball(0, .083, .109, .0095, .0085, .0095); both(s => H.ball(s * .0115, .0795, .0985, .0072, .007, .0092)); H.melt = .004;
  both(s => { const x = s * .031; H.tube([[x - .017, .1145, .08], [x - .008, .1198, .0906], [x, .1212, .0938], [x + .008, .1198, .0906], [x + .017, .1145, .08]], .0034); H.tube([[x - .0155, .1125, .081], [x, .1082, .0916], [x + .0155, .1125, .081]], .0026); H.dent(s * .0055, .0745, .1045, .003, .0025, .004, .002); });
  H.melt = .006; H.tube([[-.024, .0445, .0815], [-.008, .049, .0935], [0, .0475, .0945], [.008, .049, .0935], [.024, .0445, .0815]], .0028); H.tube([[-.02, .0415, .083], [0, .0385, .0925], [.02, .0415, .083]], .0039);
  both(s => H.xf(s * .073, .108, -.006, [0, s * .4, s * -.08], () => { H.tube([[0, -.024, .006], [0, -.006, -.008], [0, .018, -.008], [0, .028, .004], [0, .016, .014]], .0055, 0, .0045); H.ball(0, 0, 0, .004, .02, .01); })); head.add(mesh(H, skin, flesh));
  // hair in short locks, and the brows
  const T = new Clay(.0048, .009); T.xf(0, .172, -.024, [-.2, 0, 0], () => T.ball(0, 0, 0, .08, .072, .1)); both(s => T.ball(s * .0665, .13, -.012, .013, .04, .04)); for (let i = 0; i < 26; i++) { const x = (i / 25 - .5) * .118, k = Math.sin(i * 2.7) * .007; T.tube([[x * .95, .213 - x * x * 5, .045], [x + k, .2 - x * x * 7 - Math.abs(k) * .5, .066 - x * x * 4]], .0062, 0, .0022); } T.ball(0, .09, -.075, .055, .05, .034);
  for (let i = 0; i < 90; i++) { const a = i * 2.4, e = 1.5 - i / 90 * 1.15, r = Math.cos(e), x = Math.sin(a) * r, z = Math.cos(a) * r, P = k => [x * .08 * k + Math.sin(i * 1.7) * .006, .172 + Math.sin(e) * .076 * k, -.026 + z * .094 * k]; if (z > .5 && e < .55) continue; const q = P(1), w = P(1.05); T.tube([q, [w[0] + Math.sin(i) * .012, w[1] - .004, w[2] + .014]], .0075, 0, .003); }
  head.add(mesh(T, new THREE.MeshStandardMaterial({ color: HAIR, roughness: .62 }))); const B = new Clay(.0022, .002); both(s => B.tube([[s * .013, .1318, .0912], [s * .03, .1365, .0898], [s * .05, .1306, .0698]], .0034, 0, .0018)); head.add(mesh(B, new THREE.MeshStandardMaterial({ color: '#2a1d17', roughness: .9 })));
  const ball = (x, y, z, r, color, rough, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color, roughness: rough })); m.position.set(x, y, z); m.scale.z = sz; head.add(m); return m; };
  const eyes = [], lids = new THREE.Group(); both(s => { const x = s * .031; ball(x, .1155, .079, .0128, '#bdb2a6', .22); eyes.push(ball(x, .1158, .0905, .0056, '#4a3020', .12, .3), ball(x, .1158, .0921, .0025, '#050404', .08, .3)); const l = ball(x, .1155, .0795, .0133, '#a5775c', .6); head.remove(l); lids.add(l); }); lids.visible = false; head.add(lids);
  // a dark plain jumper
  const J = new Clay(.008, .05); J.ball(0, -.33, -.015, .165, .17, .095); both(s => { J.ball(s * .155, -.19, -.022, .062, .058, .06); J.tube([[s * .045, -.085, -.034], [s * .13, -.145, -.026]], .036, 0, .04); J.tube([[s * .175, -.2, -.02], [s * .205, -.42, -.01]], .05); }); J.ball(0, -.185, -.005, .1, .085, .06); J.melt = .012; J.tube(Array.from({ length: 17 }, (_, i) => [Math.sin(i / 8 * Math.PI) * .064, -.088 - Math.cos(i / 8 * Math.PI) * .016, -.02 + Math.cos(i / 8 * Math.PI) * .058]), .011);
  const cloth = mesh(J, new THREE.MeshStandardMaterial({ color: '#23242b', roughness: .95 })); cloth.position.y = .042; root.add(head, cloth); root.userData = { head, lids, eyes, sight: .116 }; return root;
}
