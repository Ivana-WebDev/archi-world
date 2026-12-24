// Light: the sun's path, the sky dome, and a coarse 3D map of how much sky and lamplight reaches each spot.
import * as THREE from 'three';
import { tex } from './textures.js';

export const ROOMS = 12;
const  v4 = () => Array.from({ length: ROOMS }, () => new THREE.Vector4());
export const U = { // shared by every material
  uVis: { value: null }, uVisMin: { value: new THREE.Vector3(-240, 0, -240) }, uVisSize: { value: new THREE.Vector3(480, 64, 480) }, uNoise: { value: null }, uBounce: { value: new THREE.Color() }, uDay: { value: 1 }, uLamp: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uGlass: { value: 1 },
  uRa: { value: v4() }, uRb: { value: v4() }, uRc: { value: v4() }, uRn: { value: 0 } };
export function setRooms(rooms) {
  if (rooms.length > ROOMS) throw new Error('too many rooms: ' + rooms.length); U.uRn.value = rooms.length; const c = new THREE.Color();
  rooms.forEach((r, i) => { U.uRa.value[i].set(r.x, r.y, r.z, r.t); U.uRb.value[i].set(r.hx, r.h, r.hz, r.spring); c.set(r.color); const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l, l, l), .5); U.uRc.value[i].set(c.r, c.g, c.b, r.k); });
}
export const inRoom = (rooms, p) => rooms.some(r => { const y = p.y - r.y, x = (p.x - r.x) / r.hx, z = (p.z - r.z) / r.hz; if (y < -.5) return false; if (r.t === 0) return Math.abs(x) < 1 && Math.abs(z) < 1 && y < r.h; const e = Math.max(0, (y - r.spring) / r.h); return x * x + z * z + e * e < 1; });

// ---------- sky ----------
// Sun height in degrees, then: zenith, horizon, sunlight, sun strength, ambient strength, exposure
const KEYS = [
  [-16, '#060a1c', '#141a33', '#8fa6e0', .10, .42, 1.35], [-7, '#111c44', '#4b456c', '#8fa6e0', .05, .5, 1.25], [-1.5, '#2c4079', '#cf9384', '#ff9a63', .0, .62, 1.1], [3, '#3a5c9c', '#f5b071', '#ffb27a', 2.2, .72, .98],
  [10, '#3f70b8', '#f3cf9f', '#ffca94', 4.0, .8, .9], [24, '#2f6cc0', '#cfdde6', '#ffe0b8', 4.6, .9, .82], [60, '#235fb8', '#bcd6ea', '#fff3df', 4.8, 1, .78]].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], k[5], k[6]]);
// face is the compass direction (degrees) that the main front of the world looks toward.
export function sunAt(hour, { lat = 41, face = 200, dec = 18 } = {}) {
  const f = face * Math.PI / 180, p = lat * Math.PI / 180, d = dec * Math.PI / 180, H = (hour - 12.8) * 15 * Math.PI / 180, alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
  const az = Math.PI + Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(d) * Math.cos(p));
  return { alt: alt * 180 / Math.PI, dir: new THREE.Vector3(Math.cos(alt) * Math.cos(az - f + Math.PI / 2), Math.sin(alt), Math.cos(alt) * Math.cos(az - f)) };
}
export class Sky {
  constructor(renderer, scene) {
    this.pm = new THREE.PMREMGenerator(renderer); this.scene = scene; this.envScene = new THREE.Scene();
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, night: { value: 0 }, t: { value: 0 }, noise: U.uNoise, env: { value: 0 }, cloud: { value: .5 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sunC,sun; uniform float night,t,env,cloud; uniform sampler2D noise;
        float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(smoothstep(-.02,.75,y),.55));
          float s=max(dot(v,sun),0.); c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.3)*(1.-night); c+=sunC*smoothstep(.99955,.9998,s)*18.*(1.-env)*step(0.,v.y)*(1.-smoothstep(.6,.95,cloud));
          vec2 q=v.xz/(y+.16); vec4 a=texture2D(noise,q*.045+t*.0006),b=texture2D(noise,q*.13+vec2(t*.001,.3)); float k=smoothstep(.86-cloud*.72,1.14-cloud*.66,a.r*.72+b.g*.36)*smoothstep(.02,.22,y);
          vec3 lit=mix(hor*1.05+sunC*.16,vec3(1.),.25*(1.-night))+sunC*pow(s,8.)*.5; c=mix(c,lit*mix(1.,.16,night)*mix(1.,.82,smoothstep(.6,1.,cloud)),k*mix(.62,.9,smoothstep(.6,1.,cloud)));
          vec3 gp=v*150.,g=floor(gp); float st=h(g); c+=step(.986,st)*smoothstep(.32,.05,length(fract(gp)-.5))*night*smoothstep(.05,.4,y)*(1.-k)*(.3+2.*h(g+7.));
          float m=dot(v,normalize(vec3(-.45,.5,.5))); c+=vec3(.95,.93,.85)*smoothstep(.99965,.99975,m)*night*2.*(1.-env)+vec3(.3,.35,.5)*pow(max(m,0.),220.)*night*.5;
          if(v.y<0.) c=mix(hor,mix(vec3(.42,.36,.29)*(hor*.5+sunC*.16),hor,.25),smoothstep(0.,-.12,v.y));
          gl_FragColor=vec4(c,1.); ${'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>'} }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); this.dome.scale.setScalar(1500); this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    this.envDome = new THREE.Mesh(this.dome.geometry, mat); this.envDome.scale.setScalar(50); this.envScene.add(this.envDome);
    this.sun = new THREE.DirectionalLight('#fff', 4); this.sun.castShadow = true; scene.add(this.sun, this.sun.target); scene.fog = new THREE.FogExp2('#fff', .0021); this.last = -99; this.mood = {}; this.wz = new THREE.Color(); this.wh = new THREE.Color();
  }
  // mood: { cloud, fog, zenith, horizon, tint (strength of those two), lat, face, dec }
  setMood(m) { this.mood = m; this.u.cloud.value = m.cloud ?? .5; this.wz.set(m.zenith ?? '#ffffff'); this.wh.set(m.horizon ?? '#ffffff'); this.last = -99; }
  set(hour, renderer) {
    const M = this.mood, s = sunAt(hour, M), e = s.alt; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.clamp((e - a[0]) / (b[0] - a[0]), 0, 1), L = (p, q) => p + (q - p) * t, C = (n, o) => o.copy(a[n]).lerp(b[n], t);
    const night = THREE.MathUtils.smoothstep(-e, -1, 9); this.night = night; this.alt = e;
    C(1, this.u.zen.value); C(2, this.u.hor.value); C(3, this.u.sunC.value); const lum = night => (1 - night) * (M.tint ?? 0) * Math.min(1, Math.max(0, (e + 4) / 12)); this.u.zen.value.lerp(this.wz, lum(night)); this.u.hor.value.lerp(this.wh, lum(night)); this.u.sun.value.copy(s.dir); this.u.night.value = night;
    this.dir = e > -2 ? s.dir.clone() : new THREE.Vector3(-.45, .5, .5).normalize(); if (e > -2) this.dir.y = Math.max(this.dir.y, .035); this.dir.normalize();
    C(3, this.sun.color); this.sun.intensity = L(a[4], b[4]) * (1 - .8 * THREE.MathUtils.smoothstep(M.cloud ?? .5, .6, 1)); this.exposure = L(a[6], b[6]); this.scene.environmentIntensity = L(a[5], b[5]) * (1.3 + night * 1.6) * (1 + .5 * THREE.MathUtils.smoothstep(M.cloud ?? .5, .6, 1));
    this.scene.fog.color.copy(this.u.hor.value).lerp(this.u.zen.value, .03); this.scene.fog.density = .0015 * (M.fog ?? 1) + night * .0006;
    U.uBounce.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * .2).multiply(this.wb ??= new THREE.Color('#e8d2b0')); const day = 1 - night;
    U.uDay.value = .3 + .7 * day * Math.min(1, Math.max(0, (e + 4) / 14)); U.uLamp.value = THREE.MathUtils.smoothstep(-e, -5, 2); U.uLit.value = .02 + .42 * THREE.MathUtils.smoothstep(-e, -8, 4); U.uGlass.value = .08 + 1.5 * day * Math.min(1, Math.max(0, (e + 4) / 16));
    if (Math.abs(hour - this.last) > .12) { this.last = hour; this.u.env.value = 1; const old = this.rt; this.rt = this.pm.fromScene(this.envScene, 0, .1, 100); this.u.env.value = 0; this.scene.environment = this.rt.texture; old?.dispose(); }
  }
}

// ---------- the light map ----------
// Solids become a height field; for each 4 m cell we find the horizon in 12 directions and add up nearby lamps.
const polyHas = (p, x, z) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = (p[i][0] - p[j][0]) * (z - p[j][1]) - (p[i][1] - p[j][1]) * (x - p[j][0]); if (c > 0) s |= 1; else if (c < 0) s |= 2; } return s !== 3; };
export function heightField(solids, mn, sz, r, pick = s => s.light) {
  const W = Math.ceil(sz.x / r), D = Math.ceil(sz.z / r), H = new Float32Array(W * D);
  for (const s of solids) { if (!pick(s)) continue; const z0 = Math.max(0, Math.round((s.z0 - mn.z) / r)), z1 = Math.min(D, Math.round((s.z1 - mn.z) / r)), x0 = Math.max(0, Math.round((s.x0 - mn.x) / r)), x1 = Math.min(W, Math.round((s.x1 - mn.x) / r));
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const X = mn.x + (x + .5) * r, Z = mn.z + (z + .5) * r; if (H[z * W + x] < s.y1 && (s.round ? Math.hypot(X - s.x, Z - s.z) < s.r : !s.poly || polyHas(s.poly, X, Z))) H[z * W + x] = s.y1; } }
  return (x, z) => { const i = Math.floor((x - mn.x) / r), k = Math.floor((z - mn.z) / r); return i < 0 || k < 0 || i >= W || k >= D ? 0 : H[k * W + i]; };
}
export function bakeLight(solids, lamps) { U.uVis.value?.dispose(); U.uVis.value = bake(heightField(solids, U.uVisMin.value, U.uVisSize.value, 1), lamps, U.uVisMin.value, U.uVisSize.value, 4); }
function bake(hAt, lamps, mn, sz, c) {
  const nx = sz.x / c, ny = sz.y / c, nz = sz.z / c;
  const dirs = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6 + .2), Math.sin(i * Math.PI / 6 + .2)]), steps = [2, 4, 7, 11, 17, 26, 40], F = new Float32Array(nx * ny * nz * 4), ok = new Uint8Array(nx * ny * nz), hs = new Float32Array(84);
  for (let k = 0; k < nz; k++) for (let q = 0; q < nx; q++) {
    const x = mn.x + (q + .5) * c, z = mn.z + (k + .5) * c, h0 = hAt(x, z); let n = 0, top = 0; for (const [a, b] of dirs) for (const d of steps) top = Math.max(top, hs[n++] = hAt(x + a * d, z + b * d));
    for (let j = 0; j < ny; j++) { const y = mn.y + (j + .5) * c, i = (k * ny + j) * nx + q; if (h0 > y + 1) continue; ok[i] = 1; if (y >= top) { F[i * 4] = 1; continue; } let v = 0; n = 0; for (let e = 0; e < 12; e++) { let m = 0; for (const d of steps) m = Math.max(m, (hs[n++] - y) / d); v += 1 - m / Math.sqrt(1 + m * m); } F[i * 4] = v / 12; }
  }
  for (const [lx, ly, lz, p] of lamps) { const r = 16; if (lx < mn.x - r || lz < mn.z - r || lx > mn.x + sz.x + r || lz > mn.z + sz.z + r) continue; // direction-weighted light, stopped by walls
    for (let k = Math.max(0, (lz - r - mn.z) / c | 0); k < Math.min(nz, (lz + r - mn.z) / c); k++) for (let j = 0; j < Math.min(ny, (ly + r) / c); j++) for (let q = Math.max(0, (lx - r - mn.x) / c | 0); q < Math.min(nx, (lx + r - mn.x) / c); q++) {
      const x = mn.x + (q + .5) * c - lx, y = mn.y + (j + .5) * c - ly, z = mn.z + (k + .5) * c - lz, d2 = x * x + y * y + z * z, i = (k * ny + j) * nx + q; if (d2 > r * r) continue; let block = false;
      if (ok[i]) for (let t = .25; t < 1; t += .25) if (hAt(lx + x * t, lz + z * t) > ly + y * t + 1) block = true; if (block) continue;
      const w = 5.5 * p * (1 - Math.sqrt(d2) / r) / (d2 + 3) / Math.sqrt(d2 + .5); F[i * 4 + 1] -= x * w; F[i * 4 + 2] -= y * w; F[i * 4 + 3] -= z * w; } }
  const G = F.slice(); // spread open-air values one cell into the walls so surfaces don't pick up darkness from inside them
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++, i++) if (!ok[i] && !F[i * 4 + 1] && !F[i * 4 + 2]) { let n = 0, s0 = 0, s1 = 0, s2 = 0, s3 = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const X = q + a, Y = j + b, Z = k + e; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const o = (Z * ny + Y) * nx + X; if (ok[o]) { n++; s0 += F[o * 4]; s1 += F[o * 4 + 1]; s2 += F[o * 4 + 2]; s3 += F[o * 4 + 3]; } } if (n) { G[i * 4] = s0 / n; G[i * 4 + 1] = s1 / n; G[i * 4 + 2] = s2 / n; G[i * 4 + 3] = s3 / n; } }
  const half = new Uint16Array(G.length); for (let i = 0; i < G.length; i++) half[i] = THREE.DataUtils.toHalfFloat(G[i]);
  const t = new THREE.Data3DTexture(half, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- materials ----------
const HEAD = `varying vec3 vW; varying vec3 vWN; uniform highp sampler3D uVis; uniform sampler2D uNoise; uniform vec3 uVisMin,uVisSize,uBounce; uniform float uLamp,uDay,uLit,uTime,uGlass; uniform vec4 uRa[${ROOMS}],uRb[${ROOMS}],uRc[${ROOMS}]; uniform int uRn;
  vec4 roomAt(vec3 p){ for(int i=0;i<${ROOMS};i++){ if(i>=uRn) break; vec3 q=p-uRa[i].xyz; float y=q.y; q.xz/=uRb[i].xz; if(y<-.4) continue; if(uRa[i].w<.5){ if(abs(q.x)<1.&&abs(q.z)<1.&&y<uRb[i].y) return uRc[i]; } else { float e=max(0.,(y-uRb[i].w)/uRb[i].y); if(dot(q.xz,q.xz)+e*e<1.) return uRc[i]; } } return vec4(0.); }`;
export function patch(m, { weather = 0, vertex = '', vertexHead = '', color = '', emissive = '', rough = '', key = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform float uTime;\n' + vertexHead).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 w4=vec4(transformed,1.); vec3 n3=objectNormal;\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4; n3=mat3(instanceMatrix)*n3;\n#endif\nvW=(modelMatrix*w4).xyz; vWN=normalize(mat3(modelMatrix)*n3); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <color_fragment>', (color || '#include <color_fragment>') + (weather ? `\n{ vec2 q=abs(vWN.y)>.7?vW.xz:vec2(vW.x+vW.z,vW.y); float a=texture2D(uNoise,q*.021).r,b=texture2D(uNoise,vec2(q.x*.21,q.y*.012)).g,e=texture2D(uNoise,q*.11).g;
        float g=mix(1.,.62+.76*a,${weather.toFixed(2)}); if(abs(vWN.y)<.7) g*=1.-${(weather * .55).toFixed(2)}*smoothstep(.5,.78,b); diffuseColor.rgb*=g; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.9,.92),${weather.toFixed(2)}*smoothstep(.45,.7,e)); }` : '') + `\n{ float Y=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(Y),diffuseColor.rgb,${weather ? '.8' : '.9'}); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 N=normalize(vWN)*(gl_FrontFacing?1.:-1.); vec3 p=vW+N*1.8; vec3 cc=(p-uVisMin)/uVisSize; vec2 ce=min(cc.xz,1.-cc.xz)*uVisSize.xz; float core=smoothstep(0.,12.,min(ce.x,ce.y)); vec4 L=texture(uVis,clamp(cc,.001,.999)); vec4 rm=roomAt(vW+N*.3); float nv=rm.w>0.?1.:0.;
          float vis=mix(.9,L.r,core); vis=mix(vis,1.,smoothstep(52.,62.,vW.y))*(1.-nv); vis=max(vis,.24*(1.-nv));
          reflectedLight.indirectDiffuse*=vis; reflectedLight.indirectSpecular*=max(vis*vis,nv*.12); ${/leaf|frond/.test(key) ? 'reflectedLight.indirectSpecular*=.12; reflectedLight.directSpecular*=.25;' : ''}
          vec3 alb=diffuseColor.rgb*RECIPROCAL_PI*3.; reflectedLight.indirectDiffuse+=alb*uBounce*4.*vis*(1.-vis)*(.75-.25*N.y);
          reflectedLight.indirectDiffuse+=alb*rm.rgb*rm.w*uDay*(.62+.2*N.y+.14*N.x+.1*N.z)*nv;
          vec3 lv=L.gba*core; float lm=length(lv); reflectedLight.indirectDiffuse+=alb*vec3(1.,.62,.3)*(max(dot(N,lv),0.)*1.1+lm*.22)*mix(uLamp,max(uLamp,.35),nv)*3.4; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive);
  };
  m.customProgramCacheKey = () => [key, weather, vertex.length, vertexHead.length, color.length, emissive.length, rough.length].join(); return m;
}
const std = (o, p) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, ...o }), p);
const surf = (name, o = {}, p = {}) => () => { const { map, normalMap } = tex(name); const { bump, ...q } = o, m = std({ map, ...(normalMap ? { normalMap } : {}), ...q }, p); if (normalMap && bump) m.normalScale.setScalar(bump); return m; };
const two = { side: THREE.DoubleSide }, sway = (k, a, b) => `vec3 sw=(instanceMatrix*vec4(position,1.)).xyz; transformed+=vec3(sin(uTime*1.1+sw.x*.6+sw.y*.4),0.,cos(uTime*.9+sw.z*.7))*${k}*smoothstep(${a},${b},position.y);`.replace(/^/, '\n#ifdef USE_INSTANCING\n') + '\n#endif\n';
const leafy = n => () => { const { map } = tex(n); return std({ map, alphaTest: .4, alphaToCoverage: true, roughness: .7 }, { vertex: sway('.05', '2.', '8.'), emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uBounce*.35*(roomAt(vW).w>0.?0.:1.);', key: 'leaf' }); };
const lit = 'totalEmissiveRadiance+=lit*mix(vec3(1.,.55,.2),vec3(1.,.74,.42),vColor.g)*.8*smoothstep(.03,.2,uLit);';
// A glass wall with its own grid of panes: u and v count panes, and each pane may be lit at night.
const curtain = (tone, frame, rough = .08) => () => std({ color: tone, roughness: rough, metalness: .35, envMapIntensity: 1.5 }, { key: 'curtain' + tone, color: `vec2 cq=vMapUv; vec2 ci=floor(cq),cf=abs(fract(cq)-.5); float r1=fract(sin(dot(ci,vec2(12.9898,78.233)))*43758.5453); vec2 fw=fwidth(cq); float mul=max(smoothstep(.46-fw.x,.46+fw.x,cf.x),smoothstep(.45-fw.y,.45+fw.y,cf.y)); mul*=1.-smoothstep(.25,.7,max(fw.x,fw.y))*.75; diffuseColor.rgb*=vColor.rgb*(.82+.3*r1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${frame}),mul);`, rough: 'roughnessFactor=mix(roughnessFactor,.6,mul);', emissive: 'float lit=step(r1,uLit)*(1.-mul); totalEmissiveRadiance+=lit*mix(vec3(1.,.62,.3),vec3(1.,.86,.62),fract(r1*37.))*.62*smoothstep(.03,.2,uLit);' });
// The towers of Planetarism: pearly glass, thin mullions, a pale line at each floor, and evening light in many soft strengths.
const pearl = () => std({ color: '#b4ced6', roughness: .1, metalness: .3, envMapIntensity: 1.4 }, { key: 'pearl', color: `vec2 cq=vMapUv; vec2 ci=floor(cq),cf=fract(cq),cc=abs(cf-.5); float r1=fract(sin(dot(ci,vec2(12.9898,78.233)))*43758.5453); vec2 fw=fwidth(cq); float far=smoothstep(.25,.8,max(fw.x,fw.y)); float mul=max(smoothstep(.475-fw.x,.475+fw.x,cc.x)*.7,smoothstep(.44-fw.y,.44+fw.y,cc.y)); mul=mix(mul,.2,far); diffuseColor.rgb*=vColor.rgb*(.9+.16*r1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.8,.78)*vColor.rgb,mul);`, rough: 'roughnessFactor=mix(roughnessFactor,.6,mul);', emissive: 'float r3=fract(r1*37.), lit=mix(step(r1,uLit*1.1),uLit*.8,far)*(1.-mul); vec3 hue=r3<.6?vec3(1.,.72,.42):r3<.85?vec3(1.,.6,.5):vec3(.6,.82,.95); totalEmissiveRadiance+=lit*mix(hue,vec3(1.,.74,.5),far)*mix(.05,.42,mix(r3*r3,.3,far))*mix(.7+.5*cf.y,1.,far)*smoothstep(.03,.2,uLit);' });
const uvOnly = f => () => { const m = f(); m.map = tex('curtain').map.clone(); m.map.repeat.set(1, 1); m.map.needsUpdate = true; return m; };
// Screens: each one shows the advertisements of its row in turn. Vertex colour carries tags: r = when it changes, g = whether it changes.
const advert = name => () => std({ map: tex(name).map, roughness: .3 }, { key: name, color: 'float at=uTime/9.+vColor.r*4., af=fract(at); vec2 au=vMapUv; if(vColor.g>.5) au.x=fract(au.x+floor(at)*.25); diffuseColor.rgb=texture2D(map,au).rgb*(vColor.g>.5?.25+.75*smoothstep(0.,.05,af)*smoothstep(1.,.96,af):1.);', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(1.15-.35*uLamp); diffuseColor.rgb*=.12;' });
// A wall of small identical windows. u and v count dwellings; vertex colour is the wall.
const cells = () => std({ roughness: .9 }, { key: 'cells', weather: .35, color: `vec2 cq=vMapUv; vec2 ci=floor(cq),cf=fract(cq); float r1=fract(sin(dot(ci,vec2(12.9898,78.233)))*43758.5453), r2=fract(r1*57.31); vec2 fw=fwidth(cq)+1e-4; float fr=smoothstep(.25,.8,max(fw.x,fw.y)); vec2 lo=smoothstep(vec2(.2,.34)-fw,vec2(.2,.34)+fw,cf),hi=1.-smoothstep(vec2(.8,.82)-fw,vec2(.8,.82)+fw,cf); float win=lo.x*lo.y*hi.x*hi.y; float slab=smoothstep(.05+fw.y,.05-fw.y,cf.y); float ac=step(.45,r2)*smoothstep(.5-fw.x,.5+fw.x,cf.x)*(1.-smoothstep(.76-fw.x,.76+fw.x,cf.x))*smoothstep(.1-fw.y,.1+fw.y,cf.y)*(1.-smoothstep(.28-fw.y,.28+fw.y,cf.y));
    vec3 wall=vColor.rgb*(1.-.16*slab)*mix(1.,.86,ac); vec3 pane=mix(vec3(.13,.135,.135),vec3(.42,.41,.385),step(.62,r1)*step(.5,cf.y+r2*.4)); win=mix(win,.29,fr); diffuseColor.rgb*=mix(wall,pane,win);`, emissive: 'float lit=step(r1,uLit*1.05)*win, bl=mix(1.,.45,step(.5+r2*.3,cf.y)*step(.3,fract(r1*91.7)))*mix(.75+.35*cf.y,1.,fr); totalEmissiveRadiance+=lit*bl*mix(vec3(.62,.8,.95),vec3(1.,.8,.52),step(.35,r2))*mix(.16,.5,fract(r1*23.1))*smoothstep(.03,.2,uLit);' });
// Smoke: soft at the edge, slowly rolling.
const smoke = () => { const m = std({ transparent: true, depthWrite: false, roughness: 1 }, { key: 'smoke', vertex: 'transformed+=normal*sin(uTime*.35+position.y*.21+position.x*.3)*.9; transformed.x+=sin(uTime*.12+position.y*.05)*position.y*.03;', color: 'float fa=abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb*=vColor.rgb; diffuseColor.a=smoothstep(.05,.95,fa)*.62*(.45+1.1*texture2D(uNoise,vec2(vW.x+vW.z,vW.y-uTime*2.2)*.011).r);' }); return m; };
// Bio-technology. A grown wall with fine veins that shine after dark, the pearl inside a shell, petals, amber resin and a flowering meadow.
const VEINS = 'vec2 vq=vW.xz+vW.y*vec2(.71,.53); float vn=texture2D(uNoise,vq*.017).r-.5, vm=texture2D(uNoise,vq*.034+.4).g-.48, vp=length(vec2(length(dFdx(vq)),length(dFdy(vq)))); vec2 vd=vec2(abs(vn)/max(length(vec2(dFdx(vn),dFdy(vn))),1e-5),abs(vm)/max(length(vec2(dFdx(vm),dFdy(vm))),1e-5))*vp; float vein=max(1.-smoothstep(.012,.055,vd.x),.55*(1.-smoothstep(.005,.03,vd.y)));';
const living = surf('plaster', { bump: .5, roughness: .78 }, { weather: .16, key: 'living', color: `#include <color_fragment>\n${VEINS} diffuseColor.rgb*=1.-.13*vein;`, emissive: 'totalEmissiveRadiance+=vec3(.08,.85,.5)*vein*uLamp*.8;' });
const nacre = () => std({ roughness: .36, envMapIntensity: .8 }, { key: 'nacre', color: '#include <color_fragment>\nfloat nf=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb*=mix(vec3(1.),.55+.5*cos(6.283*(vec3(0.,.33,.67)+nf*1.1+vW.y*.07)),.17);' });
const petal = () => std({ roughness: .52 }, { key: 'petal-leaf', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uBounce*.35*(roomAt(vW).w>0.?0.:1.);' });
const dew = () => std({ roughness: .14, envMapIntensity: 1.2 }, { key: 'dew', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.1+1.2*uLamp);' });
const resin = () => std({ roughness: .12, transparent: true, opacity: .4, envMapIntensity: 1.3, depthWrite: false, ...two }, { key: 'resin', emissive: 'totalEmissiveRadiance+=vColor.rgb*(.06+.5*uLamp);' });
const meadow = surf('grass', {}, { weather: .35, key: 'meadow', color: `#include <color_fragment>\n{ float a=texture2D(uNoise,vW.xz*.0065).r,b=texture2D(uNoise,vW.xz*.019+.3).g; diffuseColor.rgb*=mix(vec3(.86,1.,.8),vec3(1.24,1.12,.78),smoothstep(.38,.66,a)); vec2 g=vW.xz*5.5,c=floor(g); float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453),h2=fract(h*91.7),fade=1.-smoothstep(.35,1.1,max(fwidth(g.x),fwidth(g.y))); vec2 o=fract(g)-.5+(vec2(h2,fract(h*37.))-.5)*.5; float f=step(1.-.45*smoothstep(.42,.66,b)-.04,h)*smoothstep(.2,.13,length(o)); vec3 fc=h2<.3?vec3(1.,.95,.86):h2<.55?vec3(.98,.76,.2):h2<.78?vec3(.76,.5,.86):vec3(.95,.45,.42); diffuseColor.rgb=mix(diffuseColor.rgb,fc*.85,f*fade); }` });
export const MATERIALS = {
  info: advert('info'), infoTall: advert('infoTall'), earth: () => std({ map: tex('earth').map, roughness: .6 }, { key: 'earth', color: 'diffuseColor.rgb=texture2D(map,vMapUv-vec2(uTime*.006,0.)).rgb;', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.62; diffuseColor.rgb*=.4;' }),
  holo: () => std({ transparent: true, depthWrite: false, opacity: .3, roughness: 1, ...two }, { key: 'holo', emissive: 'totalEmissiveRadiance+=vColor.rgb*(.8+.12*sin(vW.y*26.-uTime*3.)); diffuseColor.rgb*=.1;' }),
  living, nacre, petal, dew, resin, meadow,
  panes: advert('panes'), ads: advert('ads'), adsTall: advert('adsTall'), cells: uvOnly(cells), smoke, led: () => std({ roughness: .4 }, { key: 'led', emissive: 'totalEmissiveRadiance+=vColor.rgb*1.5; diffuseColor.rgb*=.3;' }), fakesky: surf('fakesky', { roughness: 1 }, { key: 'fakesky', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.75; diffuseColor.rgb*=.2;' }),
  stone: surf('stone', { bump: .7 }, { weather: .5 }), smooth: surf('smooth', { bump: .5 }, { weather: .22 }), blocks: surf('blocks', {}, { weather: .5 }), rubble: surf('rubble', {}, { weather: .4 }), rustic: surf('rustic', {}, { weather: .35 }), paving: surf('paving', { roughness: .74 }, { weather: .45 }), slabs: surf('slabs', { roughness: .7 }, { weather: .25 }),
  marble: surf('marble', { roughness: .34 }, { weather: .12 }), floor: surf('floor', { roughness: .2 }), stucco: surf('stucco', {}, { weather: .4 }), render: surf('plaster', { bump: .25 }, { weather: .1 }), mud: surf('mud', {}, { weather: .5 }), board: surf('board', {}, { weather: .6 }), panel: surf('panel', { bump: .6 }, { weather: .3 }), brick: surf('brick', {}, { weather: .4 }), pale: surf('pale', {}, { weather: .4 }), roman: surf('roman', {}, { weather: .4 }), band: surf('band', {}, { weather: .4 }),
  roof: surf('roof', two, { weather: .5 }), slate: surf('slate', { ...two, roughness: .6 }, { weather: .4 }), copper: surf('stucco', { ...two, roughness: .6, metalness: .25 }, { weather: .6 }), wood: surf('wood', { roughness: .7 }, { weather: .1 }), parquet: surf('parquet', { roughness: .35 }), sand: surf('sand', { bump: .6 }, { weather: .2 }), gravel: surf('gravel', {}, { weather: .3 }), grass: surf('grass', {}, { weather: .5 }), hedge: surf('hedge', { roughness: .85 }), cobble: surf('cobble', { roughness: .75 }, { weather: .4 }), setts: surf('setts', { roughness: .75 }, { weather: .4 }), asphalt: surf('asphalt', {}, { weather: .5 }), terrazzo: surf('terrazzo', { roughness: .3 }, { weather: .1 }),
  mosaic: surf('mosaic', { roughness: .36, metalness: .55 }, { emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.16*(roomAt(vW+vWN*.3).w>0.?1.:0.);', key: 'mosaic' }), tiles: surf('tiles', { roughness: .22 }), tilesGreen: surf('tilesGreen', { roughness: .22 }), trencadis: surf('trencadis', { roughness: .2 }), relief: surf('relief', {}, { weather: .4 }), procession: surf('procession', {}, { weather: .4 }), fresco: surf('fresco', { roughness: .9 }), memphis: surf('memphis', { roughness: .5 }), squares: surf('squares', { roughness: .3 }),
  paint: () => std({ roughness: .55 }), matte: () => std({ roughness: .95 }), gloss: () => std({ roughness: .14, envMapIntensity: 1.2 }), iron: () => std({ roughness: .5, metalness: .55, ...two }), steel: () => std({ roughness: .24, metalness: .9 }), bronze: () => std({ roughness: .45, metalness: .8 }), gold: () => std({ roughness: .3, metalness: .85 }, { emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.07;', key: 'gold' }), cloth: () => std(two), titan: () => std({ roughness: .32, metalness: .75, ...two }, { weather: .3 }),
  rail: () => { const t = tex('rail').map; return std({ map: t, alphaMap: t, alphaTest: .4, ...two, roughness: .6 }); }, curl: () => { const t = tex('curl').map; return std({ map: t, alphaMap: t, alphaTest: .4, ...two, roughness: .5 }); },
  glass: () => std({ color: '#2a343a', roughness: .1, envMapIntensity: 1.3 }, { color: 'float lit=step(vColor.r,uLit); diffuseColor.rgb*=.6+.8*vColor.g;', emissive: lit, key: 'glass' }),
  clear: () => { const m = std({ color: '#dfeeee', roughness: .05, transparent: true, opacity: .24, envMapIntensity: 1.5, depthWrite: false, ...two }); return m; },
  pearl: uvOnly(pearl), curtain: uvOnly(curtain('#5d7f92', '.08,.085,.09')), curtainPale: uvOnly(curtain('#a9c4cc', '.75,.76,.75')), curtainBronze: uvOnly(curtain('#6b5640', '.05,.04,.03')), curtainWhite: uvOnly(curtain('#40525c', '.82,.82,.8', .12)),
  stained: surf('stained', { roughness: .5, color: '#3c4148', vertexColors: false }, { emissive: 'totalEmissiveRadiance+=texture2D(map,vMapUv).rgb*uLamp*.7;', key: 'st' }), stainedIn: () => patch(new THREE.MeshStandardMaterial({ map: tex('stained').map, roughness: 1, color: '#000' }), { emissive: 'vec3 sg=texture2D(map,vMapUv).rgb; totalEmissiveRadiance+=(sg*sg*2.2+sg*.35)*uGlass;', key: 'si' }),
  daylight: () => std({ color: '#ffffff', roughness: 1 }, { emissive: 'totalEmissiveRadiance+=vColor.rgb*uGlass*.9;', key: 'dl' }), glow: () => std({ color: '#d8cdb4', roughness: .4 }, { emissive: 'totalEmissiveRadiance+=vColor.rgb*vec3(1.,.66,.34)*2.6*max(uLamp,roomAt(vW).w>0.?1.:0.);', key: 'glow' }), neon: () => std({ roughness: .4 }, { emissive: 'totalEmissiveRadiance+=vColor.rgb*(.25+2.4*uLamp);', key: 'neon' }),
  water: () => { const m = std({ roughness: .06, metalness: .1, envMapIntensity: 1.25 }, { color: '#include <color_fragment>\nfloat rp=texture2D(uNoise,vW.xz*.09+uTime*vec2(.008,.006)).g; diffuseColor.rgb*=.75+rp*.5;', key: 'water' }), old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec2 a=texture2D(uNoise,vW.xz*.16+uTime*vec2(.02,.013)).gb,b=texture2D(uNoise,vW.xz*.37-uTime*vec2(.017,.024)).gb; float far=clamp(1.-length(vViewPosition)/260.,.12,1.); vec3 wn=normalize(vec3((a.x+b.y-1.)*.2*far,1.,(a.y+b.x-1.)*.2*far)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`); }; return m; },
  bark: surf('stucco', { roughness: 1 }, { weather: .6 }), leaf: leafy('leaf'), needle: leafy('needle'), blossom: leafy('blossom'), frond: () => std({ roughness: .6, ...two }, { vertex: sway('.06', '6.', '14.'), key: 'frond' }) };
export const NO_SHADOW = /^(stained|stainedIn|glow|neon|led|smoke|ads|adsTall|panes|info|infoTall|earth|holo|water|clear|resin|daylight|ground)$/;
// A painted picture: rough, and lit like everything else in its room.
export const picture = map => std({ map, roughness: .82 }, { emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.12;', key: 'picture' });
const cache = new Map();
export function material(name) { U.uNoise.value ??= tex('noise'); if (!MATERIALS[name]) throw new Error('no material ' + name); if (!cache.has(name)) { const m = MATERIALS[name](); m.name = name; cache.set(name, m); } return cache.get(name); }
