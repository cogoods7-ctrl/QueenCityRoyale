// Chests and pickups.
import * as T from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { makeGun } from './gun.js';
const GM = new Map(), glowMat = c => { if (!GM.has(c)) GM.set(c, new T.MeshBasicMaterial({ map: glowT, color: c, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); return GM.get(c); }; let GP;
export const RAR = [{ n: 'Common', c: '#aeb6bd', d: 1 }, { n: 'Uncommon', c: '#5bbf4a', d: 1.06 }, { n: 'Rare', c: '#3f96f0', d: 1.12 }, { n: 'Epic', c: '#a65cf0', d: 1.18 }, { n: 'Legendary', c: '#ffa62b', d: 1.25 }];
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bx = (c, w, h, d, x, y, z) => paint(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
let base, lid, mat, glowT, geo = {};
function init() {
  if (mat) return; mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .35 }); const blue = 0x1f4f86, gold = 0xd8a53a, dark = 0x14243a;
  const b = [bx(blue, 1.05, .46, .62, 0, .25, 0), bx(dark, 1.09, .07, .66, 0, .04, 0), bx(gold, 1.08, .05, .65, 0, .47, 0), bx(gold, .2, .22, .04, 0, .42, .33), bx(dark, .06, .09, .05, 0, .41, .34)]; for (const x of [-.4, .4]) b.push(bx(gold, .09, .48, .66, x, .25, 0)); for (const x of [-.52, .52]) b.push(bx(dark, .05, .05, .26, x + Math.sign(x) * .04, .32, 0)); base = mergeGeometries(b);
  const arc = (r, w) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, Math.PI, false); s.lineTo(r, 0); return new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).scale(1, .8, 1); };
  const l = [paint(arc(.31, 1.05), blue)]; for (const x of [-.4, .4]) l.push(paint(arc(.33, .09).translate(x, 0, 0), gold)); // crown emblem on the lid
  const cr = new T.Shape([[-.17, 0], [.17, 0], [.21, .2], [.09, .1], [0, .24], [-.09, .1], [-.21, .2]].map(p => new T.Vector2(...p))); l.push(paint(new T.ExtrudeGeometry(cr, { depth: .05, bevelEnabled: false }).rotateX(-.95).translate(0, .1, .24), gold)); lid = mergeGeometries(l.map(g => { g.deleteAttribute('uv'); return g; })).translate(0, 0, .31);
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 128); glowT = new T.CanvasTexture(c);
  geo.ammo = mergeGeometries([bx(0x5d6a45, .34, .2, .2, 0, .1, 0), bx(0x39422b, .36, .05, .22, 0, .21, 0), bx(0xd2a640, .2, .06, .205, 0, .11, 0)]);
  geo.shield = mergeGeometries([paint(new T.CylinderGeometry(.1, .1, .3, 10).translate(0, .17, 0), 0x49b6ff), paint(new T.CylinderGeometry(.115, .115, .05, 10).translate(0, .03, 0), 0x23303c), paint(new T.CylinderGeometry(.115, .115, .05, 10).translate(0, .32, 0), 0x23303c), paint(new T.CylinderGeometry(.04, .04, .07, 8).translate(0, .37, 0), 0xd8a53a)]);
  geo.med = mergeGeometries([bx(0xe9e6de, .42, .28, .2, 0, .15, 0), bx(0xc9322b, .07, .18, .21, 0, .15, 0), bx(0xc9322b, .18, .07, .21, 0, .15, 0), bx(0x3a3d40, .16, .04, .05, 0, .32, 0)]);
}
const glow = c => { const g = new T.Group(); for (const r of [0]) { const m = new T.Mesh(GP ??= new T.PlaneGeometry(.7, 1.5).translate(0, .75, 0), glowMat(c)); m.rotation.y = r; g.add(m); } return g; };
export class Chest {
  constructor(scene, [x, y, z, r]) { init(); this.x = x; this.y = y; this.z = z; this.open = false; this.t = 0; const g = this.g = new T.Group(); const b = new T.Mesh(base, mat); this.lid = new T.Mesh(lid, mat); this.lid.position.set(0, .49, -.31); b.castShadow = this.lid.castShadow = true; g.add(b, this.lid); this.glow = glow('#ffcf6a'); this.glow.scale.set(1.5, 1, 1); g.add(this.glow); g.position.set(x, y, z); g.rotation.y = r; scene.add(g); }
  update(dt, time) { if (this.open && this.t < 1) { this.t = Math.min(1, this.t + dt * 3); this.lid.rotation.x = -1.9 * (1 - Math.pow(1 - this.t, 3)); this.glow.scale.y = 1 - this.t; } else if (!this.open) this.glow.scale.y = .8 + Math.sin(time * 2.4) * .2; }
}
export class Pickup {
  constructor(scene, kind, x, y, z, o = {}) { init(); this.kind = kind; this.rar = o.rar || 0; this.gi = o.gi || 0; this.mag = o.mag; this.n = o.n || 1; this.x = x; this.y = y; this.z = z; this.vx = o.vx || 0; this.vy = o.vy ?? 3.4; this.vz = o.vz || 0; this.age = 0; const g = this.g = new T.Group(); this.m = kind === 'gun' ? makeGun(this.gi) : new T.Mesh(geo[kind], mat); if (kind === 'gun') this.m.position.set(0, .4, -.1); g.add(this.m); g.add(glow(kind === 'gun' ? RAR[this.rar].c : { ammo: '#d6c07a', shield: '#49b6ff', med: '#ff6b5f' }[kind])); if (kind === 'gun') this.m.rotation.z = .25; g.traverse(q => { q.castShadow = false; }); g.position.set(x, y, z); if (o.still) { this.vy = null; this.age = 9; } scene.add(g); this.scene = scene; }
  update(dt, col, t) { this.age += dt; if (this.vy !== null) { this.vy -= 12 * dt; const o = { x: this.x, y: this.y, z: this.z, vx: this.vx, vy: this.vy, vz: this.vz, ground: false }; col.move(o, dt, .2, .4); this.x = o.x; this.y = o.y; this.z = o.z; this.vy = o.ground ? null : o.vy; } this.g.position.set(this.x, this.y + (this.vy === null ? .1 + Math.sin(t * 2.2 + this.x) * .05 : 0), this.z); this.g.rotation.y += dt * 1.1; }
  remove() { this.scene.remove(this.g); }
}
