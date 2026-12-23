import { S, G } from './state.js';
let A, M, mu, fx, eng, engF, engG, wind, windG, nb, next = 0, step = 0;
const hz = n => 220 * 2 ** (n / 12);
export const MOTIF = [0, 7, 3, 10, 12, 10, 15, 14, 19];
export function initAudio() {
  if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  M = A.createDynamicsCompressor(); M.connect(A.destination); mu = A.createGain(); fx = A.createGain();
  const d = A.createDelay(1), fb = A.createGain(), lp = A.createBiquadFilter(); d.delayTime.value = .43; fb.gain.value = .48; lp.frequency.value = 1900; mu.connect(M); mu.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(M); fx.connect(M);
  nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const b = nb.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  eng = A.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 40; engF = A.createBiquadFilter(); engF.frequency.value = 120; engG = A.createGain(); engG.gain.value = 0; eng.connect(engF); engF.connect(engG); engG.connect(fx); eng.start();
  const w = A.createBufferSource(); w.buffer = nb; w.loop = true; wind = A.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 400; windG = A.createGain(); windG.gain.value = 0; w.connect(wind); wind.connect(windG); windG.connect(fx); w.start(); vols();
}
export const pause = h => { if (A) h ? A.suspend() : A.resume(); };
export function vols() { if (!A) return; mu.gain.value = S.opt.vol * S.opt.mus * .55; fx.gain.value = S.opt.vol * .8; }
function tone(f, d, { v = .2, type = 'sine', a = .005, to = f, t = 0, out = fx } = {}) { if (!A || A.state !== 'running') return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .05); }
function hiss(d, v, f0, f1, q = .8) { if (!A || A.state !== 'running') return; const s = A.createBufferSource(), g = A.createGain(), b = A.createBiquadFilter(), n = A.currentTime; s.buffer = nb; b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(b); b.connect(g); g.connect(fx); s.start(n, Math.random()); s.stop(n + d); }
export const sfx = {
  laser: () => tone(880, .13, { v: .09, type: 'square', to: 180 }), foe: v => tone(420, .18, { v: .07 * v, type: 'sawtooth', to: 90 }), hit: () => { tone(300, .08, { v: .12, type: 'triangle', to: 120 }); }, hurt: () => { hiss(.25, .4, 1800, 200); tone(90, .2, { v: .3, to: 40 }); },
  boom: v => { hiss(1.5, .9 * v, 2400, 60); tone(70, .9, { v: .5 * v, to: 25 }); }, ui: () => tone(660, .06, { v: .06, type: 'triangle' }), ok: () => [0, 4, 7].forEach((n, i) => tone(hz(n + 12), .3, { v: .1, t: i * .07, type: 'triangle' })), no: () => tone(160, .2, { v: .14, type: 'square', to: 110 }),
  tick: p => tone(700 + p * 900, .05, { v: .06 }), scan: () => [12, 19, 24].forEach((n, i) => tone(hz(n), .35, { v: .09, t: i * .06 })), mine: () => hiss(.08, .12, 3000, 800, 6), pick: () => tone(520, .16, { v: .12, to: 1040, type: 'triangle' }), turbo: () => { hiss(.9, .22, 300, 3200); tone(70, .5, { v: .28, to: 34 }); tone(180, .6, { v: .06, type: 'sawtooth', to: 520 }); }, over: () => { hiss(1.4, .35, 4000, 300); tone(220, .7, { v: .16, type: 'square', to: 60 }); }, purge: () => { hiss(.7, .3, 5000, 900); tone(330, .3, { v: .14, to: 990, type: 'triangle' }); }, missile: () => { hiss(.9, .4, 700, 4200); tone(120, .5, { v: .2, to: 420, type: 'sawtooth' }); }, lock: () => { tone(1180, .09, { v: .1, type: 'square' }); tone(1180, .09, { v: .1, type: 'square', t: .12 }); }, alarm: () => { tone(760, .13, { v: .12, type: 'square' }); tone(560, .13, { v: .12, type: 'square', t: .15 }); }, horn: () => { tone(58, 1.8, { v: .4, type: 'sawtooth', a: .2, to: 48 }); tone(87, 1.8, { v: .2, type: 'sawtooth', a: .3, to: 72 }); }, hatch: () => { hiss(.35, .1, 2600, 500); tone(150, .22, { v: .1, to: 90 }); }, step: () => hiss(.07, .07, 900, 200), jet: () => hiss(.12, .1, 1200, 500),
  drive: () => { tone(60, 2.2, { v: .35, to: 900, type: 'sawtooth', a: 1 }); hiss(2.2, .3, 300, 5000); }, stone: i => { const f = hz([-12, -5, 3][i]); tone(f, 2.2, { v: .3 }); tone(f * 2, 1.6, { v: .1, type: 'triangle' }); }, ping: q => tone(hz(12 + Math.round(q * 12)), .12, { v: .03 + q * .06 }), enter: () => hiss(3, .8, 200, 2600),
};
export function motif(n, t0 = .2) { MOTIF.slice(0, [0, 3, 6, 9][n] ?? n).forEach((k, i) => { const t = t0 + i * .42; tone(hz(k), 2.4, { v: .22, t, a: .02, out: mu ?? fx }); tone(hz(k + 12), 1.6, { v: .07, t, type: 'triangle', out: mu ?? fx }); }); }
const SC = { calm: [0, 3, 7, 10, 14, 15, 19], mist: [0, 1, 7, 8, 12, 13, 19], verdaia: [0, 4, 7, 9, 11, 14, 16], cendra: [0, 1, 5, 7, 8, 12, 13], nivia: [0, 2, 7, 9, 14, 16, 21], orfe: [0, 3, 7, 10, 14, 17, 22] }, RT = { verdaia: -7, cendra: -12, nivia: -5, orfe: -9 };
export function audioTick(engine, windv) {
  if (!A || A.state !== 'running') return; const n = A.currentTime;
  engG.gain.setTargetAtTime(engine > 0 ? .05 + engine * .1 : 0, n, .15); eng.frequency.setTargetAtTime(38 + engine * 46, n, .2); engF.frequency.setTargetAtTime(110 + engine * 500, n, .2); windG.gain.setTargetAtTime(windv * .16, n, .5); wind.frequency.setTargetAtTime(300 + windv * 500, n, .8);
  if (n < next) return; const c = G.combat > 0, bt = c ? .2 : .62; next = n + bt; step++;
  const sc = SC[c ? 'cendra' : G.planet || (G.mist ? 'mist' : 'calm')], rt = c ? -14 : RT[G.planet] ?? -10, o = { out: mu };
  if (c) { tone(hz(rt - 12 + (step % 8 === 6 ? 3 : 0)), .19, { v: .3, type: 'sawtooth', to: hz(rt - 13), ...o }); if (step % 4 === 0) tone(120, .16, { v: .5, to: 38, ...o }); if (step % 8 === 4) tone(hz(rt + sc[step * 5 % 7] + 24), .3, { v: .1, type: 'square', ...o }); }
  else { if (step % 12 === 0) { const r = sc[[0, 3, 2, 4][step / 12 % 4 | 0]] % 12; [0, 7, 12, 15 + (sc[1] === 4 ? 1 : 0)].forEach((k, i) => tone(hz(rt + r + k), 9.5, { v: .085, a: 3 + i * .4, type: i ? 'triangle' : 'sine', ...o })); }
    if (Math.random() < .3) tone(hz(rt + 24 + sc[Math.random() * 7 | 0]), 2.6, { v: .055, a: .02, ...o }); }
}
