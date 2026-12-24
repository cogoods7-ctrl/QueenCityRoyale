// Static collision: axis-aligned boxes, spatial hash for movement, slab test for rays, plus a ground-level nav grid for bots.
export class Collider {
  constructor(half) { this.b = []; this.half = half; this.cell = 8; this.n = Math.ceil(half * 2 / this.cell) + 2; this.grid = null; }
  add(x0, y0, z0, x1, y1, z1, o = {}) { const b = { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), see: !!o.see, walk: !!o.walk, mat: o.mat || 0 }; this.b.push(b); return b; }
  ci(v) { return Math.max(0, Math.min(this.n - 1, Math.floor((v + this.half) / this.cell) + 1)); }
  build() {
    this.grid = Array.from({ length: this.n * this.n }, () => []);
    for (const b of this.b) for (let i = this.ci(b.x0); i <= this.ci(b.x1); i++) for (let j = this.ci(b.z0); j <= this.ci(b.z1); j++) this.grid[j * this.n + i].push(b);
    this.nav();
  }
  near(x, z, r, out) { out.length = 0; const i0 = this.ci(x - r), i1 = this.ci(x + r), j0 = this.ci(z - r), j1 = this.ci(z + r); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of this.grid[j * this.n + i]) if (!out.includes(b)) out.push(b); return out; }
  // returns distance or Infinity; this.hit holds {nx,ny,nz,b}. sight=true ignores see-through boxes (glass, railings).
  ray(ox, oy, oz, dx, dy, dz, max, sight = false) {
    let best = max, hb = null, ax = 0, sg = 0; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    for (const b of this.b) {
      if (sight && b.see) continue;
      let t1 = (b.x0 - ox) * ix, t2 = (b.x1 - ox) * ix, lo = t1 < t2 ? t1 : t2, hi = t1 < t2 ? t2 : t1, a = 0; if (hi < 0 || lo > best) continue;
      t1 = (b.z0 - oz) * iz; t2 = (b.z1 - oz) * iz; let l = t1 < t2 ? t1 : t2, h = t1 < t2 ? t2 : t1; if (l > lo) { lo = l; a = 2; } if (h < hi) hi = h; if (lo > hi || hi < 0 || lo > best) continue;
      t1 = (b.y0 - oy) * iy; t2 = (b.y1 - oy) * iy; l = t1 < t2 ? t1 : t2; h = t1 < t2 ? t2 : t1; if (l > lo) { lo = l; a = 1; } if (h < hi) hi = h;
      if (lo > hi || lo <= 0 || lo >= best) continue; best = lo; hb = b; ax = a;
    }
    if (dy < 0) { const t = -oy * iy; if (t > 0 && t < best) { best = t; hb = GROUND; ax = 1; } }
    if (!hb) { this.hit = null; return Infinity; }
    this.hit = { b: hb, nx: ax === 0 ? -Math.sign(dx) : 0, ny: ax === 1 ? -Math.sign(dy) : 0, nz: ax === 2 ? -Math.sign(dz) : 0 }; return best;
  }
  los(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; return this.ray(a.x, a.y, a.z, dx / d, dy / d, dz / d, d - .3, true) === Infinity; }
  floor(x, z, r, y) { let f = 0; for (const b of this.near(x, z, r, _n)) if (b.y1 <= y && b.y1 > f && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) f = b.y1; return f; }
  blocked(x, z, r, y0, y1) { for (const b of this.near(x, z, r, _n)) if (b.y0 < y1 && b.y1 > y0 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return b; return null; }
  // Slide a vertical cylinder (radius r, height h) through the world. o: {x,y,z,vx,vy,vz,ground}
  move(o, dt, r, h) {
    const STEP = .48, sp = Math.hypot(o.vx, o.vz) * dt, n = Math.max(1, Math.ceil(sp / .22)); o.wall = null;
    for (let s = 0; s < n; s++) {
      o.x += o.vx * dt / n; o.z += o.vz * dt / n; const st = o.ground ? STEP : .12;
      for (const b of this.near(o.x, o.z, r, _n)) {
        if (b.y1 <= o.y + st || b.y0 >= o.y + h) continue;
        const cx = Math.max(b.x0, Math.min(o.x, b.x1)), cz = Math.max(b.z0, Math.min(o.z, b.z1)); let dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue; o.wall = b;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; o.x += dx * k; o.z += dz * k; }
        else { const l = o.x - b.x0, rr = b.x1 - o.x, u = o.z - b.z0, w = b.z1 - o.z, m = Math.min(l, rr, u, w); if (m === l) o.x = b.x0 - r; else if (m === rr) o.x = b.x1 + r; else if (m === u) o.z = b.z0 - r; else o.z = b.z1 + r; }
      }
    }
    const H = this.half - r; o.x = Math.max(-H, Math.min(H, o.x)); o.z = Math.max(-H, Math.min(H, o.z));
    const f = this.floor(o.x, o.z, r * .7, o.y + (o.ground ? STEP : .12) + .001); const was = o.ground;
    o.y += o.vy * dt;
    if (o.vy > 0) { const c = this.blocked(o.x, o.z, r * .7, o.y + h - .05, o.y + h + .05); if (c && c.y0 > o.y + 1) { o.vy = 0; o.y = c.y0 - h; } }
    o.landed = 0;
    if (o.y <= f || (was && o.vy <= 0 && o.y - f < STEP)) { if (!was) o.landed = -o.vy; o.y = f; o.vy = 0; o.ground = true; } else o.ground = false;
  }
  nav() {
    const C = this.nc = 1.25, N = this.nn = Math.floor(this.half * 2 / C); this.w = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -this.half + (i + .5) * C, z = -this.half + (j + .5) * C; if (this.blocked(x, z, .5, .5, 1.7) || i < 1 || j < 1 || i > N - 2 || j > N - 2) this.w[j * N + i] = 1; }
    // flood fill from the plaza so bots never target sealed pockets
    const st = [this.cellAt(0, 26)], ok = new Uint8Array(N * N); ok[st[0]] = 1;
    while (st.length) { const c = st.pop(); for (const d of [1, -1, N, -N]) { const k = c + d; if (k >= 0 && k < N * N && !ok[k] && !this.w[k]) { ok[k] = 1; st.push(k); } } }
    for (let k = 0; k < N * N; k++) if (!ok[k]) this.w[k] = 1;
  }
  cellAt(x, z) { const N = this.nn, f = v => Math.max(0, Math.min(N - 1, Math.floor((v + this.half) / this.nc))); return f(z) * N + f(x); }
  cx(c) { return -this.half + (c % this.nn + .5) * this.nc; } cz(c) { return -this.half + ((c / this.nn | 0) + .5) * this.nc; }
  open(x, z) { let c = this.cellAt(x, z); if (!this.w[c]) return c; const N = this.nn, i = c % N, j = c / N | 0; for (let r = 1; r < 14; r++) for (let a = -r; a <= r; a++) for (const [p, q] of [[a, r], [a, -r], [r, a], [-r, a]]) { const u = i + p, v = j + q; if (u > 0 && v > 0 && u < N && v < N && !this.w[v * N + u]) return v * N + u; } return -1; }
  clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .6); for (let i = 1; i < n; i++) if (this.w[this.cellAt(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false; return true; }
  path(x0, z0, x1, z1) {
    const N = this.nn, s = this.open(x0, z0), e = this.open(x1, z1); if (s < 0 || e < 0) return [];
    if (!this.g) { this.g = new Float32Array(N * N); this.from = new Int32Array(N * N); this.seen = new Uint32Array(N * N); this.gen = 0; }
    const gen = ++this.gen, g = this.g, from = this.from, seen = this.seen, ex = e % N, ez = e / N | 0, H = c => { const a = Math.abs(c % N - ex), b = Math.abs((c / N | 0) - ez); return (Math.max(a, b) + .414 * Math.min(a, b)) * 1.25; };
    const hk = [], hv = [], push = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const pop = () => { const r = hv[0], k = hk.pop(), v = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; } return r; };
    g[s] = 0; seen[s] = gen; from[s] = -1; push(H(s), s); let it = 0;
    while (hk.length && it++ < 30000) {
      const c = pop(); if (c === e) break;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const k = c + b * N + a; if (this.w[k] || (a && b && (this.w[c + a] || this.w[c + b * N]))) continue; const ng = g[c] + (a && b ? 1.414 : 1); if (seen[k] !== gen || ng < g[k] - 1e-4) { seen[k] = gen; g[k] = ng; from[k] = c; push(ng + H(k), k); } }
    }
    if (seen[e] !== gen) return []; const raw = []; for (let c = e; c >= 0; c = from[c]) raw.push(c); raw.reverse();
    const out = []; let i = 0; while (i < raw.length - 1) { let k = Math.min(raw.length - 1, i + 24); while (k > i + 1 && !this.clear(this.cx(raw[i]), this.cz(raw[i]), this.cx(raw[k]), this.cz(raw[k]))) k--; out.push({ x: this.cx(raw[k]), z: this.cz(raw[k]) }); i = k; } return out;
  }
}
const GROUND = { mat: 0, ground: true }, _n = [];
