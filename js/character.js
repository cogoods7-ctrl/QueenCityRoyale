// The Highlander: skinned model with fully procedural animation (foot-planted locomotion + two-bone IK on arms and legs).
// Character space: +Y up, +Z forward, +X = character's left.
import * as T from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { clone as skClone } from '../lib/SkeletonUtils.js';
import { makeGun, GUNS } from './gun.js';
import { MID, FAR } from './lod.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'uarmL', 'farmL', 'handL', 'thighL', 'shinL', 'footL', 'uarmR', 'farmR', 'handR', 'thighR', 'shinR', 'footR'];
const PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', uarmL: 'chest', farmL: 'uarmL', handL: 'farmL', uarmR: 'chest', farmR: 'uarmR', handR: 'farmR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
let LOD; let SRC, REST = {}, OFF = {}, REST_INV = {};

export async function loadCharacter(url) {
  const g = await new GLTFLoader().loadAsync(url); SRC = g.scene; SRC.updateMatrixWorld(true);
  SRC.traverse(o => { if (o.isSkinnedMesh) { const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T.BufferAttribute(new Uint16Array(u.buffer), 1); }; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, 256, 256); const px = cx.getImageData(0, 0, 256, 256).data, uv = o.geometry.attributes.uv, cl = new Uint8Array(uv.count * 3), kc = new T.Color(); for (let i = 0; i < uv.count; i++) { const q = (Math.min(255, uv.getY(i) * 256 | 0) * 256 + Math.min(255, uv.getX(i) * 256 | 0)) * 4; kc.setRGB(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255, T.SRGBColorSpace); cl[i * 3] = kc.r * 255; cl[i * 3 + 1] = kc.g * 255; cl[i * 3 + 2] = kc.b * 255; } const ca = new T.BufferAttribute(cl, 3, true);
    LOD = [o.geometry, ...[MID, FAR].map(s => { const c = new T.BufferGeometry(); c.setAttribute('color', ca); for (const k in o.geometry.attributes) c.setAttribute(k, o.geometry.attributes[k]); c.setIndex(dec(s)); return c; })]; } });
  for (const n of NAMES) REST[n] = SRC.getObjectByName(n).getWorldPosition(V());
  for (const n of NAMES) OFF[n] = PAR[n] ? REST[n].clone().sub(REST[PAR[n]]) : REST[n].clone();
  const seg = (a, d, p) => { REST_INV[a] = basis(d, p, Q()).invert(); };
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1, sub = (a, b) => REST[b].clone().sub(REST[a]);
    seg('uarm' + s, sub('uarm' + s, 'farm' + s), V(sg * .4, 0, -1)); seg('farm' + s, sub('farm' + s, 'hand' + s), V(sg * .4, 0, -1));
    seg('hand' + s, V(0, -1, .12), V(0, 0, 1));
    seg('thigh' + s, sub('thigh' + s, 'shin' + s), V(0, 0, 1)); seg('shin' + s, sub('shin' + s, 'foot' + s), V(0, 0, 1));
    seg('foot' + s, V(s === 'L' ? .42 : -.42, 0, .9), V(0, 1, 0));
  }
}
const _m = new T.Matrix4(), _a = V(), _b = V(), _c = V();
function basis(d, p, out) { _a.copy(d).normalize(); _b.copy(p).addScaledVector(_a, -p.dot(_a)).normalize(); _c.crossVectors(_a, _b); _m.makeBasis(_a, _b, _c); return out.setFromRotationMatrix(_m); }

function tinted(src, color, far) {
  const m = src.clone(); if (far) { m.map = m.normalMap = null; m.vertexColors = true; } m.roughness = .95; m.metalness = 0; m.envMapIntensity = .7; m.side = T.FrontSide; m.normalScale.set(.8, .8);
  m.userData.tint = { value: new T.Color(color) };
  m.onBeforeCompile = s => {
    s.uniforms.uTint = m.userData.tint; s.uniforms.uHit = m.userData.hit = { value: 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _tint;varying float vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=_tint;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;uniform float uHit;varying float vTint;')
      .replace(far ? '#include <color_fragment>' : '#include <map_fragment>', `#include <${far ? 'color' : 'map'}_fragment>
      { float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); float skin=smoothstep(.02,.07,diffuseColor.r-diffuseColor.b);
        float dk=(1.-skin)*(1.-smoothstep(.12,.30,l)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.031,.036)+diffuseColor.rgb*.28,dk*.85); l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        float k=vTint*dk;
        diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.45+l*9.),k*step(.001,uTint.r+uTint.g+uTint.b)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.35,.25)*uHit;');
  };
  m.customProgramCacheKey = () => far ? 'hlf' : 'hl'; return m;
}

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export class Character {
  constructor(color) {
    this.root = new T.Group(); this.rig = skClone(SRC); this.root.add(this.rig); this.b = {}; this.p = {}; this.r = {};
    for (const n of NAMES) { this.b[n] = this.rig.getObjectByName(n); this.p[n] = V(); this.r[n] = Q(); }
    this.rig.traverse(o => { if (o.isSkinnedMesh) { this.mesh = o; this.mat2 = tinted(o.material, color, true); o.material = this.mat = tinted(o.material, color); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    this.guns = []; this.setGun(0);
    this.phase = Math.random(); this.t = Math.random() * 9;
    this.s = { speed: 0, mx: 0, mz: 1, crouch: 0, slide: 0, air: 0, aim: 0, pitch: 0, rel: 0, recoil: 0, dead: 0, mantle: 0, heal: 0, dive: 0, glide: 0, punch: 0 };
    this.lastFoot = 0;
  }
  setGun(i) { if (this.gi === i) return; this.gi = i; this.gs = GUNS[i]; if (this.gun) this.gun.visible = false; if (!this.guns[i]) this.root.add(this.guns[i] = makeGun(i)); this.gun = this.guns[i]; }
  // 0 full detail, 1 medium, 2 far. Only nearby fighters cast shadows.
  setLod(l, sh) { if (this.lod !== l) { this.lod = l; this.mesh.geometry = LOD[l]; this.mesh.material = l ? this.mat2 : this.mat; } if (this.sh !== sh) { this.sh = sh; this.mesh.castShadow = sh; for (const g of this.guns) if (g) for (const m of g.children) m.castShadow = sh; } }
  setTint(c) { this.mat.userData.tint.value.set(c); }
  setHit(v) { for (const m of [this.mat, this.mat2]) if (m.userData.hit) m.userData.hit.value = v; }
  // i: {speed,mx,mz,crouch,slide,grounded,vy,aim,pitch,reload(0..1 or -1),dead(seconds or 0),mantle(0..1 or -1),healing}
  update(i, dt) {
    if (this.far && !i.dead) { this.owed = (this.owed || 0) + dt; this.step = false; return; } if (this.owed) { dt = Math.min(.12, dt + this.owed); this.owed = 0; }
    const s = this.s, k = r => 1 - Math.exp(-r * dt); this.t += dt;
    s.speed = lerp(s.speed, i.speed, k(12)); s.mx = lerp(s.mx, i.mx, k(12)); s.mz = lerp(s.mz, i.mz, k(12));
    s.crouch = lerp(s.crouch, i.crouch ? 1 : 0, k(12)); s.slide = lerp(s.slide, i.slide ? 1 : 0, k(14)); s.air = lerp(s.air, i.grounded ? 0 : 1, k(i.grounded ? 16 : 10));
    s.aim = lerp(s.aim, i.aim && i.reload < 0 && !i.healing ? 1 : 0, k(16)); s.pitch = lerp(s.pitch, i.pitch, k(25)); s.recoil = lerp(s.recoil, 0, k(16)); s.heal = lerp(s.heal, i.healing ? 1 : 0, k(10));
    s.mantle = lerp(s.mantle, i.mantle >= 0 ? 1 : 0, k(18)); s.dive = lerp(s.dive, i.dive ? 1 : 0, k(6)); s.glide = lerp(s.glide, i.glide ? 1 : 0, k(8)); const armed = i.armed !== false && !i.dive && !i.glide, fly = Math.min(1, s.dive + s.glide);
    const p = this.p, r = this.r, run = clamp((s.speed - 2.5) / 4), mv = clamp(s.speed / 1.2), dead = i.dead > 0 ? clamp(i.dead / .55) : 0, de = dead * dead * (3 - 2 * dead);
    const L = lerp(1.35, 2.75, run) * lerp(1, .8, s.crouch), old = this.phase; this.phase = (this.phase + s.speed * dt / L) % 1; this.step = false;
    if (mv > .5 && s.air < .3 && s.slide < .4 && (old < .5) !== (this.phase < .5)) this.step = true;
    const ph = this.phase * Math.PI * 2, stance = lerp(.6, .36, run), reach = Math.min(L * stance / 2, .5) * mv;
    const ml = Math.hypot(s.mx, s.mz) || 1, dx = s.mx / ml, dz = s.mz / ml, breathe = Math.sin(this.t * 1.9) * .006;
    // pelvis
    const bob = mv * (Math.cos(ph * 2 + .9) * lerp(.018, .045, run));
    let hy = .915 + bob - s.crouch * .30 - s.slide * .44 - run * .035 - s.air * .02 - de * .1;
    p.hips.set(Math.sin(ph) * .018 * mv * (1 - run), hy, -s.slide * .1);
    const lean = run * .20 * dz * (1 - s.aim * .5) + s.crouch * .28 - s.slide * .45 + s.mantle * .3;
    const blade = lerp(-.12, -.55, s.aim) * (1 - de), tw = Math.sin(ph) * .13 * mv * (1 - s.aim * .7);
    r.hips.setFromEuler(E(lean * .35, -tw * .8 + blade * .35 + s.slide * -.3, -run * dx * .1));
    r.spine.setFromEuler(E(lean * .75 - s.aim * s.pitch * .2, tw * .3 + blade * .65, -run * dx * .08));
    r.chest.setFromEuler(E(lean + breathe * 2 - s.aim * s.pitch * .55 + s.heal * .1, tw + blade, -run * dx * .06));
    const hp = lean * .15 - s.pitch * .8 + s.heal * .25;
    r.neck.setFromEuler(E(hp * .5 + lean * .3, blade * .4, 0)); r.head.setFromEuler(E(hp + (s.aim * .06), blade * .12, s.aim * -.10));
    for (const n of ['spine', 'chest', 'neck', 'head', 'uarmL', 'uarmR', 'thighL', 'thighR']) p[n].copy(OFF[n]).applyQuaternion(r[PAR[n]]).add(p[PAR[n]]);
    // legs
    for (const sd of ['L', 'R']) {
      const sg = sd === 'L' ? 1 : -1; let q = (this.phase + (sg > 0 ? 0 : .5)) % 1, f, up = 0, toe = 0;
      if (q < stance) { f = lerp(reach, -reach, q / stance); toe = -clamp((q / stance - .7) / .3) * .55 * mv + clamp(1 - q / stance * 5) * .22 * mv; }
      else { const t = (q - stance) / (1 - stance), e = t * t * (3 - 2 * t); f = lerp(-reach, reach, e); up = Math.sin(Math.PI * Math.pow(t, .8)) * lerp(.09, .36, run) * mv; toe = -(1 - t) * .8 * mv + t * .25 * mv; }
      const st = 1 - mv, wide = lerp(.125, .085, run) + s.crouch * .05;
      T1.set(sg * wide + dx * f + st * (sg > 0 ? .03 : -.03), .15 + up, dz * f + st * (sg > 0 ? .10 : -.12) * (.6 + s.aim * .5 + s.crouch * .7) + run * .02);
      if (s.air > .01) { T2.set(sg * .12, hy - (sg > 0 ? .56 : .72) + clamp(-i.vy * .015, -.05, .12), sg > 0 ? .20 : -.16); T1.lerp(T2, s.air); toe = lerp(toe, -.45, s.air); }
      if (fly > .01) { const w = Math.sin(this.t * 2.3 + sg) * .04; T2.set(sg * (.12 + s.dive * .12), hy - .74 + s.dive * .06, -.12 - s.dive * .2 + w); T1.lerp(T2, fly); toe = lerp(toe, -.9, fly); }
      if (s.slide > .01) { T2.set(sg * .13, sg > 0 ? .16 : .17, sg > 0 ? .68 : .22); T1.lerp(T2, s.slide); toe = lerp(toe, sg > 0 ? .5 : .1, s.slide); }
      if (de > 0) { T2.set(sg * (sg > 0 ? .3 : .16), sg > 0 ? .06 : .0, sg > 0 ? .16 : .02); T1.lerp(T2, de); toe = lerp(toe, -.5, de); }
      P1.set(sg * .16 + dx * .1, 0, 1); ik(this, 'thigh' + sd, 'shin' + sd, 'foot' + sd, T1, P1);
      T2.set(sg * lerp(.3, .1, run), Math.sin(toe), Math.cos(toe)); P1.set(0, Math.cos(toe), -Math.sin(toe)); basis(T2, P1, r['foot' + sd]).multiply(REST_INV['foot' + sd]);
    }
    // weapon frame: blend a low-ready carry with a shouldered aim that follows pitch
    const g = this.gun, carry = 1 - s.aim, sway = Math.sin(ph) * mv;
    G1.set(-.135 + sway * .025 * run, 1.09 - .985 + Math.abs(Math.cos(ph)) * .02 * run, .245).applyEuler(E(lean * .5, tw * .6, 0)); G1.add(p.spine);
    QG.setFromEuler(E(.42 - run * .1 + s.mantle * .5, .85 + sway * .06, -.25));
    QA.setFromEuler(E(-s.pitch - s.recoil * .035 * Math.min(3, this.gs.kick + .4), 0, 0)); G2.set(-.105, -.045, .235 - s.recoil * .035 * Math.min(2.2, .6 + this.gs.kick * .4)).applyQuaternion(QA); G2.x += p.chest.x; G2.y += p.neck.y - .02; G2.z += p.chest.z + lean * .12;
    G1.lerp(G2, s.aim); QG.slerp(QA, s.aim);
    if (i.reload >= 0) QG.multiply(QA.setFromAxisAngle(Z, .35 * Math.sin(Math.PI * clamp(i.reload * 1.2))));
    g.position.copy(G1); g.quaternion.copy(QG); g.visible = dead === 0 && armed;
    // right hand on the grip
    T1.set(-.004, -.03, -.075).applyQuaternion(QG).add(G1); HD.set(0, -.35, 1).applyQuaternion(QG); HP.set(0, 1, .35).applyQuaternion(QG);
    P1.set(-.75, -.75, -.25);
    const free = (sg, H) => { const w = Math.sin(ph) * -sg * mv * lerp(.16, .3, run); H.set(sg * lerp(.30, .25, run) - 0, hy - .02 + run * .16 + Math.max(0, w) * .5 + Math.sin(this.t * 1.9) * .006, .06 + w + run * .1).add(T2.set(0, s.crouch * .16, s.crouch * .12)); if (fly > .01) { T2.set(sg * lerp(.27, .62, s.dive), p.neck.y + lerp(.42, .06, s.dive), lerp(.08, .16, s.dive)); H.lerp(T2, fly); } };
    if (!armed) { free(-1, T1); if (i.punch > 0) { const q = Math.sin(Math.PI * Math.min(1, i.punch)); T2.set(-.04, p.neck.y - .1, .56); T1.lerp(T2, q); } HD.set(0, lerp(-1, 1, s.glide), .35 + run); HP.set(0, .3, 1); }
    if (de > 0) { T2.set(-.58, 1.08, -.08); T1.lerp(T2, de); HD.lerp(T2.set(-.6, -.6, .1), de); }
    ik(this, 'uarmR', 'farmR', 'handR', T1, P1); basis(HD, HP, r.handR).multiply(REST_INV.handR);
    // left hand: handguard, magazine during reload, or a heal item
    T1.fromArray(this.gs.lh).applyQuaternion(QG).add(G1); HD.set(-.45, .12, 1).applyQuaternion(QG); HP.set(1, .1, .3).applyQuaternion(QG);
    if (!armed) { free(1, T1); HD.set(0, lerp(-1, 1, s.glide), .35 + run); HP.set(0, .3, 1); }
    if (armed && i.reload >= 0) { const a = i.reload, w = clamp(a * 7) * clamp((1 - a) * 7), out = Math.sin(Math.PI * clamp((a - .2) / .5)); T2.set(.03, -.10 - out * .16, .03 - out * .08).applyQuaternion(QG).add(G1); T1.lerp(T2, w); }
    if (s.heal > .01) { T2.set(.05, p.neck.y - .06 + Math.sin(this.t * 7) * .015, .24); T1.lerp(T2, s.heal); }
    if (s.mantle > .01) { T2.set(.16, 1.62, .38); T1.lerp(T2, s.mantle); }
    if (de > 0) { T2.set(.6, 1.3, -.08); T1.lerp(T2, de); HD.lerp(T2.set(.8, .2, .1), de); }
    P1.set(.7, -.8, -.1); ik(this, 'uarmL', 'farmL', 'handL', T1, P1); basis(HD, HP, r.handL).multiply(REST_INV.handL);
    // write local rotations
    for (const n of NAMES) { const b = this.b[n], pa = PAR[n]; if (pa) b.quaternion.copy(QI.copy(r[pa]).invert()).multiply(r[n]); else { b.quaternion.copy(r[n]); b.position.copy(p.hips); } }
    this.rig.rotation.x = -de * 1.5 + s.dive * 1.2; this.rig.position.set(0, de * .12 + s.dive * .45, de * .35 - s.dive * .85);
  }
  muzzle(out) { this.gun.updateWorldMatrix(true, false); return out.fromArray(this.gs.mz).applyMatrix4(this.gun.matrixWorld); }
}
const _e = new T.Euler(0, 0, 0, 'YXZ'), E = (x, y, z) => _e.set(x, y, z);
const T1 = V(), T2 = V(), P1 = V(), G1 = V(), G2 = V(), HD = V(), HP = V(), QG = Q(), QA = Q(), QI = Q(), D = V(), K = V(), PV = V();
function ik(c, a, b, e, target, pole) {
  const A = c.p[a], l1 = OFF[b].length(), l2 = OFF[e].length(); D.copy(target).sub(A); let d = D.length(); const mx = (l1 + l2) * .995; if (d > mx) d = mx; if (d < .12) d = .12; D.normalize();
  PV.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  c.p[b].copy(A).addScaledVector(D, ca * l1).addScaledVector(PV, sa * l1); c.p[e].copy(A).addScaledVector(D, d);
  K.copy(c.p[b]).sub(A); basis(K, PV, c.r[a]).multiply(REST_INV[a]); K.copy(c.p[e]).sub(c.p[b]); basis(K, PV, c.r[b]).multiply(REST_INV[b]);
}
