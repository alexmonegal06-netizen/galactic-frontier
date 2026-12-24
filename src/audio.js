import { S, G } from './state.js';
let A, M, mu, fx, eng, engF, engG, wind, windG, nb, next = 0, step = 0, live = 0;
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
export function vols() { if (!A) return; const v = G.mute ? 0 : S.opt.vol; mu.gain.value = v * S.opt.mus * .55; fx.gain.value = v * .8; }
function tone(f, d, { v = .2, type = 'sine', a = .005, to = f, t = 0, out = fx } = {}) { if (!A || (A.state !== 'running' && !live)) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .05); }
function hiss(d, v, f0, f1, q = .8, t = 0, out = fx) { if (!A || (A.state !== 'running' && !live)) return; const s = A.createBufferSource(), g = A.createGain(), b = A.createBiquadFilter(), n = A.currentTime + t; s.buffer = nb; b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(b); b.connect(g); g.connect(out); s.start(n, Math.random()); s.stop(n + d); }
export const sfx = {
  growl: () => { tone(74, .9, { v: .3, type: 'sawtooth', a: .12, to: 48 }); hiss(.8, .12, 500, 160); }, chirp: () => [16, 21, 19, 24].forEach((n, i) => tone(hz(n), .13, { v: .09, t: i * .09, to: hz(n + 2), type: 'triangle' })),
  laser: () => tone(880, .13, { v: .09, type: 'square', to: 180 }), foe: v => tone(420, .18, { v: .07 * v, type: 'sawtooth', to: 90 }), hit: () => { tone(300, .08, { v: .12, type: 'triangle', to: 120 }); }, hurt: () => { hiss(.25, .4, 1800, 200); tone(90, .2, { v: .3, to: 40 }); },
  boom: v => { hiss(1.5, .9 * v, 2400, 60); tone(70, .9, { v: .5 * v, to: 25 }); }, ui: () => tone(660, .06, { v: .06, type: 'triangle' }), ok: () => [0, 4, 7].forEach((n, i) => tone(hz(n + 12), .3, { v: .1, t: i * .07, type: 'triangle' })), no: () => tone(160, .2, { v: .14, type: 'square', to: 110 }),
  tick: p => tone(700 + p * 900, .05, { v: .06 }), scan: () => [12, 19, 24].forEach((n, i) => tone(hz(n), .35, { v: .09, t: i * .06 })), mine: () => hiss(.08, .12, 3000, 800, 6), pick: () => tone(520, .16, { v: .12, to: 1040, type: 'triangle' }), turbo: () => { hiss(.9, .22, 300, 3200); tone(70, .5, { v: .28, to: 34 }); tone(180, .6, { v: .06, type: 'sawtooth', to: 520 }); }, over: () => { hiss(1.4, .35, 4000, 300); tone(220, .7, { v: .16, type: 'square', to: 60 }); }, purge: () => { hiss(.7, .3, 5000, 900); tone(330, .3, { v: .14, to: 990, type: 'triangle' }); }, missile: () => { hiss(.9, .4, 700, 4200); tone(120, .5, { v: .2, to: 420, type: 'sawtooth' }); }, lock: () => { tone(1180, .09, { v: .1, type: 'square' }); tone(1180, .09, { v: .1, type: 'square', t: .12 }); }, alarm: () => { tone(760, .13, { v: .12, type: 'square' }); tone(560, .13, { v: .12, type: 'square', t: .15 }); }, horn: () => { tone(58, 1.8, { v: .4, type: 'sawtooth', a: .2, to: 48 }); tone(87, 1.8, { v: .2, type: 'sawtooth', a: .3, to: 72 }); }, hatch: () => { hiss(.35, .1, 2600, 500); tone(150, .22, { v: .1, to: 90 }); }, step: () => hiss(.07, .07, 900, 200), jet: () => hiss(.12, .1, 1200, 500),
  drive: () => { tone(60, 2.2, { v: .35, to: 900, type: 'sawtooth', a: 1 }); hiss(2.2, .3, 300, 5000); }, stone: i => { const f = hz([-12, -5, 3][i]); tone(f, 2.2, { v: .3 }); tone(f * 2, 1.6, { v: .1, type: 'triangle' }); }, ping: q => tone(hz(12 + Math.round(q * 12)), .12, { v: .03 + q * .06 }), enter: () => hiss(3, .8, 200, 2600),
};
export function motif(n, t0 = .2) { MOTIF.slice(0, [0, 3, 6, 9][n] ?? n).forEach((k, i) => { const t = t0 + i * .42; tone(hz(k), 2.4, { v: .22, t, a: .02, out: mu ?? fx }); tone(hz(k + 12), 1.6, { v: .07, t, type: 'triangle', out: mu ?? fx }); }); }
// Música: cada lloc té el seu compàs, acords i instruments. 16 passos per compàs; tot es calcula al moment.
// b: segons per pas · rt: to · ch: acords · pad/arp/bs/ld: volums · ar, ba, dr: patrons (nota de l'acord, baix, percussió).
const TR = {
  calm: { b: .34, rt: -12, ch: [[0, 7, 15, 22], [-4, 8, 12, 19], [3, 10, 15, 19], [-2, 5, 14, 17]], pad: .075, arp: .05, at: 'triangle', ar: '0.....2...1.....', up: 12, mo: 1 },
  mist: { b: .4, rt: -12, ch: [[0, 7, 13, 20], [1, 8, 12, 19], [0, 7, 13, 18]], pad: .08, arp: .035, at: 'sine', ar: '3.......1.....2.', up: 24, mo: 1 },
  verdaia: { b: .2, rt: -7, ch: [[0, 7, 12, 16], [5, 9, 12, 19], [-3, 4, 12, 16], [-5, 2, 11, 14]], pad: .05, arp: .075, at: 'triangle', ar: '0.2.3.2.1.3.2...', up: 12, bs: .13, ba: 'x.....x...o.....', dr: '..h...h...h..hh.' },
  cendra: { b: .19, rt: -14, ch: [[0, 7, 12, 13], [1, 8, 13, 17], [0, 7, 12, 13], [-2, 5, 10, 17]], pad: .05, arp: .035, at: 'sawtooth', ar: '0...1.0...3...1.', up: 12, bs: .2, ba: 'x..x..x.....x...', dr: 'k..t..k.t...k.tt' },
  nivia: { b: .28, rt: -3, ch: [[0, 7, 14, 19], [-3, 4, 12, 16], [5, 12, 16, 21], [2, 9, 14, 17]], pad: .055, arp: .055, at: 'sine', ar: '3..2...3.1...2..', up: 24 },
  orfe: { b: .32, rt: -9, ch: [[0, 7, 12, 15], [3, 10, 15, 19], [-4, 3, 12, 15], [-2, 5, 14, 17]], pad: .08, arp: .05, at: 'sine', ar: '0.1.2.3.2.1.....', up: 24, bs: .1, ba: 'x...............', mo: 1 },
  cova: { b: .42, rt: -16, ch: [[0, 7, 14], [-2, 5, 12], [0, 7, 15]], pad: .1, arp: .05, at: 'sine', ar: '..2.......1....0', up: 36 },
  sta: { b: .165, rt: -10, ch: [[0, 7, 10, 15], [5, 9, 12, 15], [0, 7, 10, 14], [7, 11, 14, 17]], pad: .03, arp: .06, at: 'triangle', ar: '....a.....a..a..', up: 12, bs: .2, ba: 'x...o..x..5.x.o.', dr: 'k..hs..hk..hs.hh' },
  cursa: { b: .115, rt: -9, ch: [[0, 7, 12, 15], [0, 7, 12, 15], [-4, 3, 8, 12], [-2, 5, 10, 14]], pad: .03, arp: .05, at: 'sawtooth', ar: '0123012301230123', up: 12, bs: .2, ba: 'x.x.x.o.x.x.x.o.', dr: 'k.h.s.h.k.h.s.hh' },
  combat: { b: .15, rt: -14, ch: [[0, 7, 12, 15], [0, 7, 12, 15], [3, 10, 15, 19], [1, 8, 13, 17]], pad: .035, arp: .04, at: 'square', ar: '0...3...2...1.2.', up: 12, bs: .22, ba: 'xxoxxxoxxxoxxxox', dr: 'k..k..s.k.k...s.' },
  cap: { b: .14, rt: -17, ch: [[0, 7, 12, 15], [1, 8, 13, 17], [0, 7, 12, 15], [6, 12, 15, 18]], pad: .08, arp: .05, at: 'sawtooth', ar: '0.0.3.0.0.2.0.1.', up: 12, bs: .26, ba: 'x.xxo.xxx.xxo.xx', dr: 'k.hks.h.k.hks.ss' },
};
export const place = () => G.boss ? 'cap' : G.menu === 'dock' ? 'sta' : G.combat > 0 ? 'combat' : G.race ? 'cursa' : G.cave ? 'cova' : G.planet || (G.mist ? 'mist' : 'calm');
let cur = '';
function thump(k, t) { const o = { t, out: mu }; if (k === 'k') tone(118, .17, { v: .42, to: 38, ...o }); else if (k === 't') tone(190, .16, { v: .2, to: 82, type: 'triangle', ...o }); else if (k === 's') { hiss(.13, .2, 5200, 900, .8, t, mu); tone(210, .09, { v: .12, to: 130, type: 'triangle', ...o }); } else if (k === 'h') hiss(.045, .07, 9000, 6000, 3, t, mu); }
function beat(k, t) {
  const X = TR[k], s = step % 16, c = X.ch[(step >> 4) % X.ch.length], o = { t, out: mu };
  if (!s) c.forEach((n, i) => tone(hz(X.rt + n), X.b * 18, { v: X.pad, a: Math.min(3, X.b * 5) + i * .15, type: i ? 'triangle' : 'sine', ...o }));
  const a = X.ar[s], al = X.at === 'sine' ? 2.2 : X.at === 'triangle' ? .8 : .16; if (a === 'a') c.slice(1).forEach(n => tone(hz(X.rt + n + X.up), .22, { v: X.arp * .7, type: X.at, ...o })); else if (a !== '.') tone(hz(X.rt + c[+a % c.length] + X.up), al, { v: X.arp * (.8 + Math.random() * .4), a: .008, type: X.at, ...o });
  const b = X.ba?.[s]; if (b && b !== '.') tone(hz(X.rt + c[0] - 12 + (b === 'o' ? 12 : b === '5' ? 7 : 0)), Math.max(.14, X.b * 1.5), { v: X.bs, type: X.dr ? 'triangle' : 'sine', a: .01, ...o });
  const d = X.dr?.[s]; if (d && d !== '.') thump(d, t);
  // De tant en tant, el motiu d'Halia torna a sonar de lluny.
  if (X.mo && step % 64 === 40) MOTIF.slice(0, 4 + (step >> 6) % 3).forEach((n, i) => tone(hz(X.rt + 24 + n), 2.6, { v: .05, a: .03, t: t + i * .55, out: mu }));
  step++; return X.b;
}
export function audioTick(engine, windv) {
  if (!A || A.state !== 'running') return; const n = A.currentTime;
  engG.gain.setTargetAtTime(engine > 0 ? .05 + engine * .1 : 0, n, .15); eng.frequency.setTargetAtTime(38 + engine * 46, n, .2); engF.frequency.setTargetAtTime(110 + engine * 500, n, .2); windG.gain.setTargetAtTime(windv * .16, n, .5); wind.frequency.setTargetAtTime(300 + windv * 500, n, .8);
  const k = place(); if (k !== cur) { cur = k; step = 0; next = Math.max(next, n + .05); } if (next < n - .3) next = n;
  while (next < n + .12) next += beat(k, Math.max(0, next - n));
}
// Per comprovar volums sense orella: renderitza un tros de cada peça i en torna el pic i la mitjana.
export async function level(k, secs = 12) {
  const o = [A, M, mu, fx, step], C = new OfflineAudioContext(1, 44100 * secs, 44100); live = 1; A = C; M = C.createDynamicsCompressor(); M.connect(C.destination); mu = C.createGain(); fx = C.createGain(); mu.connect(M); fx.connect(M); mu.gain.value = .8 * .7 * .55; step = 0; const nb0 = nb; nb = C.createBuffer(1, 88200, 44100); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  try { for (let t = 0; t < secs - .5;) t += beat(k, t); } finally { live = 0; [A, M, mu, fx, step] = o; nb = nb0; }
  const x = (await C.startRendering()).getChannelData(0); let p = 0, s = 0; for (const y of x) { p = Math.max(p, Math.abs(y)); s += y * y; } return `${k} pic ${p.toFixed(2)} mitjana ${Math.sqrt(s / x.length).toFixed(3)}`;
}
export const places = Object.keys(TR);
