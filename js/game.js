import * as T from 'three';
import { buildWorld, buildSky, HALF } from './world.js';
import { loadCharacter, Character } from './character.js';
import { Chest, Pickup, RAR } from './items.js';
import { FX } from './fx.js';
import { inp, opt, initInput, resetInput } from './input.js';
import * as au from './audio.js';

const $ = s => document.querySelector(s), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const TEST = new URLSearchParams(location.search).has('test');
const GUN = { name: 'Riverfront Carbine', dmg: 23, head: 1.7, rate: .118, mag: 30, reload: 2.1 };
const FIGHTERS = [['You', '#000000'], ['Ludlow', '#1d4c92'], ['Clifton', '#9c2430'], ['Mt. Adams', '#1f6b45'], ['Oakley', '#b56a1c'], ['Hyde', '#5d3490']];
const LEVEL = { chill: { err: .085, react: .75, dmg: .38, rate: 1.7 }, normal: { err: .056, react: .5, dmg: .52, rate: 1.35 }, sweaty: { err: .034, react: .28, dmg: .75, rate: 1.05 } };
const G = window.QCR = { mode: 'load', actors: [], chests: [], picks: [], time: 0, set: { level: 'normal', sens: 1, auto: false, sound: true, gfx: 'auto', fps: false } };
try { Object.assign(G.set, JSON.parse(localStorage.getItem('qcr') || '{}')); } catch { }
const save = () => { try { localStorage.setItem('qcr', JSON.stringify(G.set)); } catch { } };

// ---------------------------------------------------------------- renderer
const canvas = $('#c'), small = Math.min(screen.width, screen.height) < 500, low = () => G.set.gfx === 'low' || (G.set.gfx === 'auto' && small);
let R, scene, cam, sun, sky, fx, W, col; const SUN = new T.Vector3(.5, .72, .62).normalize(); let pr = 1, prMax = 1;
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(pr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.pm.uniforms.h.value = h * pr * .9; }
function applyGfx() { const l = low(); prMax = Math.min(devicePixelRatio || 1, l ? 1.4 : G.set.gfx === 'high' ? 2 : 1.6); pr = prMax; const e = l ? 30 : 42, c = sun.shadow.camera; c.left = c.bottom = -e; c.right = c.top = e; c.updateProjectionMatrix(); sun.shadow.mapSize.setScalar(l ? 1024 : 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } resize(); }
const LX = new T.Vector3(), LY = new T.Vector3(), LT = new T.Vector3();
function placeSun(x, z) { const c = sun.shadow.camera, tx = (c.right - c.left) / sun.shadow.mapSize.x; LT.set(x, 0, z); const a = Math.round(LT.dot(LX) / tx) * tx, b = Math.round(LT.dot(LY) / tx) * tx, d = LT.dot(SUN); sun.target.position.set(0, 0, 0).addScaledVector(LX, a).addScaledVector(LY, b).addScaledVector(SUN, d); sun.position.copy(sun.target.position).addScaledVector(SUN, 200); }

export async function boot() {
  try {
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  } catch { $('#loadmsg').textContent = 'This browser can’t run 3D graphics (WebGL is off or unsupported).'; return; }
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.info.autoReset = true;
  scene = new T.Scene(); scene.fog = new T.Fog(0xcbbda8, 55, 400); cam = new T.PerspectiveCamera(58, 1, .08, 900);
  sun = new T.DirectionalLight(0xffe2b8, 3.4); sun.castShadow = true; sun.shadow.bias = -.0007; sun.shadow.normalBias = .05; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; scene.add(sun, sun.target, new T.HemisphereLight(0xbcd3f0, 0x75675a, .85));
  LX.crossVectors(new T.Vector3(0, 1, 0), SUN).normalize(); LY.crossVectors(SUN, LX).normalize();
  const step = async (m, p) => { $('#loadmsg').textContent = m; $('#bar i').style.width = p + '%'; await new Promise(r => setTimeout(r, 20)); };
  await step('Building downtown', 20); W = buildWorld(scene); col = W.col; await step('Sunrise over the river', 55); sky = buildSky(scene, R, SUN); scene.environmentIntensity = .55; fx = new FX(scene);
  await step('Suiting up', 72); await loadCharacter('assets/highlander.glb');
  for (const [n, c] of FIGHTERS) { const ch = new Character(c); scene.add(ch.root); G.actors.push({ name: n, color: c, ch, bot: G.actors.length > 0 }); }
  applyGfx(); await step('Final checks', 90); makeMap(); reset(); placeSun(-4, 12); R.compile(scene, cam); G.mode = 'menu'; menuCam(0); R.render(scene, cam);
  initInput(canvas, () => pause(true)); bindUI(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(true); au.pause(document.hidden); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('#lost').hidden = false; });
  $('#load').hidden = true; $('#menu').hidden = false; last = performance.now(); if (!TEST) requestAnimationFrame(loop);
}

const timers = [], nums = [];
// ---------------------------------------------------------------- match state
function reset() {
  G.picks.forEach(p => p.remove()); G.chests.forEach(c => scene.remove(c.g)); G.picks = []; G.chests = W.chests.map(c => new Chest(scene, c)); G.time = 0; G.kills = 0; G.shots = 0; G.hits = 0; G.dealt = 0; timers.length = 0; for (const n of nums) n.t = 0; $('#feed').textContent = ''; $('#hitm').className = ''; $('#toast').className = ''; $('#dir')._t = 0;
  const sp = W.spawns.slice().sort(() => Math.random() - .5);
  G.actors.forEach((a, i) => { const [x, z] = i ? sp.filter(s => s !== G.sp0)[i - 1] : (G.sp0 = sp[0]);
    Object.assign(a, { x, y: .2, z, vx: 0, vy: 0, vz: 0, ground: true, yaw: Math.atan2(-x, -z), pitch: 0, face: Math.atan2(-x, -z), hp: 100, sh: 0, mag: GUN.mag, res: 60, rar: 0, shield: i ? 1 : 1, med: i ? 1 : 0, alive: true, deadT: 0, crouch: false, slide: 0, rel: -1, heal: null, healT: 0, cd: 0, bloom: 0, shotT: 9, hitT: 9, mantle: -1, hurtBy: null, flash: 0, aiming: false, fire: false, wx: 0, wz: 0, jump: false, sprint: false });
    if (i) a.ai = { t: rnd(0, .2), see: null, seeT: 0, mem: null, memT: 0, path: [], pi: 0, goal: null, str: 1, strT: 0, ex: 0, ey: 0, burst: 0, stuck: 0, lx: x, lz: z, scan: 0, calm: 0, next: 0, nstuck: 0, skip: new Set() }; a.ch.setHit(0); a.ch.root.visible = true; a.ch.root.position.set(a.x, a.y, a.z); a.ch.root.rotation.y = a.face; });
  G.me = G.actors[0]; V.dist = 3.1; V.rx = V.ry = 0; hud(true);
}
export function start() { reset(); G.mode = 'play'; resetInput(); inp.active = true; for (const i of ['#menu', '#end', '#pause']) $(i).hidden = true; $('#hud').hidden = false; $('#touch').hidden = false; au.unlock(); if (!inp.touch) inp.lock?.(); toast('Last one standing wins'); }
function pause(v) { if (v && G.mode === 'play') { G.mode = 'pause'; inp.active = false; resetInput(); $('#pause').hidden = false; try { document.exitPointerLock?.(); } catch { } } else if (!v && G.mode === 'pause') { G.mode = 'play'; inp.active = true; $('#pause').hidden = true; last = performance.now(); if (!inp.touch) inp.lock?.(); } }
function finish(win) {
  G.mode = 'end'; inp.active = false; resetInput(); try { document.exitPointerLock?.(); } catch { } const place = win ? 1 : G.actors.filter(a => a.alive).length + 1;
  $('#place').textContent = '#' + place; $('#endh').textContent = win ? 'The city is yours' : 'Eliminated' + (G.me.hurtBy ? ' by ' + G.me.hurtBy.name : ''); $('#end').classList.toggle('win', win);
  const acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, '0'); $('#stats').innerHTML = [['Eliminations', G.kills], ['Damage', Math.round(G.dealt)], ['Accuracy', acc + '%'], ['Time', m + ':' + s]].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join(''); $('#end').hidden = false; $('#hud').hidden = true; $('#touch').hidden = true; au.play(win ? 'win' : 'lose');
}
const eye = a => a.y + (a.slide > 0 ? .95 : a.crouch ? 1.2 : 1.58);
function pan(x, z) { const m = G.me, dx = x - V.p.x, dz = z - V.p.z, d = Math.hypot(dx, dz) || 1; return { v: 1 / (1 + d * d / 260), p: clamp((-dx * Math.cos(m.yaw) + dz * Math.sin(m.yaw)) / d, -1, 1) * Math.min(1, d / 6) * .8 }; }
const at = (k, a, v = 1) => { if (a === G.me) au.play(k, v); else { const q = pan(a.x, a.z); au.play(k, q.v * v, q.p); } };

// ---------------------------------------------------------------- shared movement
const H = 1.8, RAD = .36;
function moveActor(a, dt) {
  if (!a.alive) { a.deadT += dt; a.vx *= .9; a.vz *= .9; a.vy -= 17 * dt; col.move(a, dt, RAD, .6); a.ch.root.position.set(a.x, a.y, a.z); a.ch.update(pose(a), dt); if (a.deadT > 2.2 && a.ch.root.visible) { a.ch.root.visible = false; fx.poof(a.x, a.y, a.z); } return; }
  const c = a.crouch || a.slide > 0;
  if (a.mantle >= 0) { a.mantle += dt / .42; const t = Math.min(1, a.mantle), u = Math.min(1, t * 1.5), f = Math.max(0, t * 2 - 1); a.y = lerp(a.m0[1], a.m1[1], u * u * (3 - 2 * u)); a.x = lerp(a.m0[0], a.m1[0], f); a.z = lerp(a.m0[2], a.m1[2], f); a.vx = a.vz = a.vy = 0; if (t >= 1) { a.mantle = -1; a.ground = true; } }
  else {
    const l = Math.hypot(a.wx, a.wz); let sp = a.sprint && !a.aiming && !a.fire ? 6.9 : 4.7; if (a.aiming) sp = 3; if (c) sp = Math.min(sp, 2.5); if (a.heal) sp = Math.min(sp, 2.7);
    if (a.slide > 0) { a.slide -= dt; const k = Math.exp(-1.15 * dt); a.vx *= k; a.vz *= k; if (Math.hypot(a.vx, a.vz) < 3.2 || !a.ground && a.vy < -3) a.slide = 0; }
    else { const k = 1 - Math.exp(-(a.ground ? 11 : 2.6) * dt), m = Math.min(1, l) * sp / (l || 1); a.vx = lerp(a.vx, a.wx * m, k); a.vz = lerp(a.vz, a.wz * m, k); }
    if (a.jump && a.ground) { if (!tryMantle(a, true)) { a.vy = 6.4; a.ground = false; a.slide = 0; a.crouch = false; at('jump', a); } } else if (!a.ground && a.wall && a.vy < 4.5 && l > .3) tryMantle(a, false);
    if (a.mantle < 0) { a.vy -= 17 * dt; const y0 = a.y; col.move(a, dt, RAD, c ? 1.3 : H); if (a.landed > 3) { at('land', a, Math.min(1, a.landed / 9)); if (a.landed > 15) hurt(a, (a.landed - 15) * 7, null); } if (a.ground && Math.abs(a.y - y0) > .02) a.sy = (a.sy || 0) + (y0 - a.y); }
  }
  a.jump = false; a.sy = (a.sy || 0) * Math.exp(-14 * dt); if (Math.abs(a.sy) > .6) a.sy = 0;
  const v = Math.hypot(a.vx, a.vz), look = a.aiming || a.fire || a.shotT < .7 || a.heal || a.rel >= 0 && !a.sprint, tgt = look || v < .6 ? a.yaw : Math.atan2(a.vx, a.vz); if (look || v >= .6 || a.bot || Math.abs(wrap(a.yaw - a.face)) > 1.1) a.face += wrap(tgt - a.face) * (1 - Math.exp(-(look ? 22 : 11) * dt));
  a.ch.root.position.set(a.x, a.y + a.sy, a.z); a.ch.root.rotation.y = a.face; a.ch.update(pose(a), dt); if (a.ch.step && a.ground && !c) at('step', a, v / 7);
}
const P0 = {}; function pose(a) { const v = Math.hypot(a.vx, a.vz), s = Math.sin(a.face), c = Math.cos(a.face); return Object.assign(P0, { speed: a.slide > 0 ? 0 : v, mx: v > .2 ? (a.vx * c - a.vz * s) / v : 0, mz: v > .2 ? (a.vx * s + a.vz * c) / v : 1, crouch: a.crouch, slide: a.slide > 0, grounded: a.ground || a.mantle >= 0, vy: a.vy, aim: a.aiming || a.fire || a.shotT < .7, pitch: a.pitch, reload: a.rel, dead: a.alive ? 0 : a.deadT + .001, mantle: a.mantle, healing: !!a.heal }); }
function tryMantle(a, press) {
  const l = Math.hypot(a.wx, a.wz); let dx, dz; if (l > .3) { dx = a.wx / l; dz = a.wz / l; } else if (press) { dx = Math.sin(a.yaw); dz = Math.cos(a.yaw); } else return false;
  const b = col.blocked(a.x + dx * .55, a.z + dz * .55, .15, a.y + .55, a.y + 1.6); if (!b || b.see && b.mat) return false; const top = b.y1, h = top - a.y; if (h < .55 || h > (press ? 2.15 : 1.9)) return false;
  const nx = a.x + dx * .85, nz = a.z + dz * .85; if (col.blocked(nx, nz, RAD * .8, top + .06, top + H)) return false; a.m0 = [a.x, a.y, a.z]; a.m1 = [nx, top, nz]; a.mantle = 0; a.slide = 0; a.crouch = false; a.ground = false; a.rel = -1; at('jump', a); return true;
}

// ---------------------------------------------------------------- combat
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), mz = new T.Vector3();
function rayActor(o, d, max, self) { // nearest fighter along a ray: body capsule and head sphere taken from the live pose
  let best = max, hit = null, head = false;
  for (const b of G.actors) { if (b === self || !b.alive) continue; const cx = b.x - o.x, cz = b.z - o.z, f = cx * d.x + cz * d.z; if (f < -1 || cx * cx + cz * cz - f * f > 3) continue;
    const s = Math.sin(b.face), c = Math.cos(b.face), p = b.ch.p.head, hx = b.x + p.x * c + p.z * s, hy = b.y + p.y + .11, hz = b.z - p.x * s + p.z * c;
    const sph = (x, y, z, r) => { const a = x - o.x, e = y - o.y, g = z - o.z, t = a * d.x + e * d.y + g * d.z, q = a * a + e * e + g * g - t * t; return q < r * r && t > 0 ? t - Math.sqrt(r * r - q) : 1e9; };
    let t = sph(hx, hy, hz, .165); if (t < best) { best = t; hit = b; head = true; } const n = 6, y0 = b.y + .2, y1 = b.y + p.y - .16; for (let i = 0; i < n; i++) { const k = i / (n - 1), px = b.x + (hx - b.x) * k * .8, pz = b.z + (hz - b.z) * k * .8; t = sph(px, lerp(y0, y1, k), pz, lerp(.2, .29, k)); if (t < best - (head && hit === b ? -.0 : 0) && !(head && hit === b && t > best - .12)) { best = t; hit = b; head = false; } } }
  return { t: best, a: hit, head };
}
function dirOf(yaw, pitch, out) { const c = Math.cos(pitch); return out.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c); }
function shoot(a) {
  a.cd = GUN.rate * (a.bot ? LEVEL[G.set.level].rate : 1); a.mag--; a.shotT = 0; a.ch.s.recoil = 1; a.ch.muzzle(mz); fx.flash(mz); at('shot', a, a === G.me ? .8 : 1);
  const still = Math.hypot(a.vx, a.vz) < 1, sp = a.bot ? .012 : (a.aiming ? .0018 : .013) * (still ? .75 : 1.25) * (a.crouch ? .75 : 1) * (a.ground ? 1 : 2) + a.bloom * (a.aiming ? .004 : .016); const r = Math.sqrt(Math.random()) * sp, th = Math.random() * 6.283;
  dirOf(a.yaw + Math.cos(th) * r, a.pitch + Math.sin(th) * r, v1); if (a.bot) v2.set(a.x, eye(a) - .1, a.z); else { v2.copy(V.p); G.shots++; }
  if (!a.bot) { const skip = Math.max(0, (a.x - v2.x) * v1.x + (a.z - v2.z) * v1.z); v2.addScaledVector(v1, skip); const w = col.ray(v2.x, v2.y, v2.z, v1.x, v1.y, v1.z, 220), h = rayActor(v2, v1, Math.min(w, 220), a); v3.copy(v2).addScaledVector(v1, Math.min(h.t, w, 220) + .02); v2.set(a.x - Math.cos(a.yaw) * .2, eye(a) - .06, a.z + Math.sin(a.yaw) * .2); v1.copy(v3).sub(v2).normalize(); }
  const w = col.ray(v2.x, v2.y, v2.z, v1.x, v1.y, v1.z, 220), wh = col.hit, h = rayActor(v2, v1, Math.min(w, 220), a), t = Math.min(h.t, 220); v3.copy(v2).addScaledVector(v1, t); fx.tracer(mz, v3);
  if (h.a) { let d = GUN.dmg * RAR[a.rar].d * (h.head ? GUN.head : 1) * clamp(1.35 - t / 115, .55, 1) * (a.bot ? h.a.bot ? .3 : LEVEL[G.set.level].dmg : 1); fx.spark(v3.x, v3.y, v3.z, h.a.sh > 0); hurt(h.a, d, a, h.head); if (a === G.me) { G.hits++; marker(h.head, !h.a.alive); dmgNum(v3, d, h.head, h.a.sh > 0, h.a); au.play(h.a.alive ? h.head ? 'head' : 'hit' : 'kill'); } }
  else if (w < 220) { fx.impact(v3.x, v3.y, v3.z, wh, wh.b.mat); const q = pan(v3.x, v3.z); au.play('impact', q.v, q.p); if (a.bot && v3.distanceTo(v1.set(G.me.x, G.me.y + 1, G.me.z)) < 2) V.shake = .25; }
  a.bloom = Math.min(1, a.bloom + .13); if (a === G.me) { const k = a.aiming ? .62 : 1; V.ry += .0105 * k; V.rx += rnd(-.0042, .0042) * k; }
}
function hurt(a, d, by, head) {
  if (!a.alive || G.mode !== 'play' && G.mode !== 'end') return; const s = Math.min(a.sh, d); if (by === G.me) G.dealt += Math.min(d, a.sh + a.hp); a.sh -= s; a.hp -= d - s; a.hitT = 0; a.flash = 1; if (by) { a.hurtBy = by; if (a.ai && !a.ai.see) { a.ai.mem = { x: by.x, z: by.z, a: by }; a.ai.memT = 6; } }
  if (a.heal && d > 1) a.heal = null; if (a === G.me) { au.play('hurt'); V.shake = Math.min(1, V.shake + .5); if (by) hitDir(by); navigator.vibrate?.(20); }
  if (a.hp <= 0) { a.hp = 0; a.alive = false; a.deadT = 0; a.fire = a.aiming = false; a.vx *= .3; a.vz *= .3; a.wx = a.wz = 0; if (a.mantle >= 0) a.mantle = -1; if (by === G.me) G.kills++; feed(by, a, head); const P = (k, o) => { const t = Math.random() * 6.28; G.picks.push(new Pickup(scene, k, a.x, a.y + .9, a.z, { vx: Math.cos(t) * 1.6, vz: Math.sin(t) * 1.6, ...o })); }; P('ammo', { n: 45 }); if (a.rar) P('gun', { rar: a.rar }); if (a.shield || a.bot) P('shield'); if (a.med) P('med');
    if (a === G.me) setTimeoutG(1.8, () => finish(false)); else if (G.me.alive && G.actors.filter(x => x.alive).length === 1) { toast('Winner'); setTimeoutG(1.6, () => finish(true)); } }
}
const setTimeoutG = (t, f) => timers.push({ t, f });
function weapon(a, dt) { a.cd -= dt; a.shotT += dt; a.hitT += dt; a.bloom = Math.max(0, a.bloom - dt * 1.6); if (a.flash > 0) { a.flash = Math.max(0, a.flash - dt * 6); a.ch.setHit(a.flash * .5); }
  if (!a.alive) return; if (a.heal) { a.healT -= dt; if (a.healT <= 0) { if (a.heal === 'shield') { a.sh = Math.min(100, a.sh + 50); a.shield--; } else { a.hp = 100; a.med--; } a.heal = null; at('heal', a); } if (a.fire && a === G.me) a.heal = null; }
  if (a.rel >= 0) { const o = a.rel; a.rel += dt / GUN.reload; if (o < .22 && a.rel >= .22) at('magout', a); if (o < .7 && a.rel >= .7) at('magin', a); if (a.rel >= 1) { const n = Math.min(GUN.mag - a.mag, a.res); a.mag += n; if (!a.bot) a.res -= n; a.rel = -1; } }
  if (a.fire && a.rel < 0 && !a.heal && a.mantle < 0 && a.cd <= 0) { if (a.mag > 0) { if (a.shotT > .7 && !a.aiming && a.ch.s.aim < .6) return; shoot(a); } else if (a.res > 0) a.rel = 0; else { a.cd = .3; if (a === G.me) { au.play('dry'); toast('Out of ammo. Find a chest.'); } } } if (a.mag === 0 && a.res > 0 && a.rel < 0 && !a.heal) a.rel = 0; }
function useHeal(a, k) { if (a.heal) { a.heal = null; return; } if (!a[k] || (k === 'shield' ? a.sh >= 100 : a.hp >= 100)) { if (a === G.me) toast(!a[k] ? (k === 'shield' ? 'No shield cells' : 'No med kits') : k === 'shield' ? 'Shield is full' : 'Health is full'); return; } a.heal = k; a.healT = a.healN = k === 'shield' ? 2 : 3.4; a.rel = -1; }
function openChest(c, a) { if (c.open) return; c.open = true; at('chest', a); const q = Math.random(), rar = q < .12 ? 4 : q < .36 ? 3 : q < .7 ? 2 : 1, f = c.g.rotation.y; [['gun', { rar }], ['ammo', { n: 60 }], ['shield', {}], [Math.random() < .5 ? 'med' : 'shield', {}]].forEach(([k, o], i) => { const t = f + (i - 1.5) * .55; G.picks.push(new Pickup(scene, k, c.x, c.y + .7, c.z, { vx: Math.sin(t) * 1.9, vz: Math.cos(t) * 1.9, vy: 3.6, ...o })); }); }
function loot(dt) { for (const c of G.chests) c.update(dt, G.time); for (let i = G.picks.length - 1; i >= 0; i--) { const p = G.picks[i]; p.update(dt, col, G.time); if (p.age < .7) continue; for (const a of G.actors) { if (!a.alive || Math.abs(a.x - p.x) > 1.1 || Math.abs(a.z - p.z) > 1.1 || Math.abs(a.y - p.y) > 1.5) continue; let ok = true, m = '';
      if (p.kind === 'gun') { if (p.rar > a.rar) { a.rar = p.rar; m = `${RAR[p.rar].n} ${GUN.name}`; } else ok = false; } else if (p.kind === 'ammo') { a.res = Math.min(240, a.res + p.n); m = `+${p.n} ammo`; } else if (p.kind === 'shield') { if (a.shield < 3) { a.shield++; m = 'Shield cell'; } else ok = false; } else if (a.med < 2) { a.med++; m = 'Med kit'; } else ok = false;
      if (ok) { if (a === G.me) { au.play('pick'); toast(m, p.kind === 'gun' ? RAR[p.rar].c : ''); } p.remove(); G.picks.splice(i, 1); break; } } } }

// ---------------------------------------------------------------- bots
let pathBudget = 0;
function goTo(a, x, z) { const I = a.ai; if (pathBudget <= 0 || G.time < (I.next || 0)) return false; pathBudget--; I.next = G.time + .35; I.path = col.path(a.x, a.z, x, z); I.pi = 0; I.goal = { x, z }; return I.path.length > 0; }
function bot(a, dt) {
  const I = a.ai, L = LEVEL[G.set.level], foes = G.actors; I.t -= dt; I.memT -= dt; I.calm += dt; a.jump = false;
  if (I.t <= 0) { I.t = .14 + Math.random() * .08; let best = null, bd = 75; v1.set(a.x, eye(a), a.z);
    for (const b of foes) { if (b === a || !b.alive) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > bd) continue; const off = Math.abs(wrap(Math.atan2(dx, dz) - a.yaw)); const heard = b.shotT < .3 && d < 45; if (off > 1.05 && d > 9 && !(a.hurtBy === b && a.hitT < 2) && !heard) continue; v2.set(b.x, eye(b), b.z); if (col.los(v1, v2)) { best = b; bd = d; } else if (heard && !I.mem) { I.mem = { x: b.x, z: b.z, a: b }; I.memT = 5; } }
    if (best) { if (I.see !== best) { I.seeT = 0; I.ex = rnd(-1, 1) * L.err * 2.2; I.ey = rnd(-.7, 1) * L.err * 1.2; } I.mem = { x: best.x, z: best.z, a: best }; I.memT = 7; I.calm = 0; } I.see = best; }
  if (I.memT <= 0) I.mem = null; a.wx = a.wz = 0; a.sprint = false; a.fire = false; a.aiming = false; let ty = a.yaw, tp = 0;
  const e = I.see && I.see.alive ? I.see : (I.see = null);
  const follow = (sp) => { while (I.pi < I.path.length && Math.hypot(I.path[I.pi].x - a.x, I.path[I.pi].z - a.z) < .75) I.pi++; const n = I.path[I.pi]; if (!n) return false; const dx = n.x - a.x, dz = n.z - a.z, d = Math.hypot(dx, dz); a.wx = dx / d; a.wz = dz / d; a.sprint = sp; return true; };
  if (e) { I.seeT += dt; const dx = e.x - a.x, dz = e.z - a.z, d = Math.hypot(dx, dz), head = eye(e) - .35; const k = Math.exp(-dt * 1.5); I.ex = I.ex * k + rnd(-1, 1) * L.err * Math.sqrt(dt) * 1.7; I.ey = I.ey * k + rnd(-1, 1) * L.err * Math.sqrt(dt) * .9; ty = Math.atan2(dx + e.vx * .06, dz + e.vz * .06) + I.ex; tp = Math.atan2(head - (eye(a) - .1), d) + I.ey;
    I.strT -= dt; if (I.strT <= 0) { I.strT = rnd(.5, 1.5); I.str = Math.random() < .5 ? -1 : 1; if (Math.random() < .15) I.str = 0; a.crouch = d > 14 && Math.random() < .3; if (Math.random() < .1 && d < 16) a.jump = true; }
    let mx = -dz / d * I.str, mzz = dx / d * I.str; const push = d > 26 ? .8 : d < 7 ? -.8 : 0; mx += dx / d * push; mzz += dz / d * push; const ml = Math.hypot(mx, mzz) || 1; mx /= ml; mzz /= ml; if ((mx || mzz) && col.w[col.cellAt(a.x + mx * 1.5, a.z + mzz * 1.5)]) { I.str *= -1; mx = mzz = 0; } a.wx = mx * .8; a.wz = mzz * .8;
    I.burst -= dt; if (I.seeT > L.react && a.rel < 0 && !a.heal) { if (I.burst < -rnd(.25, .8)) I.burst = d > 30 ? rnd(.25, .5) : rnd(.45, 1.1); a.aiming = d > 12; a.fire = I.burst > 0 && Math.abs(wrap(ty - a.yaw)) < .2; } else a.aiming = true; I.path = [];
  } else {
    a.crouch = false; if ((a.hp < 55 && a.med || a.sh < 50 && a.shield) && I.calm > 1.2 && !a.heal) useHeal(a, a.hp < 55 && a.med ? 'med' : 'shield'); if (a.mag < 12 && a.rel < 0 && I.calm > 1 && !a.heal) a.rel = 0;
    if (I.mem) { if (!I.goal || I.goal.k !== 'mem' || Math.hypot(I.goal.x - I.mem.x, I.goal.z - I.mem.z) > 6) { const { x, z } = I.mem; if (goTo(a, x, z)) I.goal.k = 'mem'; } if (!follow(Math.hypot(I.mem.x - a.x, I.mem.z - a.z) > 18)) { I.mem = null; I.goal = null; I.scan = 1.6; } }
    else if (I.scan > 0) { I.scan -= dt; ty = a.yaw + Math.sin(I.scan * 3) * 1.6; }
    else if (!follow(true)) { let g = null; const left = G.actors.filter(x => x.alive); if (a.rar < 2 || Math.random() < .3) { let bd = 90; for (const c of G.chests) if (!c.open && c.y < .5 && !I.skip.has(c)) { const d = Math.hypot(c.x - a.x, c.z - a.z) * rnd(.7, 1.3); if (d < bd) { bd = d; g = c; } } } if (!g) { const o = left.filter(x => x !== a)[Math.random() * (left.length - 1) | 0]; const s = left.length <= 3 ? 8 : 22; g = o ? { x: clamp(o.x + rnd(-s, s), -90, 90), z: clamp(o.z + rnd(-s, s), -90, 90) } : { x: 0, z: 20 }; } if (goTo(a, g.x, g.z)) { I.goal.k = 'go'; if (g.g) I.skip.add(g); } }
    for (const c of G.chests) if (!c.open && Math.hypot(c.x - a.x, c.z - a.z) < 2 && Math.abs(c.y - a.y) < 1.2) { openChest(c, a); I.scan = 1.2; I.path = []; }
    if (a.wx || a.wz) ty = Math.atan2(a.wx, a.wz) + Math.sin(G.time * 1.3 + a.x) * .25;
    I.stuck += dt; if (I.stuck > 1) { if ((a.wx || a.wz) && Math.hypot(a.x - I.lx, a.z - I.lz) < .8) { a.jump = true; I.path = []; I.goal = null; I.nstuck = (I.nstuck || 0) + 1; } I.lx = a.x; I.lz = a.z; I.stuck = 0; }
  }
  const s = 1 - Math.exp(-(e ? 9 : 6) * dt); a.yaw += wrap(ty - a.yaw) * s; a.pitch += (tp - a.pitch) * s;
}

// ---------------------------------------------------------------- player + camera
const V = { p: new T.Vector3(), rx: 0, ry: 0, dist: 3.1, side: .62, fov: 58, shake: 0, h: 1.62 };
function player(a, dt) {
  let sl = 1; a.target = null; const foe = aimFoe(a); G.cross = foe; if (inp.touch && foe) { sl = .55; const k = Math.min(1, dt * (a.aiming ? 5 : 3)); if (Math.abs(inp.lookX) + Math.abs(inp.lookY) > 0 || inp.mx || inp.my) { a.yaw += foe.dy * k; a.pitch += foe.dp * k * .7; } }
  const z = a.aiming ? .62 : 1; a.yaw -= inp.lookX * sl * z; a.pitch -= inp.lookY * sl * z; inp.lookX = inp.lookY = 0; const r = Math.min(1, dt * 16); a.yaw += V.rx * r; a.pitch += V.ry * r; V.rx -= V.rx * r; V.ry -= V.ry * r; a.pitch = clamp(a.pitch, -1.25, 1.2);
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw); let mx = inp.mx, my = inp.my; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } a.wx = s * my - c * mx; a.wz = c * my + s * mx; if (inp.sprint && a.crouch && a.slide <= 0) a.crouch = false;
  a.sprint = inp.sprint && my > .2 && !a.crouch; a.aiming = inp.aim && a.rel < 0 && !a.heal; if (a.aiming) a.sprint = false; if (inp.jump) { if (a.crouch && a.slide <= 0) a.crouch = false; else a.jump = true; } if (inp.crouch) { if (a.ground && Math.hypot(a.vx, a.vz) > 5.4 && a.slide <= 0) { const v = Math.hypot(a.vx, a.vz); a.vx *= 9 / v; a.vz *= 9 / v; a.slide = .85; a.crouch = false; at('slide', a); } else a.crouch = !a.crouch; }
  if (inp.reload && a.rel < 0 && a.mag < GUN.mag && a.res > 0) { a.rel = 0; a.heal = null; } if (inp.shield) useHeal(a, 'shield'); if (inp.med) useHeal(a, 'med'); let near = null; for (const q of G.chests) if (!q.open && Math.hypot(q.x - a.x, q.z - a.z) < 2.9 && Math.abs(q.y - a.y) < 1.4) near = q; G.near = near; if (inp.use && near) openChest(near, a);
  a.fire = inp.fire || (opt.auto && inp.touch && foe && foe.on); inp.jump = inp.crouch = inp.reload = inp.use = inp.shield = inp.med = false;
}
function aimFoe(a) { let best = null, bd = .075; for (const b of G.actors) { if (b === a || !b.alive) continue; const dx = b.x - V.p.x, dz = b.z - V.p.z, d = Math.hypot(dx, dz); if (d > 70 || d < 2) continue; const dy = wrap(Math.atan2(dx, dz) - a.yaw), y = b.y + b.ch.p.chest.y + .1, dp = Math.atan2(y - V.p.y, d) - a.pitch, w = Math.hypot(dy, dp * .7) - .35 / d; if (w < bd) { v1.copy(V.p); v2.set(b.x, y, b.z); if (!col.los(v1, v2)) continue; bd = w; best = { a: b, dy, dp, d, on: Math.abs(dy) < .32 / d && Math.abs(dp) < .6 / d }; } } return best; }
const q1 = new T.Vector3();
function camera(a, dt) {
  const k = 1 - Math.exp(-14 * dt), ad = a.aiming && a.alive; V.dist = lerp(V.dist, ad ? 1.55 : 3.1, k); V.side = lerp(V.side, ad ? .46 : .62, k); V.fov = lerp(V.fov, ad ? 40 : a.sprint ? 62 : 58, k * .7); V.h = lerp(V.h, !a.alive ? .8 : a.slide > 0 ? 1.0 : a.crouch ? 1.22 : 1.62, k * .7);
  dirOf(a.yaw, a.pitch, v1); const rx = -Math.cos(a.yaw), rz = Math.sin(a.yaw), py = a.y + (a.sy || 0) + V.h; let s = V.side; const w = col.ray(a.x, py, a.z, rx, 1e-6, rz, s + .25); if (w < s + .25) s = Math.max(.05, w - .25); q1.set(a.x + rx * s, py, a.z + rz * s);
  const n = [[0, 0], [.18, .12], [-.18, .12], [0, -.14]]; let d = V.dist; for (const [u, v] of n) { const t = col.ray(q1.x + rx * u, q1.y + v, q1.z + rz * u, -v1.x || 1e-6, -v1.y || 1e-6, -v1.z || 1e-6, V.dist + .2); if (t < d + .2) d = Math.max(.25, t - .2); } V.cd = V.cd === undefined ? d : d < V.cd ? d : lerp(V.cd, d, 1 - Math.exp(-7 * dt)); V.p.copy(q1).addScaledVector(v1, -V.cd); if (V.p.y < .25) V.p.y = .25;
  V.shake = Math.max(0, V.shake - dt * 3); const q = V.shake * V.shake * .03; cam.position.copy(V.p); cam.lookAt(q1.copy(V.p).add(v1)); cam.rotateX(rnd(-q, q)); cam.rotateY(rnd(-q, q)); if (Math.abs(cam.fov - V.fov) > .02) { cam.fov = V.fov; cam.updateProjectionMatrix(); } a.ch.root.visible = V.cd > .75 && (a.alive || a.deadT < 2.2);
}
function menuCam(t) { const a = G.actors[0]; G.actors.forEach((b, i) => { b.ch.root.visible = i < 1; }); a.ch.root.visible = true; a.ch.root.position.set(1.2, .175, 17); a.ch.root.rotation.y = -.35; const an = Math.sin(t * .16) * .09; cam.position.set(.7 + an * 5, 1.3, 20.8); cam.fov = 36; cam.updateProjectionMatrix(); cam.lookAt((innerWidth > innerHeight ? -.05 : 1) + an, 1.12, 17); }

// ---------------------------------------------------------------- HUD
const el = {}; const id = s => el[s] ??= document.getElementById(s); let mapC;
const put = (s, v) => { const e = id(s); if (e._v !== v) { e._v = v; e.textContent = v; } }, wid = (s, v) => { const e = id(s); v = Math.round(v * 100) / 100; if (e._w !== v) { e._w = v; e.style.transform = `scaleX(${v})`; } }, cls = (s, c, v) => { const e = id(s); if (e['_' + c] !== v) { e['_' + c] = v; e.classList.toggle(c, v); } };
function makeMap() { const S = 2.4; mapC = document.createElement('canvas'); mapC.width = mapC.height = HALF * 2 * S; const g = mapC.getContext('2d'); g.fillStyle = '#5a6068'; g.fillRect(0, 0, 999, 999); const r = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect((x0 + HALF) * S, (z0 + HALF) * S, (x1 - x0) * S, (z1 - z0) * S); }; for (const b of col.b) if (b.walk) r(b.x0, b.z0, b.x1, b.z1, '#8f918f'); r(-31, -31, 31, 31, '#b09a83'); for (const b of col.b) if (!b.walk && b.y1 > 2.4 && !b.see && b.x1 - b.x0 > 2) r(b.x0, b.z0, b.x1, b.z1, '#2b333d'); else if (b.mat === 1) r(b.x0, b.z0, b.x1, b.z1, '#434a52'); g.fillStyle = '#59a9c4'; g.beginPath(); g.arc((W.fountain.x + HALF) * S, (W.fountain.z + HALF) * S, 5.5 * S, 0, 7); g.fill(); mapC.S = S; }
let tick = 0; const PIPS = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'];
function hud(force) {
  const a = G.me; if (!a) return; wid('hp', a.hp / 100); wid('sh', a.sh / 100); put('hpn', Math.ceil(a.hp)); put('shn', Math.ceil(a.sh)); put('mag', a.mag); put('res', a.res); put('ns', a.shield); put('nm', a.med); put('alive', G.actors.filter(x => x.alive).length); put('kills', G.kills); cls('ammo', 'low', a.mag <= 8); if (id('gunn')._r !== a.rar) { id('gunn')._r = a.rar; put('gunn', RAR[a.rar].n + ' ' + GUN.name); id('ammo').style.setProperty('--r', RAR[a.rar].c); }
  const busy = a.heal ? 1 - a.healT / a.healN : a.rel >= 0 ? a.rel : -1; cls('busy', 'on', busy >= 0); if (busy >= 0) { wid('busyb', busy); put('busyt', a.heal ? a.heal === 'shield' ? 'Charging shield' : 'Patching up' : 'Reloading'); } cls('use', 'on', !!G.near && a.alive); cls('cross', 'foe', !!(G.cross && G.cross.on)); cls('cross', 'hide', !a.alive); const gap = Math.round((a.aiming ? 5 : 10) + a.bloom * 12 + Math.hypot(a.vx, a.vz) * (a.aiming ? .4 : 1.1)); if (id('cross')._g !== gap) { id('cross')._g = gap; id('cross').style.setProperty('--g', gap + 'px'); }
  id('vig').style.opacity = clamp(1 - a.hitT * 1.8, 0, 1) * .75 + (a.hp < 35 && a.alive ? .25 + Math.sin(G.time * 5) * .08 : 0);
  if (tick++ % 3 === 0 || force) { const m = id('map'), g = m.getContext('2d'), S = mapC.S, n = m.width, z = 1.15; g.save(); g.clearRect(0, 0, n, n); g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 7); g.clip(); g.fillStyle = '#23282f'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.rotate(a.yaw - Math.PI); g.scale(z, z); g.drawImage(mapC, -(a.x + HALF) * S, -(a.z + HALF) * S); const dot = (x, y, c, r) => { g.fillStyle = c; g.beginPath(); g.arc((x - a.x) * S, (y - a.z) * S, r, 0, 7); g.fill(); }; for (const c of G.chests) if (!c.open) dot(c.x, c.z, '#ffc24a', 4); for (const b of G.actors) if (b !== a && b.alive && (b.shotT < 1.2 || (G.cross && G.cross.a === b))) dot(b.x, b.z, '#ff4b3e', 5); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(n / 2, n / 2 - 9); g.lineTo(n / 2 + 6, n / 2 + 7); g.lineTo(n / 2, n / 2 + 3); g.lineTo(n / 2 - 6, n / 2 + 7); g.fill(); put('compass', PIPS[((Math.round(wrap(a.yaw - Math.PI) / (Math.PI / 4)) % 8) + 8) % 8]); }
}
function toast(t, c = '') { const e = id('toast'); e.textContent = t; e.style.color = c; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function feed(by, a, head) { const d = document.createElement('div'); d.className = by === G.me || a === G.me ? 'me' : ''; const s = (x) => { const b = document.createElement('b'); b.textContent = x.name; return b; }; if (by) d.append(s(by), head ? ' headshot ' : ' eliminated ', s(a)); else d.append(s(a), ' fell'); id('feed').prepend(d); while (id('feed').children.length > 4) id('feed').lastChild.remove(); setTimeout(() => d.remove(), 6000); if (by === G.me) toast('Eliminated ' + a.name); }
function marker(head, kill) { const m = id('hitm'); m.className = kill ? 'kill' : head ? 'head' : ''; void m.offsetWidth; m.classList.add('go'); }
let ni = 0; function dmgNum(p, d, head, sh, who) { if (!nums.length) for (let i = 0; i < 8; i++) { const e = document.createElement('div'); e.className = 'num'; id('nums').append(e); nums.push({ e, t: 0, p: new T.Vector3() }); } let n = nums.find(n => n.t > .1 && n.who === who); if (n) d += n.d; else n = nums[ni = (ni + 1) % 8]; n.who = who; n.d = d; n.t = .7; n.p.copy(p); n.p.y += .25; n.ox = rnd(-14, 14); n.e.textContent = Math.round(d); n.e.style.color = head ? '#ffd23f' : sh ? '#7ccbff' : '#fff'; }
function numsUp(dt) { for (const n of nums) { if (n.t <= 0) { if (n.e.style.opacity !== '0') n.e.style.opacity = '0'; continue; } n.t -= dt; v1.copy(n.p).project(cam); n.e.style.opacity = v1.z < 1 ? Math.min(1, n.t * 4) : 0; n.e.style.transform = `translate(${(v1.x * .5 + .5) * innerWidth + n.ox}px,${(-v1.y * .5 + .5) * innerHeight - (.7 - n.t) * 60}px) translate(-50%,-50%)`; } }
function hitDir(by) { const e = id('dir'); e._a = by; e._t = 1.2; }
function dirUp(dt) { const e = id('dir'); if (!(e._t > 0)) { if (e.style.opacity !== '0') e.style.opacity = '0'; return; } e._t -= dt; const a = G.me, b = Math.atan2(e._a.x - a.x, e._a.z - a.z); e.style.opacity = Math.min(1, e._t * 2); e.style.transform = `rotate(${-wrap(b - a.yaw)}rad)`; }
function bindUI() {
  const S = G.set, click = (s, f) => { $(s).addEventListener('click', () => { au.unlock(); au.play('ui'); f(); }); }; const sync = () => { opt.sens = S.sens; opt.auto = S.auto; au.setOn(S.sound); document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', String(S[b.dataset.set]) === b.dataset.v)); document.querySelectorAll('.sens').forEach(e => e.value = S.sens); id('fps').hidden = !S.fps; save(); };
  click('#play', start); click('#again', start); click('#resume', () => pause(false)); const home = () => { G.mode = 'menu'; inp.active = false; reset(); placeSun(-4, 12); for (const i of ['#end', '#pause', '#hud', '#touch']) $(i).hidden = true; $('#menu').hidden = false; }; click('#quit', home); click('#home', home); click('#optb', () => $('#opts').hidden = false); click('#optp', () => $('#opts').hidden = false); click('#optx', () => $('#opts').hidden = true);
  $('#pauseb').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); pause(true); }, { passive: false }); $('#pauseb').addEventListener('mousedown', e => { e.stopPropagation(); pause(true); });
  document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.v; S[b.dataset.set] = v === 'true' ? true : v === 'false' ? false : v; if (b.dataset.set === 'gfx') applyGfx(); sync(); au.unlock(); au.play('ui'); })); document.querySelectorAll('.sens').forEach(e => e.addEventListener('input', () => { S.sens = +e.value; sync(); })); if (inp.touch) document.body.classList.add('touch'); sync();
}

// ---------------------------------------------------------------- loop
let last = 0, acc = 0, frames = 0, slow = 0, sf = 0, mt = 0;
export function step(dt) {
  if (G.mode === 'menu') { mt += dt; const a = G.actors[0]; a.ch.update({ speed: 0, mx: 0, mz: 1, crouch: 0, slide: 0, grounded: true, vy: 0, aim: 0, pitch: 0, reload: -1, dead: 0, mantle: -1, healing: false }, dt); menuCam(mt); W.update(mt); fx.update(dt); return; }
  if (G.mode === 'pause') return; G.time += G.mode === 'play' ? dt : 0; pathBudget = 1; const me = G.me; if (G.mode === 'play' && me.alive) player(me, dt); else { me.wx = me.wz = 0; me.fire = false; }
  for (const a of G.actors) if (a.bot && a.alive) bot(a, dt); for (const a of G.actors) { weapon(a, dt); moveActor(a, dt); }
  for (let i = 0; i < G.actors.length; i++) for (let j = i + 1; j < G.actors.length; j++) { const a = G.actors[i], b = G.actors[j]; if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 1.6) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < .7 && d > .001) { const k = (.7 - d) / d / 2; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
  loot(dt); camera(me, dt); fx.update(dt); W.update(G.time + mt); for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].f; timers.splice(i, 1); if (G.mode === 'play') f(); } if (G.mode === 'play') { hud(); numsUp(dt); dirUp(dt); } dirOf(me.yaw, 0, v1); const e = sun.shadow.camera.right * .55; placeSun(me.x + v1.x * e, me.z + v1.z * e);
}
export function render() { sf++; R.shadowMap.autoUpdate = false; if (slow < 2 || sf % 3 === 0) R.shadowMap.needsUpdate = true; R.render(scene, cam); }
function loop(now) {
  requestAnimationFrame(loop); let dt = (now - last) / 1000; last = now; if (dt > .25) dt = .016; const raw = dt; dt = Math.min(dt, .05); if (dt <= 0) return; step(dt); if (G.mode !== 'pause') render();
  acc += raw; frames++; if (acc >= 1.2) { const f = frames / acc; if (G.set.fps) id('fps').textContent = Math.round(f) + ' fps  ' + Math.round(pr * 100) + '%'; // adaptive resolution
    if (f < 40 && pr > .7) { pr = Math.max(.7, pr * .88); resize(); } else if (f < 27 && pr <= .7) slow = Math.min(2, slow + 1); else if (f > 57 && pr < prMax && ++G.up > 4) { pr = Math.min(prMax, pr * 1.08); resize(); G.up = 0; } acc = frames = 0; }
}
G.up = 0; Object.assign(G, { step, render, start, inp, opt, V, openChest, hurt });
if (TEST) Object.defineProperties(G, { col: { get: () => col }, info: { get: () => R.info.render }, cam: { get: () => cam }, scene: { get: () => scene } });
boot().catch(e => { console.error(e); $('#loadmsg').textContent = 'Something failed to load. Check your connection and refresh.'; });
