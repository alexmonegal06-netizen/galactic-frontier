import { PLA, MIN, SPE } from './data.js';
import { S, G, on, emit, save } from './state.js';
const R = n => Math.random() * n | 0, pick = a => a[R(a.length)];
const vis = () => ['verdaia', 'cendra', 'nivia'];
const GEN = {
  'caça': () => { const n = 2 + R(2) + (S.rep > 6 ? 2 : 0); return { t: 'caça', n, k: 0, cr: 110 * n + S.rep * 5, h: pick(['Neteja de roques', 'Deutes amb els Buits', 'Rutes segures']), d: `Abat ${n} pirates. Sovint ronden pel camp d’asteroides.` }; },
  recollida: () => { const id = pick(Object.keys(MIN).filter(k => k !== 'eter')), n = 5 + R(6), o = Object.keys(PLA).find(k => PLA[k].min === id); return { t: 'recollida', id, n, cr: Math.round(n * MIN[id].p * 1.8 + 140), h: pick(['Encàrrec del taller', 'Material urgent', 'Un favor per a l’hivernacle']), d: `Porta ${n} de ${MIN[id].n.toLowerCase()} a l’estació. ${o ? 'N’hi ha a ' + PLA[o].n + '.' : 'N’hi ha a les roques i a tots els planetes.'}` }; },
  ciencia: () => { const pl = pick(vis().filter(p => SPE[p].filter(s => !S.seen[s[0]]).length >= 2).concat(vis().every(p => SPE[p].filter(s => !S.seen[s[0]]).length < 2) ? vis() : [])), n = 2; return { t: 'ciencia', pl, n, k: 0, cr: 260, h: pick(['Cens de criatures', 'Una biòloga impacient', 'Coses que respiren']), d: `Cataloga ${n} espècies noves a ${PLA[pl].n}.` }; },
  rescat: () => { const pl = pick(vis()), a = Math.random() * 6.28, r = 180 + R(160); return { t: 'rescat', pl, pos: [Math.cos(a) * r | 0, Math.sin(a) * r | 0], cr: 380, h: pick(['Ningú no contesta', 'Exploradora perduda', 'Una càpsula a mitges']), d: `Una càpsula ha caigut a ${PLA[pl].n}. Segueix el feix de llum groc i obre-la.` }; },
  paquet: () => { const a = Math.random() * 6.28, r = 2600 + R(3000); return { t: 'paquet', pos: [Math.cos(a) * r | 0, R(600) - 300, Math.sin(a) * r | 0], cr: 200 + r / 22 | 0, h: pick(['Sense preguntes', 'Paquet per a ningú', 'Cafè per a la boia 9']), d: 'Porta un paquet segellat a una boia. Surt al mapa com a «Boia d’entrega».' }; },
};
const EX = {
  curses: () => { const o = Object.keys(PLA).filter(p => !PLA[p].hidden && (S.race[p]?.m || 0) < 3); if (!o.length) return null; const pl = pick(o); return { t: 'cursa', pl, cr: 320, h: pick(['Lliurament urgent', 'Aposta de cantina', 'Les anelles d’en Bru']), d: `Acaba la cursa d’anelles de ${PLA[pl].n}. Qualsevol medalla val.` }; },
  caçagran: () => S.st.lands && S.rep > 3 ? { t: 'gran', n: 1, k: 0, cr: 520, h: pick(['Peix gros', 'Porten blindatge']), d: 'Abat un cuirassat dels Buits. Porta míssils. Ronda pel camp d’asteroides.' } : null,
};
on('raceend', () => S.ms.filter(m => m.t === 'cursa' && m.pl === G.planet).forEach(done)); on('kill', t => { if (t === 'cuirassat' || t === 'alfa') S.ms.filter(m => m.t === 'gran').forEach(done); });
export function offers(force) { if (S.offers.length && !force) return; const busy = S.ms.map(m => m.t); let k = Object.keys(GEN).filter(t => !busy.includes(t)); if (SPE && vis().every(p => SPE[p].filter(s => !S.seen[s[0]]).length < 2)) k = k.filter(t => t !== 'ciencia'); k.sort(() => Math.random() - .5); S.offers = k.slice(0, 3).map(t => { let m = GEN[t](); if (t === 'ciencia') { let i = 0; while (SPE[m.pl].filter(s => !S.seen[s[0]]).length < 2 && i++ < 9) m = GEN[t](); } return { ...m, uid: S.mid++ }; }); const ex = Object.values(EX).map(f => f()).filter(m => m && !busy.includes(m.t)); if (ex.length) S.offers[S.offers.length > 2 ? 2 : S.offers.length] = { ...pick(ex), uid: S.mid++ }; save(); }
export function accept(uid) { if (S.ms.length >= 3) return false; const m = S.offers.find(o => o.uid === uid); S.offers = S.offers.filter(o => o !== m); S.ms.push(m); save(); return true; }
export function drop(uid) { S.ms = S.ms.filter(m => m.uid !== uid); S.st.drop++; save(); }
function done(m) { m.ok = 1; S.ms = S.ms.filter(o => o !== m); S.cr += m.cr; S.rep += 2; S.st.done++; emit('done', m); save(); }
export const canDeliver = m => m.t === 'recollida' && (S.inv[m.id] || 0) >= m.n;
export function deliver(uid) { const m = S.ms.find(o => o.uid === uid); if (m && canDeliver(m)) { S.inv[m.id] -= m.n; done(m); } }
export const prog = m => m.t === 'recollida' ? `${Math.min(m.n, S.inv[m.id] || 0)} de ${m.n}` : m.n ? `${m.k} de ${m.n}` : '';
on('kill', t => t !== 'dron' && S.ms.filter(m => m.t === 'caça').forEach(m => { if (++m.k >= m.n) done(m); }));
on('species', pl => S.ms.filter(m => m.t === 'ciencia' && m.pl === pl).forEach(m => { if (++m.k >= m.n) done(m); }));
on('rescat', done); on('paquet', done);
