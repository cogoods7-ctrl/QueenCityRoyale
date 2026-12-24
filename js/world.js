// Fountain Square and the blocks around it. North = -Z, East = +X. Vine St x=-40, Walnut St x=+40, Fifth St z=+40, Sixth St z=-40.
import * as T from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { Collider } from './collide.js';
export const HALF = 98;
let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, RR = (a, b) => a + R() * (b - a);
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, srgb = true, rep = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
function speck(g, w, h, n, a, cols = ['#000', '#fff']) { for (let i = 0; i < n; i++) { g.globalAlpha = R() * a; g.fillStyle = cols[R() * cols.length | 0]; const s = 1 + R() * 2; g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; }
function stains(g, w, h, n, a) { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 80; for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); const c = R() < .7 ? '0,0,0' : '255,255,255'; q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } }

// ---------- facades: each texture tile = 4 bays x 4 floors (12 m x 14 m) ----------
function facade(o) {
  const S = 512, col = document.createElement('canvas'), orm = document.createElement('canvas'); col.width = col.height = orm.width = orm.height = S; const g = col.getContext('2d'), m = orm.getContext('2d');
  g.fillStyle = o.base; g.fillRect(0, 0, S, S); m.fillStyle = 'rgb(0,225,0)'; m.fillRect(0, 0, S, S);
  if (o.brick) { for (let y = 0; y < S; y += 6) for (let x = (y / 6 % 2) * 8; x < S + 8; x += 16) { g.globalAlpha = .12 + R() * .3; g.fillStyle = R() < .5 ? o.brick[0] : o.brick[1]; g.fillRect(x, y, 15, 5); } g.globalAlpha = 1; }
  if (o.panel) { g.strokeStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < S; y += o.panel) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(S, y + .5); g.stroke(); for (let x = (y / o.panel % 2) * 32; x < S; x += 64) { g.beginPath(); g.moveTo(x + .5, y); g.lineTo(x + .5, y + o.panel); g.stroke(); } } }
  stains(g, S, S, 12, .07); speck(g, S, S, 3500, .16);
  const cw = S / 4, ch = S / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < (o.split || 1); k++) {
    const pw = cw / (o.split || 1), w = pw * o.ww, h = ch * o.wh, x = i * cw + k * pw + (pw - w) / 2, y = j * ch + (ch - h) * (o.vy ?? .45);
    if (o.surround) { g.fillStyle = o.surround; g.fillRect(x - 6, y - 8, w + 12, 8); g.fillRect(x - 6, y + h, w + 12, 7); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 6, y + h + 7, w + 12, 3); }
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 2, y - 3, w + 4, h + 4);
    const q = g.createLinearGradient(0, y, 0, y + h), L = o.glass; q.addColorStop(0, L[0]); q.addColorStop(.45, L[1]); q.addColorStop(1, L[2]); g.fillStyle = q; g.fillRect(x, y, w, h);
    const r = R(); if (r < .35) { g.fillStyle = `rgba(214,205,184,${.25 + R() * .35})`; g.fillRect(x, y, w, h * RR(.2, .7)); } else if (r < .43) { g.fillStyle = 'rgba(255,196,110,.55)'; g.fillRect(x, y, w, h); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, w, 5); g.fillRect(x, y, 3, h);
    m.fillStyle = `rgb(0,${o.metal ? 30 : 45},${o.metal ? 200 : 120})`; m.fillRect(x, y, w, h);
    g.fillStyle = o.frame; const mu = o.mull || 2; for (let n = 1; n < mu; n++) g.fillRect(x + w * n / mu - 1.5, y, 3, h); if (o.sash) g.fillRect(x, y + h * .48, w, 4);
  }
  if (o.pier) { g.fillStyle = o.pier; for (let i = 0; i <= 4; i++) { g.fillRect(i * cw - 9, 0, 18, S); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(i * cw + 9, 0, 4, S); g.fillStyle = o.pier; } m.fillStyle = 'rgb(0,225,0)'; for (let i = 0; i <= 4; i++) m.fillRect(i * cw - 9, 0, 18, S); }
  const o2 = tex(orm, false); return new T.MeshStandardMaterial({ map: tex(col), roughnessMap: o2, metalnessMap: o2, roughness: 1, metalness: 1, vertexColors: true });
}
function storefront() { // one tile = 12 m x 5 m
  const W = 1024, H = 426, orm = document.createElement('canvas'); orm.width = W; orm.height = H; const m = orm.getContext('2d'); m.fillStyle = 'rgb(0,190,0)'; m.fillRect(0, 0, W, H);
  const c = cv(W, H, g => {
    g.fillStyle = '#34322f'; g.fillRect(0, 0, W, H); stains(g, W, H, 8, .12);
    for (let i = 0; i < 3; i++) { const x = i * W / 3 + 22, w = W / 3 - 44; g.fillStyle = '#1a1b1d'; g.fillRect(x - 6, 78, w + 12, H - 98);
      const q = g.createLinearGradient(0, 84, 0, H - 40); q.addColorStop(0, '#4b4436'); q.addColorStop(.5, '#8a6c42'); q.addColorStop(1, '#2b2620'); g.fillStyle = q; g.fillRect(x, 84, w, H - 124);
      g.globalAlpha = .5; for (let k = 0; k < 9; k++) { g.fillStyle = ['#241d17', '#d9b47a', '#5b3b2a', '#3e4a50'][k % 4]; const bw = 14 + R() * 40, bh = 30 + R() * 110; g.fillRect(x + 6 + R() * (w - bw - 12), H - 42 - bh, bw, bh); } g.globalAlpha = 1;
      g.fillStyle = '#ffdfa0'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + w * (k + .5) / 4, 104, 5, 0, 7); g.fill(); }
      m.fillStyle = 'rgb(0,36,90)'; m.fillRect(x, 84, w, H - 124); g.fillStyle = '#141416'; for (const f of [.33, .66]) g.fillRect(x + w * f - 4, 84, 8, H - 124); g.fillRect(x, 150, w, 6); }
    g.fillStyle = '#4a463f'; g.fillRect(0, 0, W, 16); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 16, W, 6); g.fillStyle = '#24221f'; g.fillRect(0, H - 18, W, 18);
  });
  const o2 = tex(orm, false); const t = tex(c); return new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffc27a, emissiveIntensity: .28, roughnessMap: o2, metalnessMap: o2, roughness: 1, metalness: 1, vertexColors: true });
}
const ground = (S, base, f, rough = .95) => new T.MeshStandardMaterial({ map: tex(cv(S, S, g => { g.fillStyle = base; g.fillRect(0, 0, S, S); f(g, S); })), roughness: rough, metalness: 0, vertexColors: true });

export function buildWorld(scene) {
  const col = new Collider(HALF), MAT = {
    lime: facade({ base: '#c9bda4', panel: 32, ww: .52, wh: .62, glass: ['#54656f', '#2d3a42', '#1b2226'], frame: '#4a4238', mull: 2, sash: 1, surround: '#dacfb8' }),
    red: facade({ base: '#7e3f2f', brick: ['#96513d', '#5a2a20'], ww: .42, wh: .6, split: 1, glass: ['#5b6c75', '#2b363c', '#1a2023'], frame: '#d9d0bd', mull: 2, sash: 1, surround: '#cbbfa6' }),
    deco: facade({ base: '#a08158', brick: ['#b3946a', '#876842'], ww: .62, wh: .58, split: 2, glass: ['#47545a', '#272f33', '#181c1e'], frame: '#3a332a', mull: 1, sash: 1, pier: '#ad8f66' }),
    glass: facade({ base: '#2b3a44', ww: .955, wh: .74, glass: ['#7fa3b8', '#47687c', '#2b4454'], frame: '#1d272d', mull: 2, metal: 1, vy: .1 }),
    conc: facade({ base: '#a9a69e', panel: 128, ww: .86, wh: .46, glass: ['#5b6f78', '#33434a', '#1f282c'], frame: '#2b2d2e', mull: 3 }),
    shop: storefront(),
    asphalt: ground(512, '#3b3c3f', (g, S) => { stains(g, S, S, 14, .12); speck(g, S, S, 16000, .22, ['#15161a', '#85868a', '#5a5b60']); g.strokeStyle = 'rgba(12,12,14,.6)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { let x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += RR(-22, 26); y += RR(-14, 22); g.lineTo(x, y); } g.stroke(); } }, .88),
    walk: ground(512, '#96918a', (g, S) => { stains(g, S, S, 16, .08); speck(g, S, S, 7000, .16); g.strokeStyle = 'rgba(38,34,30,.6)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * S / 4, 0); g.lineTo(i * S / 4, S); g.moveTo(0, i * S / 4); g.lineTo(S, i * S / 4); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(30,28,26,.35)'; g.beginPath(); g.arc(R() * S, R() * S, 2 + R() * 3, 0, 7); g.fill(); } }),
    paver: ground(512, '#8f7a68', (g, S) => { const n = 16, w = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = i % 8 === 0 || j % 8 === 0; g.fillStyle = d ? '#5d5650' : ['#a08a76', '#927c69', '#a9947f', '#87715f'][R() * 4 | 0]; g.fillRect(i * w + 1, j * w + 1, w - 2, w - 2); } stains(g, S, S, 14, .07); speck(g, S, S, 6000, .13); }, .72),
    roof: ground(256, '#57544f', (g, S) => { speck(g, S, S, 9000, .3); stains(g, S, S, 8, .15); }),
    prop: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05 }),
    lit: new T.MeshBasicMaterial({ vertexColors: true }),
    gloss: new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .45, envMapIntensity: 1.2 }),
  };
  const bag = {}; const put = (m, g) => (bag[m] ??= []).push(g);
  const paint = (g, c, shade) => { g = g.index ? g.toNonIndexed() : g; const k = new T.Color(c), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const f = shade ? shade(p.getY(i)) : 1; a[i * 3] = k.r * f; a[i * 3 + 1] = k.g * f; a[i * 3 + 2] = k.b * f; } g.setAttribute('color', new T.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.count * 2), 2)); return g; };
  // world-scaled box; uv in metres / (su,sv)
  function wbox(m, x0, y0, z0, x1, y1, z1, su, sv, c = 0xffffff, o = {}) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; const u0 = o.u || 0;
    for (let i = 0; i < uv.count; i++) { const U = uv.getX(i), W = uv.getY(i); if (Math.abs(n.getY(i)) > .5) uv.setXY(i, U * w / 4, W * d / 4); else uv.setXY(i, u0 + U * Math.max(1, Math.round((Math.abs(n.getX(i)) > .5 ? d : w) / (su / 4))) / 4 * (o.exact ? 0 : 1) + (o.exact ? U * (Math.abs(n.getX(i)) > .5 ? d : w) / su : 0), W * h / sv); }
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(m, paint(g, c, o.shade));
  }
  const pbox = (c, x0, y0, z0, x1, y1, z1, solid = true, m = 'prop', o) => { put(m, paint(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c)); if (solid) col.add(x0, y0, z0, x1, y1, z1, o); };
  const add = (c, g, m = 'prop') => put(m, paint(g, c));
  const cyl = (c, x, y0, y1, z, r, r2 = r, n = 10, m = 'prop') => add(c, new T.CylinderGeometry(r2, r, y1 - y0, n).translate(x, (y0 + y1) / 2, z), m);
  const signs = [];
  // ---------- ground ----------
  const plane = (m, x0, z0, x1, z1, y, s, c = 0xffffff) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); put(m, paint(g, c)); };
  plane('asphalt', -130, -130, 130, 130, 0, 9);
  const curb = (x0, z0, x1, z1) => { plane('walk', x0, z0, x1, z1, .16, 8); pbox(0x8b8780, x0, 0, z0, x1, .155, z1, false); col.add(x0, 0, z0, x1, .16, z1, { walk: 1 }); };
  const B = [[-HALF - 6, -45.5], [-34.5, 34.5], [45.5, HALF + 6]];
  for (const [x0, x1] of B) for (const [z0, z1] of B) curb(x0, z0, x1, z1);
  plane('paver', -31, -31, 31, 31, .175, 8);
  // lane paint
  const mark = (c, x0, z0, x1, z1) => plane('prop', x0, z0, x1, z1, .012, 1, c);
  for (const s of [-40, 40]) for (let a = -96; a < 96; a += 6) { if (Math.abs(Math.abs(a + 1.5) - 40) < 9) continue; mark(0xb9b6ac, s - .07, a, s + .07, a + 3); mark(0xb9b6ac, a, s - .07, a + 3, s + .07); }
  for (const x of [-40, 40]) for (const z of [-40, 40]) for (const s of [-1, 1]) for (let k = -5; k <= 5; k += 1.1) { mark(0xc9c7be, x + k - .28, z + s * 7.6 - 1.3, x + k + .28, z + s * 7.6 + 1.3); mark(0xc9c7be, x + s * 7.6 - 1.3, z + k - .28, x + s * 7.6 + 1.3, z + k + .28); }
  for (const x of [37.1, 38.5]) { mark(0x77777a, x - .09, -104, x + .09, 104); mark(0x1f1f22, x + .09, -104, x + .15, 104); } // streetcar rails on Walnut
  // ---------- buildings ----------
  const grime = y => .55 + .45 * Math.min(1, Math.max(0, (y - 5) / 9));
  function building(m, x0, z0, x1, z1, h, o = {}) {
    const b = 5, t = o.tint || 0xffffff; wbox('shop', x0, .1, z0, x1, b, z1, 12, 5, o.shop || 0xffffff, { exact: 1, u: R() * 3 | 0 });
    pbox(o.trim || 0x8d8371, x0 - .25, b - .1, z0 - .25, x1 + .25, b + .45, z1 + .25, false);
    wbox(m, x0, b + .4, z0, x1, h, z1, 12, 14, t, { shade: grime }); plane('roof', x0, z0, x1, z1, h + .02, 6);
    const cr = o.trim || 0x8d8371; for (const [a, c, d, e] of [[x0 - .35, z0 - .35, x1 + .35, z0 + .3], [x0 - .35, z1 - .3, x1 + .35, z1 + .35], [x0 - .35, z0 - .35, x0 + .3, z1 + .35], [x1 - .3, z0 - .35, x1 + .35, z1 + .35]]) pbox(cr, a, h - .7, c, d, h + .9, e, false);
    for (let i = 0; i < 3; i++) { const w = RR(1.5, 4), x = RR(x0 + 3, Math.max(x0 + 3.1, x1 - 3 - w)), z = RR(z0 + 3, Math.max(z0 + 3.1, z1 - 3 - w)); pbox(0x8a8d8e, x, h, z, x + w, h + RR(1.2, 2.6), z + w * .8); }
    col.add(x0, 0, z0, x1, h + .02, z1); for (const [a, c, d, e] of [[x0 - .35, z0 - .35, x1 + .35, z0 + .3], [x0 - .35, z1 - .3, x1 + .35, z1 + .35], [x0 - .35, z0 - .35, x0 + .3, z1 + .35], [x1 - .3, z0 - .35, x1 + .35, z1 + .35]]) col.add(a, h - .7, c, d, h + .9, e); if (h < 44 && !o.noRoof) roofs.push([x0, z0, x1, z1, h + .02]); ao(x0, z0, x1, z1);
    if (o.awn) for (const [side, c] of o.awn) awning(side, c, x0, z0, x1, z1);
  }
  const roofs = []; const AO = []; function ao(x0, z0, x1, z1, y = .18, w = 1.6, a = .5) { AO.push([x0, z0, x1, z1, y, w, a]); }
  function awning(side, c, x0, z0, x1, z1) { const L = side === 'n' || side === 's' ? x1 - x0 : z1 - z0; for (let k = 2; k + 3.4 < L; k += 4.1) { const g = new T.BufferGeometry(), q = [0, 3.7, 0, 3.2, 3.7, 0, 3.2, 3.0, 1.5, 0, 3.0, 1.5, 0, 2.75, 1.5, 3.2, 2.75, 1.5], ix = [0, 2, 1, 0, 3, 2, 3, 5, 2, 3, 4, 5, 0, 1, 2, 0, 2, 3]; g.setAttribute('position', new T.Float32BufferAttribute(ix.flatMap(i => q.slice(i * 3, i * 3 + 3)), 3)); g.computeVertexNormals(); if (side === 's') g.translate(x0 + k, 0, z1); if (side === 'n') g.rotateY(Math.PI).translate(x1 - k, 0, z0); if (side === 'e') g.rotateY(Math.PI / 2).translate(x1, 0, z1 - k); if (side === 'w') g.rotateY(-Math.PI / 2).translate(x0, 0, z0 + k); add(c, g); } }
  const E = 101;
  // North side of the square: glass bank tower on a podium
  col.add(7, 0, -30, 28, 98, -15); building('glass', 2, -31, 31, -13, 15, { noRoof: 1, trim: 0x39444b, awn: [['s', 0x26465c]] }); wbox('glass', 7, 15, -30, 28, 96, -15, 12, 14, 0xffffff, { shade: () => 1 }); pbox(0x39444b, 6.6, 96, -30.4, 28.4, 98, -14.6, false);
  // West across Vine: department store with the big video board
  building('lime', -E, -34, -49, 4, 21, { awn: [['e', 0x7a1f23]] }); building('red', -E, 9, -49, 34, 17, { awn: [['e', 0x20462f]] });
  // Southwest: art-deco setback tower
  building('deco', -E, 49, -49, E, 34, { noRoof: 1, trim: 0x7a6242 }); for (const [i, h0, h1] of [[6, 34, 92], [11, 92, 128], [16, 128, 150]]) { col.add(-E + i, h0, 49 + i, -49 - i, h1, E - i); wbox('deco', -E + i, h0, 49 + i, -49 - i, h1, E - i, 12, 14, 0xffffff, { shade: () => 1 }); pbox(0x7a6242, -E + i - .4, h1 - .6, 49 + i - .4, -49 - i + .4, h1 + 1, E - i + .4, false); }
  // South across Fifth: hotel (low, so the square stays in the sun) with an alley through it
  building('conc', -34, 49, -3, 74, 18, { trim: 0x77736b, awn: [['n', 0x29435e]] }); building('red', 3, 49, 34, 72, 15, { awn: [['n', 0x7a3a1c]] }); building('lime', -34, 80, 34, E, 19);
  // Southeast, East, Northeast, North, Northwest
  building('conc', 49, 49, 74, 74, 19, { awn: [['n', 0x5a2230]] }); building('lime', 80, 49, E, E, 17); building('red', 49, 80, 74, E, 14);
  building('red', 49, -34, 72, -6, 19, { awn: [['w', 0x1f4a3d]] }); building('lime', 49, 0, 72, 34, 24, { tint: 0xf2e6d2, awn: [['w', 0x30406a]] }); building('glass', 78, -34, E, 34, 58, { trim: 0x2f393f });
  building('deco', 49, -E, E, -49, 42, { trim: 0x7a6242 }); building('red', -34, -72, -4, -49, 16, { awn: [['s', 0x8a5a1e]] }); building('conc', 2, -76, 34, -49, 33); building('lime', -34, -E, 34, -82, 38); building('glass', -E, -E, -49, -49, 70, { trim: 0x2f393f });
  // skyline beyond the playable blocks (visual only)
  const far = (m, x, z, w, d, h, c = 0xffffff) => wbox(m, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, 12, 14, c, { shade: () => 1 });
  far('glass', 190, 190, 44, 34, 150); far('conc', 60, 180, 40, 30, 70); far('deco', -20, 185, 34, 30, 95); far('lime', 180, 70, 34, 40, 85); far('conc', 185, -40, 36, 44, 110); far('red', 170, -140, 40, 40, 60); far('lime', 30, -175, 46, 34, 75); far('conc', -80, -180, 40, 40, 100); far('glass', -185, -60, 36, 40, 120); far('lime', -180, 40, 34, 44, 64); far('conc', -170, 170, 44, 44, 88);
  { // the rest of the basin, seen from the air: low blocks, the river, a suspension bridge and the hills
    plane('walk', -1100, -1100, 1100, 1100, -.12, 14, 0x8c8a83); plane('gloss', -1100, 250, 1100, 372, -.06, 40, 0x35525c); plane('prop', -1100, 372, 1100, 1100, -.05, 40, 0x55613f);
    for (let x = -330; x <= 330; x += 50) for (let z = -330; z <= 235; z += 50) { if (Math.abs(x) < 150 && Math.abs(z) < 150) continue; if (R() < .1) { plane('prop', x - 18, z - 18, x + 18, z + 18, -.04, 10, 0x56663e); continue; } for (const s of [-1, 1]) { const w = RR(13, 18), h = RR(8, 26) * (Math.hypot(x, z) < 240 ? 1.5 : 1); far(['red', 'lime', 'conc', 'red'][R() * 4 | 0], x + s * 10, z + RR(-3, 3), w, RR(24, 36), h); } }
    for (const z of [272, 350]) { for (const s of [-1, 1]) pbox(0x9a8a72, 40 + s * 7 - 2, 0, z - 3, 40 + s * 7 + 2, 42, z + 3, false); pbox(0x9a8a72, 31, 36, z - 3, 49, 43, z + 3, false); } pbox(0x3f6f9a, 34, 11, 225, 46, 12.4, 400, false); for (const s of [-1, 1]) for (let k = -10; k <= 10; k++) { const z = 311 + k * 8.6, y = 13 + Math.pow(Math.min(1, Math.abs(k) / 4.5), 2) * 27 * (Math.abs(k) > 4.5 ? Math.max(0, 1 - (Math.abs(k) - 4.5) / 5.5) : 1); pbox(0x3f6f9a, 40 + s * 6 - .15, 12, z - .15, 40 + s * 6 + .15, y, z + .15, false); }
    for (let i = 0; i < 16; i++) add(0x5c6a44, new T.SphereGeometry(70, 10, 6).scale(1.5, RR(.3, .5), 1).translate(-560 + i * 75, -6, 540 + (i % 3) * 30)); }
  { const tg = new T.TorusGeometry(15, .8, 6, 24, Math.PI); for (const s of [.45, .75, 1.05]) add(0xdde3e6, tg.clone().scale(1, s * 1.5, 1).translate(190, 150, 180)); for (let k = -2; k <= 2; k++) cyl(0xdde3e6, 190 + k * 5.6, 150, 173 - Math.abs(k) * 3.4, 180, .7, .3, 6); } // tiara crown
  // ---------- street ends: barriers and fence ----------
  for (const s of [-40, 40]) for (const e of [-1, 1]) for (let k = -5.2; k < 5; k += 2.1) { const o = 95.6 * e; for (const ax of [0, 1]) { const J = (a, b, c, d) => ax ? [a, c, b, d] : [c, a, d, b]; const [x0, z0, x1, z1] = J(s + k, s + k + 2, Math.min(o, o + .5 * e), Math.max(o, o + .5 * e)); pbox(k % 4 < 0 ? 0xc9c4b9 : 0xd8672a, x0, 0, z0, x1, .95, z1); pbox(0x9a978f, x0 - .1, 0, z0 - .1, x1 + .1, .3, z1 + .1, false); } }
  for (const s of [-40, 40]) for (const e of [-1, 1]) { const o = 97.2 * e; col.add(s - 6, 0, o - .1, s + 6, 9, o + .1, { see: 1 }); col.add(o - .1, 0, s - 6, o + .1, 9, s + 6, { see: 1 }); }
  // ---------- the fountain ----------
  const FX = -8, FZ = 7, bronze = 0x5f7d68, gran = 0x8c7f77;
  const lathe = (c, pts, m = 'prop', n = 28) => add(c, new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n).translate(FX, 0, FZ), m);
  lathe(gran, [[6.2, .17], [6.2, .42], [5.9, .42], [5.9, .75], [5.75, .82], [5.2, .82], [5.1, .5], [5.1, .3]], 'prop', 40);
  lathe(gran, [[2.1, .3], [2.1, 1.1], [1.9, 1.25], [1.7, 1.3], [1.6, 2.1], [1.75, 2.25], [0, 2.25]]);
  lathe(bronze, [[1.45, 2.25], [1.4, 2.5], [1.05, 2.7], [.95, 3.5], [1.1, 3.7], [1.6, 3.85], [2.35, 4.25], [2.4, 4.35], [2.2, 4.32], [.6, 4.1], [.5, 4.4], [.42, 5.0], [.6, 5.15], [.55, 5.3], [0, 5.3]], 'gloss');
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), px = FX + c * 1.25, pz = FZ + s * 1.25; const seg = (r, h, y, ox = 0) => add(bronze, new T.CapsuleGeometry(r, h, 3, 7).translate(px + c * ox, y, pz + s * ox), 'gloss'); seg(.2, .5, 2.95); seg(.15, .3, 3.35, .06); add(bronze, new T.SphereGeometry(.13, 8, 6).translate(px + c * .05, 3.72, pz + s * .05), 'gloss'); add(bronze, new T.CapsuleGeometry(.09, .5, 2, 6).rotateX(.6 * s).rotateZ(-.6 * c).translate(px + c * .25, 2.7, pz + s * .25), 'gloss'); }
  { // the lady on top, arms outstretched
    const g = [new T.LatheGeometry([[.44, 5.3], [.36, 5.7], [.27, 6.2], [.22, 6.5], [.25, 6.75], [.27, 6.95], [.12, 7.1], [.08, 7.18]].map(p => new T.Vector2(...p)), 14), new T.SphereGeometry(.15, 10, 8).scale(.9, 1.15, 1).translate(0, 7.33, .02), new T.SphereGeometry(.1, 8, 6).translate(0, 7.42, -.12)];
    for (const s of [-1, 1]) { g.push(new T.CapsuleGeometry(.075, .55, 3, 7).rotateZ(s * 1.35).translate(s * .5, 6.9, .05), new T.CapsuleGeometry(.055, .5, 3, 7).rotateZ(s * 1.62).translate(s * 1.02, 6.96, .1)); }
    for (const a of g) add(bronze, a.translate(FX, 0, FZ), 'gloss');
  }
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2, x = FX + Math.cos(a) * 5.55, z = FZ + Math.sin(a) * 5.55; col.add(x - 1, 0, z - 1, x + 1, .8, z + 1); }
  col.add(FX - 4.6, 0, FZ - 4.6, FX + 4.6, .5, FZ + 4.6); col.add(FX - 2, 0, FZ - 2, FX + 2, 2.3, FZ + 2); col.add(FX - 1, 2.3, FZ - 1, FX + 1, 7.3, FZ + 1); ao(FX - 5.4, FZ - 5.4, FX + 5.4, FZ + 5.4, .182, 1.8, .4);
  const water = new T.MeshStandardMaterial({ color: 0x3e6f7c, roughness: .08, metalness: .2, transparent: true, opacity: .86, normalMap: null });
  scene.add(Object.assign(new T.Mesh(new T.CircleGeometry(5.15, 32).rotateX(-Math.PI / 2).translate(FX, .66, FZ), water)));
  // water sheets: streaked, scrolling
  const wt = tex(cv(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(235,246,255,${.12 + R() * .5})`; g.lineWidth = .6 + R() * 1.6; const x = R() * w, y = R() * h, l = 20 + R() * 70; for (const o of [0, -h]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x, y + o + l); g.stroke(); } } })); wt.repeat.set(5, 1);
  const wm = new T.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: .75 });
  const fall = (r0, y0, r1, y1, n = 24, x = 0, z = 0) => { const p = []; for (let i = 0; i <= 6; i++) { const t = i / 6; p.push(new T.Vector2(r0 + (r1 - r0) * Math.sqrt(t), y0 + (y1 - y0) * t)); } const m = new T.Mesh(new T.LatheGeometry(p, n).translate(FX + x, 0, FZ + z), wm); m.renderOrder = 3; scene.add(m); };
  fall(2.38, 4.33, 2.9, .68); fall(.02, 6.9, .22, 4.4, 8, 1.3, .1); fall(.02, 6.9, .22, 4.4, 8, -1.3, .1);
  // ---------- café pavilion (enterable, roof access) ----------
  {
    const x0 = -30, x1 = -14, z0 = -30, z1 = -18, h = 3.7, w = .3, c = 0xb9b0a0, dk = 0x2e3134; pbox(0x6d5a48, x0, .1, z0, x1, .2, z1, false); col.add(x0, 0, z0, x1, .2, z1, { walk: 1 });
    pbox(c, x0, .2, z0, x1, h, z0 + w); pbox(c, x0, .2, z0, x0 + w, h, z1); // solid back and west walls
    const seg = (a, b) => { pbox(c, a, .2, z1 - w, b, 1, z1); pbox(c, a, 3, z1 - w, b, h, z1); col.add(a, 1, z1 - w, b, 3, z1, { see: 1, mat: 2 }); for (let q = a; q <= b + .01; q += (b - a) / 2) pbox(dk, Math.min(q, b - .1), 1, z1 - w + .08, Math.min(q, b - .1) + .1, 3, z1 - .08, false); glass.push([a, 1, z1 - .15, b, 3, z1 - .15]); };
    pbox(0x8d8069, x0 + w, .2, z0 + w, x1 - w, h, z0 + w + .02, false, 'lit'); pbox(0x7d725e, x0 + w, .2, z0 + w, x0 + w + .02, h, z1 - w, false, 'lit'); pbox(0x6b6252, x0 + w, h - .04, z0 + w, x1 - w, h - .02, z1 - w, false, 'lit'); pbox(0x5d4732, x0 + w, .2, z0 + w, x1 - w, .215, z1 - w, false, 'lit'); pbox(0x2f5d50, x0 + w, 1.5, z0 + w + .02, x1 - w, 1.62, z0 + w + .03, false, 'lit');
    const glass = []; seg(x0 + w, -24); pbox(c, -24, 3, z1 - w, -21, h, z1); seg(-21, x1);
    pbox(c, x1 - w, .2, z0, x1, 1, -26); pbox(c, x1 - w, 3, z0, x1, h, z1); pbox(c, x1 - w, .2, -23.4, x1, 1, z1); col.add(x1 - w, 1, z0, x1, 3, -26, { see: 1, mat: 2 }); col.add(x1 - w, 1, -23.4, x1, 3, z1, { see: 1, mat: 2 }); glass.push([x1 - .15, 1, z0, x1 - .15, 3, -26], [x1 - .15, 1, -23.4, x1 - .15, 3, z1]); pbox(dk, x1 - w, 1, -26.1, x1, 3, -26, false); pbox(dk, x1 - w, 1, -23.4, x1, 3, -23.3, false); pbox(dk, x1 - w, 1, z1 - .3, x1, 3, z1, false);
    pbox(0x3a3d40, x0 - .5, h, z0 - .3, x1 + .5, h + .35, z1 + .9, true); plane('roof', x0 - .5, z0 - .3, x1 + .5, z1 + .9, h + .36, 6); for (const [a, b, d, e] of [[x0 - .5, z1 + .7, x1 + .5, z1 + .9], [x0 - .5, z0 - .3, x0 - .3, z1 + .9], [x0 - .5, z0 - .3, x1 + .5, z0 - .1]]) pbox(0x55595c, a, h + .35, b, d, h + 1.15, e);
    pbox(0x6a4a34, -28.8, .2, -28, -27.8, 1.25, -20.5, true, 'lit'); pbox(0xd8cfc0, -28.9, 1.25, -28.1, -27.7, 1.33, -20.4, false, 'gloss'); pbox(0x59402e, -29.68, .2, -28, -29.3, 2.6, -21, false, 'lit'); for (let i = 0; i < 14; i++) cyl([0xb5452c, 0xd9a441, 0x3f6b55, 0xdad3c4][i % 4], -29.2, 1.5 + (i % 2) * .6, 1.75 + (i % 2) * .6, -27.6 + i * .46, .07, .06, 6, 'lit');
    for (const [x, z] of [[-24, -27.5], [-19, -27.5], [-17.5, -21]]) { cyl(0x2b2b2d, x, .2, .95, z, .05); cyl(0x6e4a30, x, .95, 1.0, z, .55, .55, 14); col.add(x - .4, 0, z - .4, x + .4, 1, z + .4); for (const s of [-1, 1]) { pbox(0x35302b, x + s * .95 - .2, .2, z - .2, x + s * .95 + .2, .66, z + .2, false); pbox(0x35302b, x + s * 1.13 - .03, .66, z - .2, x + s * 1.13 + .03, 1.1, z + .2, false); } }
    for (let i = 0; i < 4; i++) add(0xffe2b0, new T.SphereGeometry(.13, 8, 6).translate(-26 + i * 3.4, 2.8, -24), 'lit');
    const gm = new T.MeshStandardMaterial({ color: 0x9fc0cc, roughness: .05, metalness: .4, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false }); const gg = glass.map(([a, b, d, e, f, k]) => { const g = new T.PlaneGeometry(Math.hypot(e - a, k - d), f - b); if (a === e) g.rotateY(Math.PI / 2); return g.translate((a + e) / 2, (b + f) / 2, (d + k) / 2); }); const m = new T.Mesh(mergeGeometries(gg), gm); m.renderOrder = 2; scene.add(m);
    // steps up the east side to the roof
    for (let i = 0; i < 10; i++) { const a = -18.6 - i * .8, y = (i + 1) * .405; pbox(0x7f7a72, x1 + .5, Math.max(0, y - .5), a - .8, x1 + 2, y, a); } pbox(0x4d5154, x1 + 2, 0, -26.6, x1 + 2.1, 1, -18.6, false); pbox(0x7f7a72, x1 + .5, 3.6, -29, x1 + 2, 4.05, -26.6);
    signs.push({ t: 'RIVER CITY COFFEE', x: -22, y: 3.42, z: z1 + .93, w: 7.5, h: .72, bg: '#26292b', fg: '#f1e3c4' }); ao(x0, z0, x1, z1);
  }
  // ---------- stage + video board ----------
  pbox(0x2d2f33, 15, 0, 16, 28, 1.05, 27); pbox(0x494c52, 14.9, 1.05, 15.9, 28.1, 1.12, 27.1, false); for (const [i, y] of [[0, .4], [1, .78]]) pbox(0x3b3e43, 13.4 + i * .8, 0, 19, 14.2 + i * .8, y, 24); ao(15, 16, 28, 27);
  for (const [x, z] of [[27.6, 16.4], [27.6, 26.6], [15.4, 26.6], [15.4, 16.4]]) { for (const s of [-.15, .15]) for (const q of [-.15, .15]) cyl(0xa9adb0, x + s, 1.05, 6.4, z + q, .03, .03, 5, 'gloss'); col.add(x - .22, 1, z - .22, x + .22, 6.4, z + .22, { see: 1 }); } for (const z of [16.4, 26.6]) pbox(0x8d9194, 15.2, 6.2, z - .18, 27.8, 6.6, z + .18, false); for (const x of [15.4, 27.6]) pbox(0x8d9194, x - .18, 6.2, 16.4, x + .18, 6.6, 26.6, false); pbox(0x23262b, 15, 6.6, 16, 28, 6.75, 27, false);
  for (const [x, z] of [[17.4, 25.4], [25.8, 25.4]]) { pbox(0x17181a, x - .5, 1.05, z - .45, x + .5, 2.9, z + .45); } pbox(0x5a4030, 20.6, 1.05, 23.6, 22.6, 2.05, 24.6); pbox(0x5a4030, 20.9, 2.05, 23.8, 21.9, 2.8, 24.5);
  pbox(0x1a1c1f, -49.3, 9, -26, -48.4, 18.4, -9, false); const board = cv(1024, 576, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0b1b3c'); q.addColorStop(.6, '#1c4b86'); q.addColorStop(1, '#d98a2b'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#081225'; for (let i = 0; i < 26; i++) { const x = i * 41, bh = 60 + (i * 97 % 150); g.fillRect(x, h - bh - 60, 36, bh + 60); } g.fillStyle = '#081225'; g.fillRect(0, h - 62, w, 62); g.textAlign = 'center'; g.fillStyle = '#eef4ff'; g.font = '900 150px "DIN Condensed","Avenir Next Condensed","Arial Narrow",sans-serif'; g.fillText('QUEEN CITY', w / 2, 200); g.fillStyle = '#ffc24a'; g.font = '900 190px "DIN Condensed","Avenir Next Condensed","Arial Narrow",sans-serif'; g.fillText('ROYALE', w / 2, 370); g.fillStyle = '#ffc24a'; g.fillRect(0, h - 50, w, 6); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); });
  { const m = new T.Mesh(new T.PlaneGeometry(16, 9).rotateY(Math.PI / 2).translate(-48.35, 13.7, -17.5), new T.MeshBasicMaterial({ map: tex(board, true, false), toneMapped: false, color: 0xd0d0d0 })); scene.add(m); }
  signs.push({ t: 'FOUNTAIN SQUARE', x: 0, y: 1.02, z: 30.62, w: 6.6, h: .8, bg: '#4a4038', fg: '#e9c879' }); pbox(0x4a4038, -3.6, .1, 30, 3.6, 1.5, 30.6); 
  signs.push({ t: 'THE VINE HOTEL', x: -18, y: 6.4, z: 48.7, w: 9, h: 1.1, bg: '#1d2733', fg: '#e8e2d2', ry: Math.PI }, { t: 'SEVEN HILLS BOOKS', x: 18, y: 6.3, z: 48.7, w: 9, h: 1, bg: '#5a2317', fg: '#f0dcb4', ry: Math.PI }, { t: 'QUEEN CITY CHILI', x: 48.7, y: 6.3, z: 17, w: 9, h: 1.1, bg: '#8a1c1c', fg: '#ffe9b8', ry: -Math.PI / 2 }, { t: 'PORKOPOLIS DELI', x: 48.7, y: 6.3, z: -20, w: 8.6, h: 1, bg: '#22402f', fg: '#f3e7c8', ry: -Math.PI / 2 }, { t: 'RHINE & SONS', x: -18, y: 6.3, z: -48.7, w: 8, h: 1, bg: '#2a2a2c', fg: '#e5c06a' });
  for (const s of signs) { const c = cv(512, Math.max(48, 512 * s.h / s.w | 0), (g, w, h) => { g.fillStyle = s.bg; g.fillRect(0, 0, w, h); g.strokeStyle = s.fg; g.globalAlpha = .5; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 1; g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = h * .66; g.font = `700 ${f}px Georgia,serif`; const m = g.measureText(s.t).width; if (m > w - 40) g.font = `700 ${f * (w - 40) / m}px Georgia,serif`; g.fillText(s.t, w / 2, h / 2 + 2); }); const m = new T.Mesh(new T.PlaneGeometry(s.w, s.h), new T.MeshStandardMaterial({ map: tex(c, true, false), roughness: .6 })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry || 0; m.translateZ(.03); scene.add(m); if (s.z !== 30.62 && s.y > 4) { const a = Math.abs(s.ry || 0) === Math.PI / 2; pbox(0x1f2022, s.x - (a ? -.0 : s.w / 2 + .1), s.y - s.h / 2 - .1, s.z - (a ? s.w / 2 + .1 : 0) + (s.ry === Math.PI ? .0 : a ? 0 : -.3), s.x + (a ? .3 : s.w / 2 + .1), s.y + s.h / 2 + .1, s.z + (a ? s.w / 2 + .1 : 0) + (s.ry === Math.PI ? .3 : 0), false); } }
  // ---------- street furniture ----------
  const trees = [], planter = (x, z, s = 1.1) => { pbox(0x77706a, x - s, .1, z - s, x + s, .72, z + s); pbox(0x3c2f24, x - s + .12, .72, z - s + .12, x + s - .12, .76, z + s - .12, false); trees.push([x, .7, z, RR(.85, 1.12)]); col.add(x - .16, .7, z - .16, x + .16, 4, z + .16); ao(x - s, z - s, x + s, z + s, .185, .7, .4); };
  for (const [x, z] of [[4, 24], [-18, 24], [-26, 14], [-26, -2], [8, -4], [17, -4], [26, -4], [8, 12]]) planter(x, z);
  const grate = (x, z) => { trees.push([x, .1, z, RR(.8, 1)]); cyl(0x37383a, x, .15, .19, z, .75, .75, 12); col.add(x - .16, 0, z - .16, x + .16, 4, z + .16); };
  for (const s of [-1, 1]) for (const a of [-24, -10, 10, 24, 58, 72, -58, -72]) { grate(s * 47.4, a); if (Math.abs(a) > 30) grate(a, s * 47.4); }
  const lamp = (x, z, dx, dz) => { cyl(0x23282a, x, .1, .7, z, .16, .1, 8); cyl(0x23282a, x, .7, 5.2, z, .06, .05, 7); for (const s of [-1, 1]) { pbox(0x23282a, x + (dx ? 0 : s * .55) - (dx ? .03 : .55), 5.0, z + (dx ? s * .55 : 0) - (dx ? .55 : .03), x + (dx ? 0 : s * .55) + (dx ? .03 : .55), 5.06, z + (dx ? s * .55 : 0) + (dx ? .55 : .03), false); add(0xfff0cf, new T.SphereGeometry(.2, 8, 6).translate(x + (dx ? 0 : s), 4.82, z + (dx ? s : 0))); } col.add(x - .12, 0, z - .12, x + .12, 5, z + .12, { see: 1 }); };
  for (const s of [-1, 1]) for (const a of [-28, -2, 28, 64, 84, -64, -84]) { lamp(s * 46.3, a, 1); lamp(a, s * 46.3, 0); if (Math.abs(a) < 30) { lamp(s * 33.6, a, 1); lamp(a, s * 33.6, 0); } }
  const signal = (x, z, sx, sz) => { cyl(0x2a2d2e, x, .1, 6.2, z, .11, .08, 8); col.add(x - .13, 0, z - .13, x + .13, 6, z + .13, { see: 1 }); pbox(0x2a2d2e, Math.min(x, x + sx * 5), 5.9, z - .05, Math.max(x, x + sx * 5), 6.02, z + .05, false); const px = x + sx * 4.4; pbox(0xc9a227, px - .19, 4.95, z - .16, px + .19, 6.05, z + .16, false); for (const [i, c] of [[0, 0xff4a3a], [1, 0x4a3b14], [2, 0x173a24]]) for (const s of [-1, 1]) add(c, new T.CylinderGeometry(.12, .12, .06, 10).rotateX(Math.PI / 2).translate(px, 5.83 - i * .33, z + s * .18)); };
  for (const x of [-1, 1]) for (const z of [-1, 1]) { signal(x * 34.9, z * 45.9, x, z); signal(x * 45.9, z * 34.9, -x, z); }
  const bench = (x, z, r) => { const w = r ? .28 : .95, d = r ? .95 : .28; pbox(0x7a5636, x - w, .5, z - d, x + w, .58, z + d, false); for (const s of [-.75, .75]) pbox(0x222426, x + (r ? -.22 : s) - .04, .15, z + (r ? s : -.22) - .04, x + (r ? .22 : s) + .04, .5, z + (r ? s : .22) + .04, false); col.add(x - w, 0, z - d, x + w, .58, z + d); };
  for (const [x, z, r] of [[-8, 15.6, 0], [-8, -1.6, 0], [.6, 7, 1], [-16.6, 7, 1], [-21, 20, 0], [12, -9.8, 0], [21, -9.8, 0], [-33, 10, 1], [33, 6, 1]]) bench(x, z, r);
  const bin = (x, z) => { cyl(0x2f4036, x, .15, 1.1, z, .3, .33, 10); cyl(0x1b1f1d, x, 1.1, 1.18, z, .35, .3, 10); col.add(x - .28, 0, z - .28, x + .28, 1.15, z + .28); }; for (const [x, z] of [[-33, 20], [33, -8], [12, 28], [-12, 28], [-46.6, 14], [46.8, -16], [16, 46.8], [-22, -46.6]]) bin(x, z);
  const hyd = (x, z) => { cyl(0xb5352a, x, .15, .75, z, .13, .11, 8); add(0xb5352a, new T.SphereGeometry(.13, 8, 6).translate(x, .77, z)); pbox(0xb5352a, x - .22, .5, z - .06, x + .22, .62, z + .06, false); col.add(x - .15, 0, z - .15, x + .15, .85, z + .15); }; hyd(33.7, 20); hyd(-46.2, -20); hyd(-20, 46.2); hyd(60, -46.3);
  for (let i = -4; i <= 4; i++) if (i) { cyl(0x5a5d5f, i * 3.4 + (i > 0 ? 2 : -2), .15, .95, 33.4, .11, .11, 8, 'gloss'); col.add(i * 3.4 + (i > 0 ? 2 : -2) - .1, 0, 33.3, i * 3.4 + (i > 0 ? 2 : -2) + .1, .95, 33.5); }
  const umb = (x, z, c) => { cyl(0xd9d6cf, x, .15, 2.7, z, .035, .03, 6); add(c, new T.ConeGeometry(1.5, .55, 8, 1, true).translate(x, 2.65, z)); add(c, new T.ConeGeometry(1.5, .55, 8, 1, true).scale(1, 1, -1).translate(x, 2.645, z)); cyl(0xd7d2c6, x, .85, .9, z, .5, .5, 12); for (const a of [0, 2.1, 4.2]) { const X = x + Math.cos(a) * .95, Z = z + Math.sin(a) * .95; pbox(0x3f4447, X - .19, .16, Z - .19, X + .19, .62, Z + .19, false); } col.add(x - .35, 0, z - .35, x + .35, .9, z + .35); }; for (const [x, z, c] of [[-27.5, -13.5, 0x2c5c8f], [-22.5, -12.5, 0xd99a2e], [-17.5, -13.5, 0x2c5c8f]]) umb(x, z, c);
  const crate = (x, z, y = .16, s = .62, r = 0) => { pbox([0x8a6b45, 0x7b5d3a, 0x967650][R() * 3 | 0], x - s, y, z - s, x + s, y + s * 2, z + s); for (const e of [-1, 1]) { pbox(0x5c4429, x - s - .03, y + (e > 0 ? s * 2 - .14 : 0), z - s - .03, x + s + .03, y + (e > 0 ? s * 2 + .01 : .14), z + s + .03, false); for (const q of [-1, 1]) pbox(0x5c4429, x + e * s - .07, y, z + q * s - .07, x + e * s + .07, y + s * 2, z + q * s + .07, false); } };
  for (const [x, z] of [[0, 57], [-1, 66.2], [0, 77], [77, 20], [76.5, 55], [75.5, 4], [-1, -60], [-60, 6.4], [-75, 6.6], [77, -16]]) { crate(x, z); if (R() < .6) crate(x + .1, z + .05, 1.4, .5); if (R() < .7) crate(x + (R() < .5 ? 1.35 : -1.35), z + .2); }
  const jersey = (x, z, r) => { const w = r ? .25 : 1.1, d = r ? 1.1 : .25; pbox(0xb8b3a8, x - w, 0, z - d, x + w, .95, z + d); pbox(0xa8a398, x - w - .12, 0, z - d - .12, x + w + .12, .28, z + d + .12, false); }; for (const [x, z, r] of [[-40, 14, 0], [-37.6, 14.2, 0], [40.5, -14, 0], [14, 40.4, 1], [14.2, 42.8, 1], [-14, -39.5, 1], [-14, -42, 1], [60, 38.5, 1], [-62, -40.5, 1]]) jersey(x, z, r);
  // ---------- vehicles (static cover in this build) ----------
  function car(x, z, rot, type, c) {
    const P = { sedan: { L: 4.6, h: .92, top: 1.44, cab: [-1.55, -1.0, .75, 1.55] }, suv: { L: 4.8, h: 1.08, top: 1.8, cab: [-2.2, -1.95, .8, 1.5] }, pickup: { L: 5.5, h: 1.08, top: 1.82, cab: [-.75, -.55, 1.0, 1.65] } }[type], W = 1.86, H = P.L / 2, g = [];
    const ext = (pts, w, col) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const e = new T.ExtrudeGeometry(s, { depth: w - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelOffset: -.06, bevelSegments: 2 }); e.translate(0, 0, -w / 2 + .06).rotateY(-Math.PI / 2); g.push(['gloss', col, e]); };
    const arch = (cx) => { const a = []; for (let i = 0; i <= 6; i++) { const t = Math.PI - i / 6 * Math.PI; a.push([cx + Math.cos(t) * .42, .3 + Math.sin(t) * .42]); } return a; }, wz = [-H + .88, H - .92];
    ext([[-H, .32], ...arch(wz[0]), ...arch(wz[1]), [H, .32], [H, .62], [H - .12, .74], [P.cab[3] + .1, P.h], [-H + .1, P.h], [-H, P.h - .15]], W, c);
    ext([[P.cab[0], P.h - .03], [P.cab[3], P.h - .03], [P.cab[2], P.top], [P.cab[1], P.top]], W - .22, 0x11171b); ext([[P.cab[1] - .06, P.top - .05], [P.cab[2] + .08, P.top - .05], [P.cab[2] - .1, P.top + .04], [P.cab[1] + .1, P.top + .04]], W - .24, c);
    for (const s of [-1, 1]) { for (const [a, b] of [[P.cab[3], P.cab[2]], [P.cab[0], P.cab[1]], [(P.cab[0] + P.cab[3]) / 2, (P.cab[1] + P.cab[2]) / 2 + .05]]) { const l = Math.hypot(b - a, P.top - P.h), q = new T.BoxGeometry(.05, l, .08).rotateX(Math.atan2(b - a, P.top - P.h)).translate(s * (W / 2 - .1), (P.h + P.top) / 2, (a + b) / 2); g.push(['gloss', c, q]); }
      for (const w of wz) { g.push(['prop', 0x141416, new T.CylinderGeometry(.35, .35, .24, 14).rotateZ(Math.PI / 2).translate(s * (W / 2 - .14), .35, w)]); g.push(['gloss', 0xa9adb1, new T.CylinderGeometry(.21, .21, .25, 8).rotateZ(Math.PI / 2).translate(s * (W / 2 - .135), .35, w)]); }
      g.push(['gloss', 0xf1efe6, new T.BoxGeometry(.42, .13, .06).translate(s * .62, .66, H - .01)]); g.push(['gloss', 0xa31a16, new T.BoxGeometry(.36, .16, .06).translate(s * .68, .76, -H + .01)]); g.push(['gloss', c, new T.BoxGeometry(.16, .12, .1).translate(s * (W / 2 + .03), P.h + .1, P.cab[3] - .35)]); g.push(['prop', 0x1a1b1d, new T.BoxGeometry(.015, .03, 1).translate(s * (W / 2 + .002), P.h - .16, -.1)]); }
    g.push(['prop', 0x17181a, new T.BoxGeometry(.9, .2, .06).translate(0, .64, H)], ['prop', 0x1c1d1f, new T.BoxGeometry(W - .1, .2, .12).translate(0, .36, H)], ['prop', 0x1c1d1f, new T.BoxGeometry(W - .1, .2, .12).translate(0, .36, -H)], ['prop', 0xe6e4da, new T.BoxGeometry(.4, .14, .03).translate(0, .52, -H - .04)]);
    if (type === 'pickup') g.push(['prop', 0x1d1e20, new T.BoxGeometry(W - .3, .04, 1.75).translate(0, P.h + .01, -H + 1.08)]);
    for (const [m, k, q] of g) add(k, q.rotateY(rot).translate(x, 0, z), m);
    const s = Math.abs(Math.sin(rot)) > .5, hx = s ? H : W / 2, hz = s ? W / 2 : H; col.add(x - hx, 0, z - hz, x + hx, P.h, z + hz, { mat: 1 }); const a = P.cab[0] + .1, b = P.cab[3] - .2, sg = s ? Math.sign(Math.sin(rot)) : Math.sign(Math.cos(rot)); const u = Math.min(a * sg, b * sg), v = Math.max(a * sg, b * sg); s ? col.add(x + u, P.h, z - .82, x + v, P.top, z + .82, { mat: 1 }) : col.add(x - .82, P.h, z + u, x + .82, P.top, z + v, { mat: 1 }); ao(x - hx + .2, z - hz + .2, x + hx - .2, z + hz - .2, .015, .8, .75, 1);
  }
  const PI = Math.PI, cc = [0x8f1f1c, 0x20344f, 0xc9cbcc, 0x1d1f22, 0x5f6a6e, 0xb8862c, 0xe3e1da, 0x2c4a3a];
  [[-44, -18, 0, 'sedan', 0], [-44, -11.5, 0, 'suv', 3], [-44, 24, 0, 'pickup', 1], [-36, -4, PI, 'sedan', 2], [-36, 22, PI, 'suv', 4], [44, 8, PI, 'sedan', 5], [44, 21, PI, 'suv', 6], [44, -22, PI, 'pickup', 0], [-20, 36, PI / 2, 'sedan', 6], [-13, 36, PI / 2, 'sedan', 1], [22, 36, PI / 2, 'suv', 7], [-24, 44, -PI / 2, 'pickup', 4], [26, 44, -PI / 2, 'sedan', 3], [8, -36, PI / 2, 'suv', 2], [-22, -44, -PI / 2, 'sedan', 7], [22, -44, -PI / 2, 'sedan', 0], [58, 44, -PI / 2, 'sedan', 2], [70, 36, PI / 2, 'suv', 3], [-60, 36, PI / 2, 'sedan', 5], [-72, 44, -PI / 2, 'suv', 1], [-44, 66, 0, 'sedan', 6], [44, 70, PI, 'sedan', 4], [-36, -66, PI, 'pickup', 7], [44, -64, PI, 'sedan', 1], [64, -44, -PI / 2, 'suv', 5], [-66, -36, PI / 2, 'sedan', 3]].forEach(([x, z, r, t, c]) => car(x, z, r, t, cc[c]));
  // ---------- merge ----------
  const casters = new Set(['lime', 'red', 'deco', 'glass', 'conc', 'shop', 'prop', 'gloss']);
  for (const k in bag) { const m = new T.Mesh(mergeGeometries(bag[k].map(g => { const o = new T.BufferGeometry(); g = g.index ? g.toNonIndexed() : g; for (const a of ['position', 'normal', 'uv', 'color']) o.setAttribute(a, g.attributes[a]); return o; })), MAT[k]); m.castShadow = casters.has(k); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = k; scene.add(m); }
  { // soft contact shading around bases
    const p = [], c = [], q = (a, b, d, e, A, B2, C, D) => { for (const [v, al] of [[a, A], [b, B2], [d, C], [a, A], [d, C], [e, D]]) { p.push(...v); c.push(0, 0, 0, al); } };
    for (const [x0, z0, x1, z1, y, w, a] of AO) { const I = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], O = [[x0 - w, y, z0 - w], [x1 + w, y, z0 - w], [x1 + w, y, z1 + w], [x0 - w, y, z1 + w]]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; q(I[i], I[n], O[n], O[i], a, a, 0, 0); } if (y < .05) q(I[0], I[1], I[2], I[3], a, a, a, a); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 1; scene.add(m);
  }
  { // trees: instanced trunks and leaf cards
    const lt = tex(cv(256, 256, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < 620; i++) { const a = R() * 7, r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 18 + R() * 26 + (128 - y) * .06; g.save(); g.translate(x, y); g.rotate(R() * 7); g.fillStyle = `hsl(${RR(62, 98)},${RR(28, 46)}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, 9, 4.4, 0, 0, 7); g.fill(); g.restore(); } }), true, false);
    const leaf = [], N = 11; for (let i = 0; i < N; i++) { const a = i * 2.4, r = i ? .95 : 0, y = 3.6 + (i % 4) * .55; const g = new T.PlaneGeometry(2.7, 2.5).rotateX((i % 3 - 1) * .5).rotateY(a).translate(Math.cos(a) * r, y, Math.sin(a) * r), n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < 4; k++) { const v = new T.Vector3(p.getX(k), p.getY(k) - 3.4, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y * .8 + .4, v.z); } leaf.push(g); }
    const lm = new T.MeshStandardMaterial({ map: lt, alphaTest: .45, side: T.DoubleSide, roughness: .9 }), LG = mergeGeometries(leaf), TG = mergeGeometries([new T.CylinderGeometry(.07, .14, 3.2, 7).translate(0, 1.6, 0), new T.CylinderGeometry(.03, .06, 1.5, 5).rotateZ(.5).translate(-.35, 3.5, 0), new T.CylinderGeometry(.03, .06, 1.5, 5).rotateZ(-.55).rotateY(1).translate(.25, 3.5, -.2)]);
    const a = new T.InstancedMesh(LG, lm, trees.length), b = new T.InstancedMesh(TG, new T.MeshStandardMaterial({ color: 0x4a3c30, roughness: .95 }), trees.length), o = new T.Object3D(); trees.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = R() * 6; o.scale.setScalar(s); o.updateMatrix(); a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); }); a.castShadow = b.castShadow = true; a.receiveShadow = true; a.frustumCulled = b.frustumCulled = false; scene.add(a, b);
  }
  col.build();
  return { col, roofs, fountain: { x: FX, z: FZ }, update(t) { wt.offset.y = (t * 1.1) % 1; },
    chests: [[-16.2, .2, -28.6, -PI / 2], [21, 1.12, 21, PI], [-26, 4.06, -24, 0], [0, .16, 70.5, 0], [75, .16, -10, PI / 2], [-70, .16, 6.4, PI], [-16, .16, -78, 0], [75.5, .16, 28, PI / 2]] };
}
export function buildSky(scene, renderer, sun) {
  const geo = new T.SphereGeometry(600, 24, 14), mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: sun.clone().normalize() } }, vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform vec3 s;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(vec3(.672,.624,.552),vec3(.36,.55,.78),smoothstep(0.,.35,y));c=mix(c,vec3(.13,.28,.55),smoothstep(.3,1.,y));float a=max(dot(d,s),0.);c+=vec3(1.,.72,.42)*(pow(a,8.)*.28+pow(a,900.)*14.);
    vec2 q=d.xz/(y+.18)*1.6;float f=n(q)*.5+n(q*2.1+3.)*.27+n(q*4.3)*.15+n(q*9.)*.08;c=mix(c,vec3(1.,.95,.88)*(.82+.25*a),smoothstep(.5,.78,f)*smoothstep(.02,.2,y)*.8);if(d.y<0.)c=mix(vec3(.672,.624,.552),vec3(.64,.60,.54),smoothstep(0.,-.4,d.y));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const sky = new T.Mesh(geo, mat); sky.frustumCulled = false; sky.renderOrder = -1; const pm = new T.PMREMGenerator(renderer), s2 = new T.Scene(); const m2 = new T.Mesh(new T.SphereGeometry(50, 24, 14), mat); s2.add(m2);
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, h = 8 + (i * 37 % 17), b = new T.Mesh(new T.BoxGeometry(9, h, 3), new T.MeshBasicMaterial({ color: [0x6d6256, 0x59626b, 0x7d6a55][i % 3] })); b.position.set(Math.cos(a) * 34, h / 2 - 4, Math.sin(a) * 34); b.lookAt(0, h / 2 - 4, 0); s2.add(b); }
  scene.environment = pm.fromScene(s2, .02).texture; scene.add(sky); return sky;
}
