// The Riverfront Carbine: built entirely from side-profile extrusions. Barrel points +Z, origin = top of pistol grip.
import * as T from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

function camoTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#d2752a'; g.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [col, n, z] of [['#3d5572', 46, 26], ['#8d4a1c', 30, 18], ['#5b7596', 34, 16], ['#e39a55', 34, 12]]) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) { let x = r() * 256, y = r() * 256; for (let k = 0; k < 7; k++) { const w = 4 + r() * z, h = 3 + r() * z * .5; for (const ox of [0, -256]) for (const oy of [0, -256]) g.fillRect((x | 0) + ox, (y | 0) + oy, w | 0, h | 0); x = (x + (r() - .3) * z) & 255; y = (y + (r() - .5) * z * .7) & 255; } }
  }
  g.globalAlpha = .25; g.strokeStyle = '#1d1d1f';
  for (let i = 0; i < 40; i++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + r() * 18 - 9, y + r() * 6 - 3); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// pts are [z,y] pairs; w = thickness
function prof(pts, w, bevel = .0025, x = 0) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  const g = new T.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -w / 2 + bevel); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); return g;
}
const tube = (r, z0, z1, y, n = 12, r2 = r) => { const g = new T.CylinderGeometry(r2, r, z1 - z0, n); g.rotateX(Math.PI / 2); g.translate(0, y, (z0 + z1) / 2); return g; };
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);

let cache;
export function gunParts() {
  if (cache) return cache;
  const camo = [
    prof([[-.075, .012], [.10, .004], [.115, .02], [.115, .062], [-.075, .062]], .036),              // lower receiver
    prof([[-.078, .062], [.125, .062], [.125, .098], [-.06, .098], [-.078, .088]], .034),             // upper receiver
    prof([[-.23, .035], [-.17, .05], [-.12, .056], [-.12, .092], [-.30, .092], [-.305, -.035], [-.285, -.04]], .032), // stock
    prof([[-.018, .012], [.026, .008], [.008, -.075], [-.012, -.098], [-.052, -.088], [-.042, -.045]], .028, .004), // grip
  ];
  const dark = [
    prof([[.04, .01], [.092, .006], [.10, -.05], [.118, -.115], [.066, -.128], [.05, -.06]], .024),   // magazine
    prof([[-.10, .098], [.115, .098], [.115, .106], [-.10, .106]], .02, .001),                       // rail
    prof([[-.06, .106], [-.05, .134], [.055, .139], [.075, .128], [.075, .12], [.05, .127], [-.035, .124], [-.03, .106]], .012, .001), // carry handle
    tube(.013, -.16, -.07, .078), tube(.0085, .32, .47, .082, 10), tube(.017, .47, .62, .082, 14),    // buffer tube, barrel, suppressor
    prof([[.395, .088], [.405, .142], [.413, .142], [.425, .088]], .010, .001),                      // front sight
    box(.004, .012, .05, -.019, .072, .055), box(.008, .008, .03, .02, .085, -.05),
    prof([[-.312, .094], [-.303, .094], [-.303, -.042], [-.312, -.042]], .034, .001),                 // butt pad
    prof([[.026, .008], [.034, -.022], [.07, -.022], [.074, .008], [.068, .008], [.064, -.016], [.038, -.016], [.032, .008]], .008, 0), // guard
    prof([[.225, .045], [.255, .045], [.25, -.055], [.23, -.055]], .024, .004),                       // foregrip
  ];
  const hg = [tube(.027, .125, .32, .08, 8)];
  for (let i = 0; i < 6; i++) { const z = .15 + i * .028; hg.push(box(.06, .008, .014, 0, .08, z), box(.008, .06, .014, 0, .08, z)); }
  const strip = (arr, scale) => { const g = mergeGeometries(arr.map(a => { a = a.index ? a.toNonIndexed() : a; const p = a.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getZ(i) * scale + p.getX(i); uv[i * 2 + 1] = p.getY(i) * scale; } a.setAttribute('uv', new T.BufferAttribute(uv, 2)); return a; })); g.computeVertexNormals(); return g; };
  cache = {
    camoG: strip([...camo, ...hg.slice(0, 1)], 3.4), darkG: strip([...dark, ...hg.slice(1)], 3),
    camoM: new T.MeshStandardMaterial({ map: camoTexture(), roughness: .5, metalness: .15 }),
    darkM: new T.MeshStandardMaterial({ color: 0x24262a, roughness: .42, metalness: .55 }),
  };
  return cache;
}
export const MUZZLE = new T.Vector3(0, .082, .64);
export function makeGun() {
  const p = gunParts(), g = new T.Group();
  for (const [a, b] of [[p.camoG, p.camoM], [p.darkG, p.darkM]]) { const m = new T.Mesh(a, b); m.castShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
}
