// Inici guiat: una acció cada vegada, amb la tecla i una barra que s'omple mentre la fas.
import { S, G, on, emit, save } from './state.js';
import { F } from './fx.js';
import { held, key } from './input.js';
import { sfx } from './audio.js';
import * as SP from './space.js'; import * as SU from './surface.js';
let yaw = 0, pit = 0, acc = 0, out = 0, mined = 0, spec = 0, dron = 0;
on('mined', () => mined = 1); on('species', () => spec = 1); on('kill', t => { if (t === 'dron') dron = 1; });
const T = (pc, mob) => () => G.touch ? mob : pc();
// w: on s'ha de ser (nau a l'espai, planeta, a peu). p: progrés de 0 a 1.
const STEPS = [
  { w: 'space', t: T(() => 'Mou el ratolí per girar la nau', 'Mou la palanca per girar la nau'), p: () => { acc += Math.abs(F.yaw - yaw) + Math.abs(F.pit - pit); return acc / 1.1; } },
  { w: 'space', t: T(() => `Mantén ${key('fwd')} per donar gas`, 'Prem + per donar gas'), p: () => F.thr / .85 },
  { w: 'space', t: T(() => `Mantén ${key('boost')} per posar el turbo`, 'Mantén el turbo'), p: dt => { if (F.boost > .4) acc += dt; return acc; } },
  { w: 'space', a: () => { dron = 0; SP.spawnDron(); }, t: T(() => `Apunta al dron i dispara amb ${key('fire')}`, 'Apunta al dron i dispara'), p: () => { if (!dron && !SP.hasDron()) SP.spawnDron(); return dron ? 1 : 0; } },
  { w: 'space', a: () => { G.target = 'verdaia'; }, t: T(() => `Prem ${key('drive')} per saltar fins a Verdaia. En arribar, prem ${key('use')} per entrar-hi`, 'Prem el salt per anar a Verdaia. En arribar, entra-hi'), p: () => 0 },
  { w: 'planet', t: T(() => `Baixa a poc a poc i prem ${key('use')} per aterrar`, 'Baixa a poc a poc i prem Aterrar'), p: () => SU.world()?.land ? 1 : 0 },
  { w: 'planet', t: T(() => `Prem ${key('use')} per sortir de la nau`, 'Prem Sortir de la nau'), p: () => G.mode === 'foot' && !SU.P.cut ? 1 : 0 },
  { w: 'foot', t: T(() => `Salta amb ${key('jump')} i, a l’aire, mantén la tecla per volar`, 'Salta i torna a mantenir el botó per volar'), p: dt => { if (SU.P.on) acc += dt; return acc / .7; } },
  { w: 'foot', a: () => { spec = 0; }, t: T(() => `Mira una planta o un animal i mantén ${key('scan')} per escanejar-lo`, 'Mira una planta o un animal i mantén l’escàner'), p: () => spec ? 1 : G.scanK * .95 },
  { w: 'foot', a: () => { mined = 0; }, t: T(() => `Busca un cristall que brilli i mantén ${key('fire')} per picar-lo`, 'Busca un cristall que brilli i mantén el raig'), p: () => mined ? 1 : SU.world()?.aim ? 1 - SU.world().aim.hp : 0 },
];
export const guiding = () => S.tut >= 0 && S.tut < STEPS.length;
export function skip() { S.tut = -1; S.redo = 0; out = 0; SP.dropDron(); save(); }
export function restart() { S.tut = 0; S.redo = 1; ready = -1; acc = 0; out = 0; save(); }
let ready = -1;
export function guide(dt) { // retorna { t, k, ok } o null
  if (!guiding() || G.menu) return null;
  if (out > 0) { out -= dt; if (out <= 0) { S.tut++; acc = 0; if (S.tut >= STEPS.length) { S.tut = -1; const pay = !S.tips.tut; S.tips.tut = 1; S.redo = 0; if (pay) S.cr += 150; sfx.ok(); emit('card', 'Ja en saps', pay ? 'Guia acabada · +150 cr' : 'Guia acabada'); emit('say', 'Brúixola', 'La resta te l’ensenyarà el camí. Segueix el feix de llum fins al temple.', 5); } save(); } yaw = F.yaw; pit = F.pit; return { t: txt, k: 1, ok: 1, i: S.tut, n: STEPS.length }; }
  let s = STEPS[S.tut];
  // Si ja ha entrat al planeta pel seu compte, els passos de l'espai es donen per fets.
  if (G.planet && S.redo && S.tut < 4) return { t: 'Torna a l’espai per començar la guia', k: 0 };
  if (G.planet && s.w === 'space') { while (STEPS[S.tut].w === 'space') S.tut++; s = STEPS[S.tut]; acc = 0; SP.dropDron(); }
  if (ready !== S.tut) { ready = S.tut; acc = 0; s.a?.(); yaw = F.yaw; pit = F.pit; }
  let t = s.t(), k = 0;
  if (s.w !== 'space' && !G.planet) t = STEPS[4].t(); else if (s.w === 'foot' && G.mode === 'fly') t = STEPS[SU.world()?.land === 2 ? 6 : 5].t(); else k = Math.max(0, Math.min(1, s.p(dt)));
  yaw = F.yaw; pit = F.pit; txt = t; if (k >= 1) { out = .8; sfx.tick(1); sfx.pick(); }
  return { t, k, i: S.tut, n: STEPS.length };
}
let txt = '';
