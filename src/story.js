// La història de l'estació: vuit capítols encadenats, amb l'Ixara, en Bru i la Nell. Va en paral·lel amb el senyal.
import { S, on, emit, save, misMax } from './state.js';
import { MED } from './race.js'; import { key } from './input.js';
export const WHO = { ixara: { n: 'Ixara', r: 'Barra i mercat' }, bru: { n: 'Bru', r: 'Mecànic del taller' }, nell: { n: 'Nell', r: 'Biòloga encallada' } };
const rels = (...k) => k.filter(x => S.rel[x]).length, meds = n => Object.values(S.race).filter(r => r.m >= n).length;
// g: qui l'encarrega · ask: què diu · yes: resposta teva · do: objectiu · k/n: progrés · end: tancament
export const CH = [
  { g: 'ixara', h: 'Antenes trencades', ask: 'Els Buits han rebentat tres antenes aquesta setmana. No roben res. Només les trenquen. Fes-ne fora uns quants i a veure si algú parla.', yes: 'M’hi poso', do: 'Abat pirates al camp d’asteroides', n: 3, tg: 'camp', cr: 300, mis: 2,
    end: 'Han parlat per la ràdio. «Ordres d’en Voraç: que ningú contesti.» Contestar què? Ves a veure en Bru, al taller. Ell va conèixer la Mestral.' },
  { g: 'bru', h: 'La nau de la Mestral', ask: 'Sóc en Bru. Arreglo el que els altres espatllen. La Mestral va sortir a buscar el teu senyal i no va tornar. La seva nau encara sura en algun lloc. Escaneja-la i porta’m el registre.', yes: 'La trobaré', do: 'Escaneja la nau de la Mestral', sc: 1, tg: 'mestral', cr: 350, mis: 2,
    end: 'És la seva veu. Diu que sota Verdaia hi ha una cova on les pedres guarden música. Jo de pedres no en sé. La Nell sí. Ves-hi.' },
  { g: 'nell', h: 'El que canta sota terra', ask: 'Hola, hola! Nell. Biòloga. Vaig venir per dues setmanes i en fa sis anys. Una cova que guarda música? A Verdaia? Entra-hi, encén-hi els fanals i porta’m el que trobis al fons. Si et plau si et plau.', yes: 'Hi baixo', do: 'Troba la relíquia de la cova de Verdaia', tg: 'verdaia', cr: 500,
    end: 'Està viva. No la relíquia, la música. Canvia si la mires. Hi ha d’haver més coves. Però a Cendra i a Nívia s’hi ha d’entrar i sortir volant, literalment. Parla amb en Bru, que et posi a to.' },
  { g: 'bru', h: 'Mans al volant', ask: 'Vols anar per canyons de lava amb aquesta manera de pilotar? T’he deixat anelles a tots els planetes. Fes-me una medalla de plata i callo.', yes: 'Prepara la medalla', do: 'Guanya una medalla de plata en una cursa d’anelles', cr: 450, gift: 'motor',
    end: 'No està malament. No t’ho creguis gaire. T’he tocat el motor, regal de la casa. Ara sí: torna amb la Nell.' },
  { g: 'nell', h: 'Foc i gel', ask: 'Ja sé què són! Cada relíquia és un record. D’una ciutat sencera. En falten dos: un crema i l’altre glaça. A les coves no fa ni fred ni calor, això sí. El camí ja és una altra cosa.', yes: 'Te’ls porto', do: 'Troba les relíquies de les coves de Cendra i Nívia', n: 2, tg: 'cendra', cr: 900,
    end: 'Escolta-les juntes. És gent rient. Halia no era un lloc trist. Dona-les a l’Ixara, sisplau. Crec que ella ho ha de sentir abans que ningú.' },
  { g: 'ixara', h: 'El cuirassat', ask: 'La meva àvia reia així. Dona’m un moment. Ja està. En Voraç sap que tens les relíquies i ha enviat un cuirassat al camp d’asteroides. Fa servir canons de debò. Porta míssils.', yes: 'Que vinguin', do: 'Destrueix el cuirassat del camp d’asteroides', tg: 'camp', cr: 700, mis: 4,
    end: 'Al registre del cuirassat hi havia unes coordenades. El cau d’en Voraç. Ja saps què toca. Però omple el dipòsit abans.' },
  { g: 'ixara', h: 'El cau d’en Voraç', ask: 'Té una nau com una catedral i un escut que ho para tot. En Bru diu que l’escut surt de dos generadors blaus, un a cada ala. Primer els generadors. Després, ell. I no hi vagis amb canons i escut per sota del segon nivell, que et vull tornar a veure.', yes: 'Hi vaig', do: 'Destrueix la nau d’en Voraç', tg: 'cau', cr: 1500, mis: 6,
    end: 'Ha caigut? De debò? Saps què ha dit abans de caure, per ràdio? «Jo només volia que ningú més s’apagués.» Tenia por. Tota la vida. Vine quan puguis, que falta una cosa.' },
  { g: 'ixara', h: 'La cançó sencera', ask: 'La Nell ha ajuntat les tres relíquies. En Bru ha muntat un altaveu amb una cafetera. Volem que ho escoltis amb nosaltres.', yes: 'Posa-ho', do: 'Parla amb l’Ixara', now: 1, cr: 1000,
    end: 'És una cançó de bressol. Quatre mil anys i era això. Gràcies. En Bru t’ha deixat una pintura nova al taller. Diu que és d’Halia. No sé d’on l’ha tret i no li penso preguntar.' },
];
const st = () => (S.ch.i === undefined && Object.assign(S.ch, { i: 0, on: 0, k: 0 }), S.ch);
export const cur = () => CH[st().i], state = () => st().on; // 0 per acceptar, 1 en marxa, 2 per tancar
export const talker = () => cur()?.g;
const ready = { 1: () => S.seen.w_mestral, 2: () => S.rel.verdaia, 3: () => meds(2) > 0, 4: () => rels('cendra', 'nivia') > 1, 6: () => S.st.boss > 0 };
export function sync(quiet) {
  const c = cur(), s = st(); S.hunt = s.i === 5 && s.on === 1 ? 1 : 0; S.lair = s.i === 6 && s.on === 1 ? 1 : 0; S.want = s.i === 1 && s.on === 1 ? 'mestral' : null; if (!c || s.on !== 1) return;
  if (s.i === 4) s.k = rels('cendra', 'nivia'); if (c.now || ready[s.i]?.() || (c.n && s.k >= c.n && s.i !== 4)) { s.on = 2; S.hunt = S.lair = 0; S.want = null; if (!quiet) { emit('chap', c); } save(); }
}
export function accept() { const s = st(); s.on = 1; s.k = 0; if (cur().tg && cur().tg !== 'cendra') emit('target', cur().tg); if (s.i === 4) emit('target', S.rel.cendra ? 'nivia' : 'cendra'); sync(1); save(); }
export function claim() { const s = st(), c = cur(); if (s.on !== 2) return null; S.cr += c.cr; if (c.mis) S.mis = Math.min(misMax(), S.mis + c.mis); let x = ''; if (c.gift && S.up[c.gift] < 3) { S.up[c.gift]++; x = ' · motor millorat'; emit('ship'); } if (s.i === 7) emit('paint', 'halia'); s.i++; s.on = 0; s.k = 0; emit('toast', `Capítol ${s.i} de ${CH.length} · +${c.cr} cr${x}`); save(); return c.end; }
export const line = () => { const c = cur(), s = st(); if (!c || !s.on) return ''; return s.on === 2 ? `Torna a l’estació i parla amb ${{ ixara: 'l’Ixara', bru: 'en Bru', nell: 'la Nell' }[c.g]}` : c.do + (c.sc ? `: acosta-t’hi i mantén ${key('scan')}` : '') + (c.n ? ` (${s.k} de ${c.n})` : ''); };
on('kill', t => { const s = st(); if (s.on !== 1 || t === 'dron') return; if (s.i === 0) s.k++; if (s.i === 5 && t === 'cuirassat') s.k = 1; if (s.i === 5 && s.k) { s.on = 2; S.hunt = 0; emit('chap', cur()); } sync(); });
for (const e of ['relic', 'raceend', 'boss', 'wreck']) on(e, () => sync());
// Pintures: unes es compren, les altres es guanyen.
export const PAINT = {
  os: { n: 'Os i corall', b: '#e9e0d0', c: '#f0614a' }, nit: { n: 'Nit', b: '#2c3a52', c: '#7ef7d4', p: 400 }, mar: { n: 'Mar endins', b: '#3f7fa6', c: '#f4e6c8', p: 400 }, mostassa: { n: 'Mostassa', b: '#dba33a', c: '#33404a', p: 400 },
  verdaia: { n: 'Selva', b: '#2f7f70', c: '#f08aa6', w: 'Completa les 6 espècies de Verdaia' }, cendra: { n: 'Magma', b: '#33262b', c: '#ff7a2a', w: 'Completa les 6 espècies de Cendra' }, nivia: { n: 'Gebre', b: '#dcecf6', c: '#4a8fd0', w: 'Completa les 6 espècies de Nívia' }, orfe: { n: 'Far', b: '#4a3f86', c: '#e8d27a', w: 'Completa les 6 espècies d’Orfe' },
  llampec: { n: 'Llampec', b: '#f6d33c', c: '#1f1f28', w: 'Guanya l’or a les quatre curses' }, buit: { n: 'Buit', b: '#241e2a', c: '#d02f3a', w: 'Venç el Capità Voraç' }, halia: { n: 'Halia', b: '#8fe6cf', c: '#ffffff', w: 'Acaba la història de l’estació' },
};
export function unlock(k, quiet) { if (!PAINT[k] || S.paints.includes(k)) return; S.paints.push(k); if (!quiet) emit('toast', `Pintura nova al taller: ${PAINT[k].n}`); save(); }
on('paint', k => unlock(k)); on('boss', () => unlock('buit')); on('raceend', () => { if (meds(3) >= 4) unlock('llampec'); }); on('catalog', k => unlock(k));
export const medal = k => S.race[k] ? MED[S.race[k].m] : '';
