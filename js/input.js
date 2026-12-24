// Touch, mouse and keyboard, reduced to one small state object the game reads every frame.
export const inp = { mx: 0, my: 0, lookX: 0, lookY: 0, fire: false, aim: false, sprint: false, jump: false, crouch: false, reload: false, use: false, heal: false, shield: false, med: false, w: -1, next: false, touch: matchMedia('(pointer:coarse)').matches, active: false, looking: false };
export const opt = { sens: 1, auto: true, assist: 'high' };
const $ = s => document.querySelector(s), K = {}; let stick = null, looks = new Map(), edit = null;
const HOLD = new Set(['fire']);
export function resetInput() { for (const k in K) K[k] = false; stick = null; looks.clear(); Object.assign(inp, { mx: 0, my: 0, lookX: 0, lookY: 0, fire: false, aim: false, sprint: false, jump: false, crouch: false, reload: false, use: false, heal: false, shield: false, med: false, looking: false }); $('#stick').classList.remove('on'); document.querySelectorAll('.b.on:not(#use):not(.wp)').forEach(e => e.classList.remove('on')); }
export function setAim(v) { inp.aim = v; $('[data-b=ads]').classList.toggle('on', v); }
// Button layout editor: drag any button; offsets are kept in CSS translate and handed back to the caller to save.
export function editLayout(on, pos, done) { edit = on ? { pos, done } : null; document.body.classList.toggle('edit', on); }
export function applyLayout(pos) { document.querySelectorAll('#touch [data-b]:not(#use)').forEach(e => { const p = pos[e.dataset.b]; e.style.translate = p ? `${p[0]}px ${p[1]}px` : ''; }); }
export function initInput(canvas, onPause) {
  const hud = $('#touch'), base = $('#stick'), nub = $('#nub'), R = 50; let drag = null;
  hud.addEventListener('touchstart', e => {
    if (edit) { const t = e.changedTouches[0], el = t.target.closest?.('[data-b]'); if (el && !drag) { const p = edit.pos[el.dataset.b] || [0, 0]; drag = { id: t.identifier, el, x: t.clientX - p[0], y: t.clientY - p[1] }; } if (!t.target.closest?.('#editbar')) e.preventDefault(); return; }
    if (!inp.active) return; e.preventDefault(); inp.touch = true; document.body.classList.add('touch');
    for (const t of e.changedTouches) {
      const el = t.target.closest?.('[data-b]'), b = el?.dataset.b;
      if (b) { if (HOLD.has(b)) inp[b] = true; else if (b === 'ads') setAim(!inp.aim); else if (b === 'w0' || b === 'w1') inp.w = +b[1]; else inp[b] = true; if (b !== 'ads' && b !== 'use' && b[0] !== 'w') el.classList.add('on'); looks.set(t.identifier, { x: t.clientX, y: t.clientY, b, el }); } // every button also steers the camera while held
      else if (t.clientX < innerWidth * .44 && !stick) { stick = { id: t.identifier, x: t.clientX, y: t.clientY }; base.style.transform = `translate(${t.clientX}px,${t.clientY}px)`; nub.style.transform = ''; base.classList.add('on'); }
      else looks.set(t.identifier, { x: t.clientX, y: t.clientY });
    } inp.looking = looks.size > 0; }, { passive: false });
  hud.addEventListener('touchmove', e => {
    e.preventDefault(); if (edit) { for (const t of e.changedTouches) if (drag && t.identifier === drag.id) { edit.pos[drag.el.dataset.b] = [Math.round(t.clientX - drag.x), Math.round(t.clientY - drag.y)]; applyLayout(edit.pos); } return; }
    for (const t of e.changedTouches) {
      if (stick && t.identifier === stick.id) {
        let dx = t.clientX - stick.x, dy = t.clientY - stick.y; const d = Math.hypot(dx, dy);
        if (d > R * 1.35) { const k = 1 - R * 1.35 / d; stick.x += dx * k; stick.y += dy * k; base.style.transform = `translate(${stick.x}px,${stick.y}px)`; dx = t.clientX - stick.x; dy = t.clientY - stick.y; } // stick follows the thumb
        const l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / R), v = m < .12 ? 0 : Math.min(1, (m - .12) / .55); nub.style.transform = `translate(${dx / l * m * R}px,${dy / l * m * R}px)`; let ax = dx / l, ay = -dy / l; if (ay > .94) { ax *= .35; ay = 1; } // straighten near-forward pushes
        inp.mx = ax * v; inp.my = ay * v; inp.sprint = m > .72 && ay > .5; }
      const L = looks.get(t.identifier); if (L) { const dx = t.clientX - L.x, dy = t.clientY - L.y, dt = Math.max(8, e.timeStamp - (L.t || e.timeStamp - 16)), sp = Math.hypot(dx, dy) / dt, a = .72 + Math.min(1.15, sp * .75); // slow drags are precise, flicks turn fast
        inp.lookX += dx * .0056 * a * opt.sens; inp.lookY += dy * .0040 * a * opt.sens; L.x = t.clientX; L.y = t.clientY; L.t = e.timeStamp; }
    } }, { passive: false });
  const end = e => {
    if (edit) { for (const t of e.changedTouches) if (drag && t.identifier === drag.id) drag = null; return; } if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) { if (stick && t.identifier === stick.id) { stick = null; inp.mx = inp.my = 0; inp.sprint = false; base.classList.remove('on'); } const L = looks.get(t.identifier); if (L) { looks.delete(t.identifier); if (L.b) { if (HOLD.has(L.b)) inp[L.b] = [...looks.values()].some(v => v.b === L.b); if (L.b !== 'ads' && L.b !== 'use' && L.b[0] !== 'w') L.el.classList.remove('on'); } } } inp.looking = looks.size > 0; };
  hud.addEventListener('touchend', end, { passive: false }); hud.addEventListener('touchcancel', end, { passive: false });
  for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  // desktop
  const keys = () => { inp.mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); inp.my = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); inp.sprint = !!(K.ShiftLeft || K.ShiftRight) && inp.my > 0; };
  addEventListener('keydown', e => { if (!inp.active) return; if (e.code === 'Escape' || e.code === 'KeyP') { onPause(); return; } if (e.repeat) return; K[e.code] = true; keys(); if (e.code === 'Space') { inp.jump = true; e.preventDefault(); } if (e.code === 'KeyC' || e.code === 'ControlLeft') inp.crouch = true; if (e.code === 'KeyR') inp.reload = true; if (e.code === 'KeyE' || e.code === 'KeyF') inp.use = true; if (e.code === 'KeyQ') inp.heal = true; if (e.code === 'Digit1') inp.w = 0; if (e.code === 'Digit2') inp.w = 1; if (e.code === 'Digit3') inp.shield = true; if (e.code === 'Digit4') inp.med = true; });
  addEventListener('keyup', e => { K[e.code] = false; if (inp.active && !stick) keys(); });
  let locked = false; const lock = () => { try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } }; inp.lock = lock;
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && inp.active) onPause(); });
  hud.addEventListener('mousedown', e => { if (!inp.active || document.body.classList.contains('touch')) return; if (e.target.closest?.('#pauseb')) return; if (!locked) lock(); if (e.button === 0) inp.fire = true; if (e.button === 2) inp.aim = true; e.preventDefault(); });
  addEventListener('wheel', e => { if (inp.active && Math.abs(e.deltaY) > 4 && performance.now() - (inp.wt || 0) > 250) { inp.wt = performance.now(); inp.next = true; } }, { passive: true });
  addEventListener('mouseup', e => { if (document.body.classList.contains('touch')) return; if (e.button === 0) inp.fire = false; if (e.button === 2) inp.aim = false; });
  addEventListener('mousemove', e => { if (!inp.active || document.body.classList.contains('touch')) return; if (locked || e.buttons) { inp.lookX += e.movementX * .0022 * opt.sens; inp.lookY += e.movementY * .0020 * opt.sens; } });
}
