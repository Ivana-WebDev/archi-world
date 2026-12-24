// The people of each world: strollers who find their own way around, sitters, and small groups talking.
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { patch } from './light.js';

// Vertex colour carries tags instead of colour: r = body part, g = below the joint, b = which garment.
const tag = (k, part, low, col) => { k.c = new THREE.Color(); k.c.r = part / 8; k.c.g = low; k.c.b = col / 8; };
// robe: height of the hem above the ground, or 0 for trousers. hat: brim, top, turban, cap, or none.
// A skirt (garment 7) carries its depth below the waist in g, so that it can swing with the stride and fold at the knee.
function body(robe, hat) {
  const skirt = robe > 0;
  const k = new Kit(); k.mat('m'); const sq = (z, fn) => { const m = k.m; k.m = m.clone().multiply(new THREE.Matrix4().makeScale(1, 1, z)); fn(); k.m = m; };
  tag(k, 0, 0, 2); k.ball(0, .9, 0, .16, .12, .105, 10, 6);
  for (const s of [1, -1]) {
    const L = s > 0 ? 1 : 2, x = s * .09; tag(k, L, 0, skirt ? 0 : 2); k.tube([[x, .95, 0], [x, .72, .01], [x, .48, 0]], .088, 7, .062); tag(k, L, 1, skirt ? 0 : 2); k.tube([[x, .52, 0], [x, .3, -.012], [x, .07, 0]], .062, 7, skirt ? .04 : .056); tag(k, L, 1, 4); k.ball(x, .045, .05, .048, .045, .125, 7, 4);
    const A = s > 0 ? 3 : 4; tag(k, A, 0, 1); k.ball(s * .185, 1.41, 0, .065, .07, .07, 7, 5); k.tube([[s * .195, 1.42, 0], [s * .22, 1.28, 0], [s * .235, 1.14, 0]], .054, 6, .045); tag(k, A, 1, 1); k.tube([[s * .235, 1.16, 0], [s * .235, 1.02, .01], [s * .23, .9, .015]], .045, 6, .034); tag(k, A, 1, 0); k.ball(s * .23, .85, .02, .032, .055, .04, 6, 4);
  }
  if (skirt) { tag(k, 0, 0, 7); const y0 = .86, C = k.zones.main.m.c, from = C.length; sq(.8, () => k.lathe([[.2 + .11 * robe / .46 + (robe < .2 ? .06 : 0), robe], ...(robe < .4 ? [[.28, .48]] : []), [.27, .66], [.2, y0], [.15, 1.02]], 14)); const P = k.zones.main.m.p; for (let i = from; i < C.length; i += 3) C[i + 1] = Math.min(1, Math.max(0, (y0 + .04 - P[i + 1]) / .9)); }
  tag(k, 0, 0, 1); sq(.64, () => k.lathe(skirt ? [[.15, .98], [.145, 1.08], [.175, 1.28], [.165, 1.42], [.08, 1.49]] : [[.172, .9], [.165, 1.05], [.19, 1.3], [.18, 1.42], [.08, 1.5]], 12));
  tag(k, 0, 0, 0); k.tube([[0, 1.45, 0], [0, 1.57, .012]], .05, 7); tag(k, 5, 0, 0); k.ball(0, 1.635, .015, .082, .115, .1, 10, 8); k.ball(0, 1.625, .115, .014, .022, .016, 5, 4); for (const s of [-1, 1]) k.ball(s * .083, 1.63, .01, .012, .025, .018, 5, 4);
  tag(k, 5, 0, 3); k.ball(0, 1.675, -.012, .092, .1, .108, 10, 7); if (skirt) k.ball(0, 1.57, -.07, .085, .16, .05, 8, 6);
  tag(k, 6, 0, 5); k.ball(0, 1.24, -.19, .14, .19, .09, 8, 6); tag(k, 7, 0, 6); if (hat === 'turban') k.ball(0, 1.73, 0, .13, .085, .135, 10, 6); else if (hat === 'cap') k.ball(0, 1.71, 0, .1, .07, .11, 10, 6); else { k.prism(12, .19, .18, 1.695, 1.71); k.prism(12, .105, .1, 1.71, hat === 'top' ? 1.93 : 1.81); }
  const b = k.zones.main.m, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('aTag', new THREE.Float32BufferAttribute(b.c, 3)); return g;
}
const HEAD = skirt => `attribute vec3 aTag; attribute vec4 iA; attribute vec3 iTop,iBot,iSkin,iHair; varying vec3 vCol;
  void rx(inout vec3 p,float py,float pz,float a){ float c=cos(a),s=sin(a),y=p.y-py,z=p.z-pz; p.y=py+y*c+z*s; p.z=pz+z*c-y*s; }
  void rz(inout vec3 p,float px,float py,float a){ float c=cos(a),s=sin(a),x=p.x-px,y=p.y-py; p.x=px+x*c-y*s; p.y=py+x*s+y*c; }
  vec3 pose(vec3 p,float o){ float part=floor(aTag.r*8.+.5),low=aTag.g,s=sin(iA.x),c=cos(iA.x),m=iA.z,w=iA.y; bool sit=m>1.5&&m<2.5; const float K=${skirt ? '.56' : '1.'};
    if(part==0.&&floor(aTag.b*8.+.5)==7.){ if(sit){ if(low>.42) rx(p,.5*o,0.,-1.5); if(low>.02) rx(p,.93*o,0.,1.5); } else if(o>.5) { p.z*=1.+low*abs(s)*w*1.1; p.y+=low*abs(s)*w*.03; } }
    if(part==1.||part==2.){ float g=part==1.?1.:-1.; if(low>.5) rx(p,.5*o,0.,sit?-1.5:-max(0.,g*c)*.95*K*w-.04); rx(p,.93*o,0.,sit?1.5:g*s*.5*K*w); }
    if(part==3.||part==4.){ float g=part==3.?1.:-1.; if(low>.5) rx(p,1.15*o,0.,sit?1.3:(m>2.5?1.9:.22+.25*w)); if(m>.5&&m<1.5) rz(p,g*.19*o,1.42*o,g*(2.05+.12*s)); else rx(p,1.42*o,0.,sit?.45:(m>2.5?.75:-g*s*.42*w)); }
    float bag=mod(iA.w,2.),hat=floor(iA.w/2.); if(o>.5){ if(part==6.&&bag<.5) p=vec3(0.,1.2,0.); if(part==7.&&hat<.5) p=vec3(0.,1.6,0.);
      if(part==5.||part==7.) { rx(p,1.52,0.,m>2.5?.0:sin(iA.x*.13+iA.w)*.06); } p.y+=abs(c)*.03*w-.015*w; if(m>.5&&m<1.5) p.y+=max(0.,sin(iA.x*2.))*.07; if(sit) p.y-=.45; }
    return p; }`;
const VERT = `transformed=pose(position,1.); { float q=floor(aTag.b*8.+.5); vCol=q<.5?iSkin:q<1.5?iTop:q<2.5?iBot:q<3.5?iHair:q<4.5?vec3(.05,.045,.04):q<5.5?vec3(.16,.1,.07):q<6.5?iTop*.6:iBot; }`;

const SKINS = ['#e8b996', '#d49a72', '#b97a52', '#8a5636', '#f0c8a8', '#6b4128'], HAIR = ['#1d1613', '#3b2618', '#6b4526', '#a88552', '#9a9690', '#2a1c14'];
// Finds open spots and the clear straight lines between them, so walkers need no hand-drawn routes.
export function network(ctl, spots, R, reach = 34) {
  const P = []; for (const [x, z, r = 14, n = 6, y = 0] of spots) for (let i = 0, t = 0; i < n && t < 60; t++) { const a = R() * 6.283, q = Math.sqrt(R()) * r, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; const g = ctl.ground(X, Z, y + 2.5); if (ctl.wet(X, Z, g, -.3) || g < y - .6 || Math.hypot(X, Z) > ctl.R || ctl.over(X, Z, .8).some(s => s.y1 > g + .3 && s.y0 < g + 1.9) || P.some(p => Math.hypot(p[0] - X, p[1] - Z) < 4 && Math.abs(p[2] - g) < 2)) continue; P.push([X, Z, g]); i++; }
  const adj = P.map(() => []); const clear = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .8); let y = a[2]; for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, g = ctl.ground(x, z, y + .5); if (Math.abs(g - y) > .5 || ctl.wet(x, z, g, -.3)) return false; y = g; if (ctl.over(x, z, .55).some(s => s.y1 > y + .3 && s.y0 < y + 1.9)) return false; } return Math.abs(b[2] - y) < .5; };
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < reach && adj[i].length < 6 && adj[j].length < 6 && clear(P[i], P[j])) { adj[i].push(j); adj[j].push(i); }
  return { P, adj };
}
export class Crowd {
  // spots: [x, z, radius, how many, height of the street]. look: { robe, robes (share of people), hat, hats (share), tops, bots, hair }
  constructor(scene, ctl, spots, seats, count, look = {}, seed = 5, hosts = []) { // hosts: the people you can talk to, who need free space around them
    const R = this.R = rng(seed), net = this.net = network(ctl, spots, R), nodes = net.adj.map((a, i) => a.length ? i : -1).filter(i => i >= 0), pick = a => a[R() * a.length | 0]; this.scene = scene; this.ctl = ctl; this.list = [];
    const { robe = .46, robes = .4, hat = 'brim', hats = .15, bags = .15, tops = ['#e9e4d8', '#2f4a66', '#a63d33', '#d9b14a', '#5b7a68'], bots = ['#2c3a4e', '#4a4238', '#8c7d62'], hair = HAIR, robeTops = tops, robeBots = bots, match = 0 } = look;
    if (nodes.length) for (let i = 0; i < count; i++) { const n = pick(nodes); this.list.push({ kind: 'walk', from: n, to: pick(net.adj[n]), u: R(), v: .95 + R() * .45, ph: R() * 6, w: 1 }); }
    for (const s of seats.map(s => [R(), s]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(count * .5)).map(e => e[1])) this.list.push({ kind: 'sit', x: s[0], y: s[1], z: s[2], a: s[3], ph: R() * 6 });
    for (let g = 0; g < count / 7 && nodes.length; g++) { const c = net.P[pick(nodes)]; if (hosts.some(h => Math.hypot(h.x - c[0], h.z - c[1]) < 6)) continue; const n = 2 + (R() * 2 | 0), b = R() * 6; for (let i = 0; i < n; i++) { const t = b + i / n * 6.283, x = c[0] + Math.sin(t) * .75, z = c[1] + Math.cos(t) * .75; if (!ctl.over(x, z, .4).length) this.list.push({ kind: 'stand', x, z, a: t + Math.PI, y: ctl.ground(x, z, c[2] + .5), ph: R() * 6 }); } }
    this.mesh = [0, robe].map((rb, q) => {
      const L = this.list.filter(p => (p.rb ??= R() < robes ? 1 : 0) === q), n = L.length, g = body(rb, hat), at = (nm, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * s), s); g.setAttribute(nm, a); return a; }, A = at('iA', 4), cols = ['iTop', 'iBot', 'iSkin', 'iHair'].map(c => at(c, 3)), c = new THREE.Color();
      L.forEach((p, i) => { p.m = q; p.i2 = i; p.h = .94 + R() * .13 - (q ? .04 : 0); p.flags = (R() < bags && p.kind === 'walk' ? 1 : 0) + (R() < hats ? 2 : 0); const top = pick(q ? robeTops : tops), bot = q && R() < match ? top : pick(q ? robeBots : bots); [top, bot, pick(SKINS), pick(hair)].forEach((v, j) => { c.set(v); cols[j].setXYZ(i, c.r, c.g, c.b); }); });
      const o = { vertexHead: HEAD(q), vertex: VERT, color: 'diffuseColor.rgb=vCol;', key: 'crowd' + q }, mat = patch(new THREE.MeshStandardMaterial({ roughness: .85 }), o), bc = mat.onBeforeCompile; mat.onBeforeCompile = s => { bc(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;'); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=pose(normal,0.);'); };
      const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.count = n; d.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD(q)).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT); }; m.customDepthMaterial = d; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return { m, A };
    });
    this.o = new THREE.Object3D();
  }
  update(dt, t, cam) {
    const { P, adj } = this.net, o = this.o;
    for (const p of this.list) {
      let amp = 0, mode = 0;
      if (p.kind === 'walk') {
        const A = P[p.from], B = P[p.to], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), tx = A[0] + dx * p.u, tz = A[1] + dz * p.u; if (p.x === undefined) { p.x = tx; p.z = tz; p.a = Math.atan2(dx, dz); p.y = this.ctl.ground(tx, tz, A[2] + 1.2); }
        const near = Math.hypot(p.x - cam.x, p.z - cam.z) < 1.1 && Math.abs(p.y - cam.y + 1.7) < 1, sp = near ? 0 : p.v; p.u += sp * dt / L; p.x += (tx - p.x) * Math.min(1, dt * 4); p.z += (tz - p.z) * Math.min(1, dt * 4); const da = ((Math.atan2(dx, dz) - p.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.a += da * Math.min(1, dt * 4);
        if (p.u >= 1) { const opt = adj[p.to].filter(n => n !== p.from), n = opt.length ? opt[this.R() * opt.length | 0] : p.from; p.from = p.to; p.to = n; p.u = 0; } p.w += ((near ? 0 : 1) - p.w) * Math.min(1, dt * 6); p.ph += sp * dt * 4.3; amp = p.w; p.y += (this.ctl.ground(p.x, p.z, p.y + .7) - p.y) * Math.min(1, dt * 9);
      } else if (p.kind === 'sit') { mode = 2; p.ph += dt * .5; } else p.ph += dt * .6;
      o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a, 0); o.scale.setScalar(Math.hypot(p.x - cam.x, p.z - cam.z) < .8 && Math.abs(p.y + 1.2 - cam.y) < 1.4 ? 0 : p.h); o.updateMatrix(); const M = this.mesh[p.m]; M.m.setMatrixAt(p.i2, o.matrix); M.A.setXYZW(p.i2, p.ph % 628.3185, amp, mode, p.flags);
    }
    for (const M of this.mesh) { M.m.instanceMatrix.needsUpdate = true; M.A.needsUpdate = true; }
  }
  dispose() { for (const { m } of this.mesh) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial.dispose(); m.dispose(); } }
}
