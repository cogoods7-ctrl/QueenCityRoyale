// Pooled effects: tracers, muzzle flash, impact dust, loot glow. Nothing allocates during play.
import * as T from 'three';
export class FX {
  constructor(scene) {
    const N = 24; this.tr = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffe3a1, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }), N); this.tr.frustumCulled = false; this.tl = Array.from({ length: N }, () => ({ t: 0, a: new T.Vector3(), d: new T.Vector3(), L: 0 })); this.ti = 0; scene.add(this.tr);
    const M = this.M = 220; this.p = new Float32Array(M * 3).fill(-99); this.c = new Float32Array(M * 4); this.s = new Float32Array(M); this.q = Array.from({ length: M }, () => ({ t: 0, T: 1, v: new T.Vector3(), g: 0, s: 1, a: 1, gr: 0 })); this.pi = 0; const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('size', new T.BufferAttribute(this.s, 1));
    this.pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 400 } }, vertexShader: 'attribute vec4 col;attribute float size;uniform float h;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size*h/max(.1,-p.z),h*.6);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,d);gl_FragColor=vec4(c.rgb,c.a*a);\n#include <colorspace_fragment>\n}' });
    const P = new T.Points(g, this.pm); P.frustumCulled = false; P.renderOrder = 5; scene.add(P); this.o = new T.Object3D(); this.up = new T.Vector3(0, 0, 1);
  }
  tracer(a, b) { const t = this.tl[this.ti = (this.ti + 1) % this.tl.length]; t.a.copy(a); t.d.copy(b).sub(a); t.L = t.d.length(); t.d.divideScalar(t.L || 1); t.t = 0; t.on = t.L > 2; }
  part(x, y, z, vx, vy, vz, r, g, b, a, s, life, grav = 0, grow = 0) { const i = this.pi = (this.pi + 1) % this.M, q = this.q[i]; this.p.set([x, y, z], i * 3); this.c.set([r, g, b, a], i * 4); this.s[i] = s; q.t = q.T = life; q.v.set(vx, vy, vz); q.g = grav; q.a = a; q.s = s; q.gr = grow; }
  flash(p) { this.part(p.x, p.y, p.z, 0, 0, 0, 1, .82, .45, .95, .42, .05); this.part(p.x, p.y, p.z, 0, .5, 0, .7, .7, .7, .16, .3, .35, -.4, 1.4); }
  impact(x, y, z, h, mat) { const R = Math.random, metal = mat === 1; for (let i = 0; i < (metal ? 6 : 4); i++) this.part(x, y, z, h.nx * 2 + (R() - .5) * 3, h.ny * 2 + R() * 2.4, h.nz * 2 + (R() - .5) * 3, ...(metal ? [1, .75, .3, 1, .05] : [.5, .47, .42, .9, .06]), .28 + R() * .2, 11); this.part(x + h.nx * .1, y + h.ny * .1, z + h.nz * .1, h.nx * .6, .35 + h.ny * .4, h.nz * .6, .66, .62, .56, .42, .32, .55, 0, 1.5); }
  spark(x, y, z, sh) { for (let i = 0; i < 6; i++) this.part(x, y, z, (Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 4, ...(sh ? [.45, .8, 1] : [1, .86, .7]), 1, .08, .3, 8); }
  poof(x, y, z) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; this.part(x, y + Math.random() * 1.4, z, Math.cos(a) * 1.6, 1 + Math.random() * 1.5, Math.sin(a) * 1.6, .5, .78, 1, .8, .22, .8, -1); } }
  update(dt) {
    const o = this.o; this.tl.forEach((t, i) => { o.scale.setScalar(0); if (t.on) { t.t += dt; const h = t.t * 260, e = Math.min(t.L, h), s = Math.max(0, h - 9); if (s >= t.L) t.on = false; else { o.position.copy(t.a).addScaledVector(t.d, (s + e) / 2); o.quaternion.setFromUnitVectors(this.up, t.d); o.scale.set(.022, .022, Math.max(.01, e - s)); } } o.updateMatrix(); this.tr.setMatrixAt(i, o.matrix); }); this.tr.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < this.M; i++) { const q = this.q[i]; if (q.t <= 0) { if (this.c[i * 4 + 3]) this.c[i * 4 + 3] = 0; continue; } q.t -= dt; q.v.y -= q.g * dt; this.p[i * 3] += q.v.x * dt; this.p[i * 3 + 1] += q.v.y * dt; this.p[i * 3 + 2] += q.v.z * dt; this.c[i * 4 + 3] = Math.max(0, q.a * q.t / q.T); this.s[i] = q.s + q.gr * (q.T - q.t); }
    for (const a of ['position', 'col', 'size']) this.g.attributes[a].needsUpdate = true;
  }
}
