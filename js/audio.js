// All sound is synthesised, so there are no audio files to load.
let A, out, noise, amb, wind; export const snd = { on: true };
export function unlock() { if (!A) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createDynamicsCompressor(); const g = A.createGain(); g.gain.value = .8; out.connect(g).connect(A.destination); noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ambience(); } if (A.state !== 'running') A.resume(); }
export function setOn(v) { snd.on = v; if (amb) amb.gain.value = v ? .035 : 0; }
export function pause(v) { if (A) v ? A.suspend() : A.resume(); }
function n(t, dur, vol, type, f0, f1, q = .7, pan = 0) { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(f).connect(g); tail(g, pan); s.start(t, Math.random()); s.stop(t + dur + .02); }
function o(t, dur, vol, type, f0, f1, pan = 0) { const s = A.createOscillator(), g = A.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(g); tail(g, pan); s.start(t); s.stop(t + dur + .02); }
function tail(g, pan) { if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(out); } else g.connect(out); }
function ambience() { amb = A.createGain(); amb.gain.value = snd.on ? .035 : 0; const s = A.createBufferSource(), f = A.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 340; s.connect(f).connect(amb).connect(A.destination); s.start(); wind = A.createGain(); wind.gain.value = 0; const w = A.createBufferSource(), q = A.createBiquadFilter(); w.buffer = noise; w.loop = true; w.playbackRate.value = .8; q.type = 'bandpass'; q.frequency.value = 520; q.Q.value = .5; w.connect(q).connect(wind).connect(A.destination); w.start(); }
export function setWind(v) { if (wind) wind.gain.setTargetAtTime(snd.on ? v : 0, A.currentTime, .15); }
export function play(k, vol = 1, pan = 0) {
  if (!A || !snd.on || vol < .02 || A.state !== 'running') return; const t = A.currentTime;
  const S = { ak: [3600, .11, 1.0, 118, 1], smg: [6400, .06, .55, 230, .7], shotgun: [2600, .2, 1.25, 84, 1.7], sniper: [4200, .26, 1.3, 70, 2.4], pistol: [5600, .08, .7, 190, .9] }[k];
  if (S) { n(t, S[1], .75 * S[2] * vol, 'lowpass', S[0], 420, .7, pan); o(t, S[1] + .03, .7 * S[2] * vol, 'triangle', S[3], S[3] * .3, pan); n(t + .03, .24 * S[4], .16 * vol, 'bandpass', 820, 200, .5, pan); if (k === 'shotgun') { n(t + .36, .05, .22 * vol, 'bandpass', 1500, 900, 2, pan); n(t + .5, .05, .26 * vol, 'bandpass', 1900, 1200, 2, pan); } if (k === 'sniper') n(t + .6, .06, .2 * vol, 'bandpass', 2100, 1300, 2, pan); }
  else if (k === 'shot') { n(t, .09, .75 * vol, 'lowpass', 5200, 700, .7, pan); o(t, .1, .7 * vol, 'triangle', 165, 48, pan); n(t + .03, .28, .13 * vol, 'bandpass', 900, 260, .5, pan); n(t + .045, .02, .1 * vol, 'highpass', 4000, 3000, .7, pan); }
  else if (k === 'rotor') { n(t, .07, .34 * vol, 'lowpass', 260, 90, 1); }
  else if (k === 'chute') { n(t, .35, .5 * vol, 'lowpass', 1800, 260, .7, pan); }
  else if (k === 'punch') { n(t, .12, .25 * vol, 'bandpass', 700, 300, 1, pan); }
  else if (k === 'fog') { o(t, 1.1, .16, 'sine', 196, 185); o(t + .1, 1.2, .12, 'sine', 147, 139); }
  else if (k === 'step') n(t, .07, .16 * vol, 'lowpass', 900, 220, .8, pan);
  else if (k === 'hit') { o(t, .05, .2, 'square', 1500, 1100); n(t, .03, .16, 'highpass', 3500, 2500); }
  else if (k === 'head') { o(t, .1, .22, 'square', 2100, 1500); o(t + .03, .1, .16, 'sine', 3100, 2600); }
  else if (k === 'kill') { o(t, .12, .24, 'triangle', 520, 520); o(t + .09, .22, .26, 'triangle', 780, 780); }
  else if (k === 'hurt') { o(t, .13, .4, 'sine', 170, 70); n(t, .08, .22, 'lowpass', 1200, 300); }
  else if (k === 'impact') n(t, .05, .18 * vol, 'bandpass', 2600, 900, 1.2, pan);
  else if (k === 'dry') n(t, .025, .25, 'highpass', 2500, 2000);
  else if (k === 'magout') { n(t, .04, .3, 'bandpass', 1900, 1100, 2); } else if (k === 'magin') { n(t, .05, .4, 'bandpass', 1300, 700, 2); o(t, .04, .16, 'square', 220, 120); n(t + .16, .05, .34, 'bandpass', 2400, 1500, 2); }
  else if (k === 'jump') n(t, .1, .12 * vol, 'lowpass', 700, 300, .7, pan); else if (k === 'land') { n(t, .1, .3 * vol, 'lowpass', 600, 140, .7, pan); }
  else if (k === 'slide') n(t, .5, .2 * vol, 'bandpass', 1300, 500, .6, pan);
  else if (k === 'chest') { n(t, .2, .2, 'bandpass', 500, 900, 3); [523, 659, 784, 1047].forEach((f, i) => o(t + .12 + i * .07, .4, .13, 'triangle', f, f)); }
  else if (k === 'pick') { o(t, .06, .16, 'sine', 700, 1050); } else if (k === 'heal') { o(t, .25, .2, 'sine', 440, 880); o(t + .1, .3, .14, 'sine', 660, 1320); }
  else if (k === 'ui') o(t, .04, .12, 'triangle', 620, 520);
  else if (k === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => o(t + i * .13, .6, .2, 'triangle', f, f)); else if (k === 'lose') [392, 330, 262].forEach((f, i) => o(t + i * .2, .5, .2, 'triangle', f, f * .98));
}
