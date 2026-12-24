// Touch, mouse and keyboard, reduced to one small state object the game reads every frame.
export const inp = { mx: 0, my: 0, lookX: 0, lookY: 0, fire: false, aim: false, sprint: false, jump: false, crouch: false, reload: false, use: false, shield: false, med: false, touch: matchMedia('(pointer:coarse)').matches, active: false };
export const opt = { sens: 1, auto: false };
const $ = s => document.querySelector(s), K = {}; let stick = null, looks = new Map();
export function resetInput() { for (const k in K) K[k] = false; stick = null; looks.clear(); Object.assign(inp, { mx: 0, my: 0, lookX: 0, lookY: 0, fire: false, aim: false, sprint: false, jump: false, crouch: false, reload: false, use: false, shield: false, med: false }); $('#stick').classList.remove('on'); document.querySelectorAll('.b.on').forEach(e => e.classList.remove('on')); }
export function initInput(canvas, onPause) {
  const hud = $('#touch'), base = $('#stick'), nub = $('#nub');
  const press = (b, v) => { if (b === 'fire' || b === 'fire2') inp.fire = v; else if (b === 'ads') { if (v) { inp.aim = !inp.aim; $('[data-b=ads]').classList.toggle('on', inp.aim); } } else if (v) inp[b] = true; };
  hud.addEventListener('touchstart', e => { if (!inp.active) return; e.preventDefault(); inp.touch = true; document.body.classList.add('touch');
    for (const t of e.changedTouches) { const el = t.target.closest?.('[data-b]'); const b = el?.dataset.b;
      if (b) { press(b, true); if (b !== 'ads') el.classList.add('on'); if (b === 'fire' || b === 'ads' || b === 'fire2') looks.set(t.identifier, { x: t.clientX, y: t.clientY, b, el }); else setTimeout(() => el.classList.remove('on'), 120); }
      else if (t.clientX < innerWidth * .42 && !stick) { stick = { id: t.identifier, x: t.clientX, y: t.clientY }; base.style.transform = `translate(${t.clientX}px,${t.clientY}px)`; nub.style.transform = ''; base.classList.add('on'); }
      else looks.set(t.identifier, { x: t.clientX, y: t.clientY }); } }, { passive: false });
  hud.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) {
    if (stick && t.identifier === stick.id) { let dx = t.clientX - stick.x, dy = t.clientY - stick.y; const d = Math.hypot(dx, dy), m = 46; if (d > m) { if (d > m + 26) { stick.x += dx * (1 - (m + 26) / d); stick.y += dy * (1 - (m + 26) / d); base.style.transform = `translate(${stick.x}px,${stick.y}px)`; } dx *= m / d; dy *= m / d; } nub.style.transform = `translate(${dx}px,${dy}px)`; const l = Math.min(1, d / m); if (l < .16) inp.mx = inp.my = 0; else { inp.mx = dx / m; inp.my = -dy / m; } inp.sprint = d > m * .95 && dy < -m * .45; }
    const L = looks.get(t.identifier); if (L) { const dx = t.clientX - L.x, dy = t.clientY - L.y, a = 1 + Math.min(1.1, Math.hypot(dx, dy) / 26); inp.lookX += dx * .0046 * a * opt.sens; inp.lookY += dy * .0038 * a * opt.sens; L.x = t.clientX; L.y = t.clientY; } } }, { passive: false });
  const end = e => { if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) { if (stick && t.identifier === stick.id) { stick = null; inp.mx = inp.my = 0; inp.sprint = false; base.classList.remove('on'); } const L = looks.get(t.identifier); if (L) { if (L.b === 'fire' || L.b === 'fire2') { inp.fire = [...looks].some(([k, v]) => k !== t.identifier && (v.b === 'fire' || v.b === 'fire2')); L.el.classList.remove('on'); } looks.delete(t.identifier); } } };
  hud.addEventListener('touchend', end, { passive: false }); hud.addEventListener('touchcancel', end, { passive: false });
  for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  // desktop
  const keys = () => { inp.mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); inp.my = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); inp.sprint = !!(K.ShiftLeft || K.ShiftRight) && inp.my > 0; };
  addEventListener('keydown', e => { if (!inp.active) return; if (e.code === 'Escape' || e.code === 'KeyP') { onPause(); return; } if (e.repeat) return; K[e.code] = true; keys(); if (e.code === 'Space') { inp.jump = true; e.preventDefault(); } if (e.code === 'KeyC' || e.code === 'ControlLeft') inp.crouch = true; if (e.code === 'KeyR') inp.reload = true; if (e.code === 'KeyE' || e.code === 'KeyF') inp.use = true; if (e.code === 'Digit1') inp.shield = true; if (e.code === 'Digit2') inp.med = true; });
  addEventListener('keyup', e => { K[e.code] = false; if (inp.active && !stick) keys(); });
  let locked = false; const lock = () => { try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } }; inp.lock = lock;
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && inp.active) onPause(); });
  hud.addEventListener('mousedown', e => { if (!inp.active || document.body.classList.contains('touch')) return; if (!locked) lock(); if (e.button === 0) inp.fire = true; if (e.button === 2) inp.aim = true; e.preventDefault(); });
  addEventListener('mouseup', e => { if (document.body.classList.contains('touch')) return; if (e.button === 0) inp.fire = false; if (e.button === 2) inp.aim = false; });
  addEventListener('mousemove', e => { if (!inp.active || document.body.classList.contains('touch')) return; if (locked || e.buttons) { inp.lookX += e.movementX * .0022 * opt.sens; inp.lookY += e.movementY * .0020 * opt.sens; } });
}
