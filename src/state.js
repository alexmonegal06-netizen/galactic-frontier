const KEY = 'galactic-frontier-v1';
export const BIND = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', boost: 'ShiftLeft', jump: 'Space', fire: 'Mouse0', scan: 'KeyF', use: 'KeyE', drive: 'KeyJ', missile: 'Mouse2', menu: 'Tab', cam: 'KeyV' };
const fresh = () => ({ v: 1, cr: 200, inv: {}, up: { motor: 0, armes: 0, escut: 0, carga: 0, vestit: 0 }, frag: [], seen: {}, lore: [], ms: [], offers: [], mid: 1, trust: 0, rep: 0, end: null, fuel: 100, hull: 100, met: 0, told: 0, puzzle: {}, tips: {}, pos: null, mis: 3, paint: 'os', paints: ['os'], race: {}, rel: {}, ch: {}, hunt: 0, lair: 0, want: null,
  st: { kills: 0, sold: 0, drop: 0, done: 0, deaths: 0, lands: 0, visits: 0, heavy: 0, boss: 0 }, opt: { sens: 1, inv: 0, vol: .8, mus: .7, q: 'auto' }, bind: { ...BIND } });
export let S = fresh(), had = false;
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j?.v === 1) { const f = fresh(); S = { ...f, ...j, up: { ...f.up, ...j.up }, st: { ...f.st, ...j.st }, opt: { ...f.opt, ...j.opt }, bind: { ...f.bind, ...j.bind } }; had = !!j.started; } } catch { }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
export function reset() { const { opt, bind } = S; const f = fresh(); for (const k in S) delete S[k]; Object.assign(S, f, { opt, bind }); had = false; save(); }
export const G = { mode: 'title', time: 0, touch: matchMedia('(pointer:coarse)').matches, shake: 0, combat: 0, planet: null, first: false, target: null, q: 2 };
export const cap = () => [40, 70, 110, 170][S.up.carga];
export const misMax = () => 4 + S.up.armes * 2;
export const load = () => Object.values(S.inv).reduce((a, b) => a + b, 0);
export function give(id, n) { const k = Math.min(n, cap() - load()); if (k > 0) S.inv[id] = (S.inv[id] || 0) + k; return k; }
const L = {}; export const on = (e, f) => (L[e] ??= []).push(f); export const emit = (e, ...a) => (L[e] || []).forEach(f => f(...a));
