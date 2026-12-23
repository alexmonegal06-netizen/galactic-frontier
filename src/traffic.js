// Naus de pas: van i venen entre l'estació, Verdaia i el camp. S'hi pot parlar, comerciar i ajudar-les.
import * as T from 'three';
import * as Mo from './models.js';
import { S, G, emit, give, load, save, misMax, dif } from './state.js';
import { MIN } from './data.js';
import { V, damp } from './util.js';
import { F } from './fx.js';
import { sfx } from './audio.js';
const v = V(), w = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), O = V(), UP = V(0, 1, 0);
const LIST = [['carguer', 'Carguer Gavià'], ['carguer', 'Carguer Pic Negre'], ['barca', 'Barcassa Pepeta'], ['barca', 'Barcassa Tres Germans'], ['lanxa', 'Llançadora Garbí'], ['lanxa', 'Llançadora Orenga']];
const NEWS = ['A l’Ixara li agrada la gent que explica la veritat. Diuen.', 'Les coves tenen tres fanals. Si els encens tots, s’obre alguna cosa.', 'Si deixes anar el turbo quan crema, fa una empenta de regal.', 'Hi ha un animal a cada planeta que es deixa tocar. Ves-hi a poc a poc, sense córrer.', 'A Cendra, si un cuirassat s’atura i et mira, recula. No és curiositat.', 'Als Buits els fan por les llums. Per això trenquen antenes.'];
export function makeTraffic(scene, env) {
  const L = LIST.map(([t, n], i) => { const m = Mo.trader(t); scene.add(m); return { t, n, m, p: V(), q: new T.Quaternion(), v: 60, a: 0, b: 1, hp: 100, top: t === 'lanxa' ? 88 : t === 'barca' ? 48 : 60, off: V((i % 3 - 1) * 90, (i - 2.5) * 34, (i % 2 ? 1 : -1) * 70), o: i % 4, far: 0 }; });
  let help = null, foes = [];
  const st = i => env.stops[i], goal = s => v.copy(st(s.b)).add(s.off);
  L.forEach((s, i) => { s.a = i % 3; s.b = (i + 1) % 3; s.p.copy(st(s.a)).lerp(goal(s), .12 + (i * .37) % .75); s.p.addScaledVector(s.off, 1); });
  const turn = (s, to, dt, k) => { m4.lookAt(O, w.copy(to).sub(s.p), UP); q.setFromRotationMatrix(m4); s.q.rotateTowards(q, dt * k); };
  const back = s => { s.hp = 100; s.used = 0; s.o = (s.o + 1) % 4; s.a = s.b; s.b = (s.b + 1 + (Math.random() * 2 | 0)) % 3; };
  function reward(s) { const c = Math.round(160 * dif().cr); S.cr += c; S.rep++; S.st.saved = (S.st.saved || 0) + 1; if (S.mis < misMax()) S.mis++; sfx.ok(); emit('say', s.n, 'Encara som sencers! Té, això és per a tu. I si em veus a la cantina, pago jo.', 4.5); emit('toast', `Rescat · +${c} cr i un míssil`); save(); }
  return {
    L, busy: () => !!help, drop() { if (help) { help.hp = 100; help = null; foes = []; } },
    // Una nau demana ajuda: apareix al davant amb els pirates a sobre.
    help(p, spawn) { const s = L.filter(s => s.t !== 'lanxa').sort((a, b) => b.p.distanceTo(F.p) - a.p.distanceTo(F.p))[0]; s.p.copy(p); s.hp = 100; s.used = 0; help = s; foes = spawn(s); foes.forEach((f, i) => { f.tgt = s; f.ph0 = i * 2.4; }); sfx.alarm(); emit('say', s.n, 'Socors! Tenim els Buits a sobre i no portem ni un canó!', 4); },
    tick(dt, play) {
      if (help && play) {
        const s = help, on = foes.filter(f => f.tgt && !f.dead && !f.gone); s.hp -= on.length * dt * 1.05; if (on.length && Math.random() < dt * 5) env.puff(s.p);
        if (foes.every(f => f.dead || f.gone)) { help = null; if (foes.some(f => f.dead)) reward(s); foes = []; }
        else if (s.hp <= 0) { env.boom(s.p); foes.forEach(f => f.tgt = null); help = null; foes = []; emit('say', 'Brúixola', 'Hem fet tard. Els altres encara hi són.', 4); s.p.copy(st(0)).add(s.off); back(s); }
      }
      for (const s of L) {
        const g = goal(s), d = g.distanceTo(s.p), talk = play && s.p.distanceTo(F.p) < 150 && !help; if (d < 130) { back(s); continue; }
        for (const b of env.bodies()) { const e = w.copy(s.p).sub(b.p), l = e.length(); if (l < b.r * 1.25 + 60) s.p.addScaledVector(e, dt * 60 / l); }
        turn(s, g, dt, .5); s.v = damp(s.v, s === help ? 26 : talk ? 22 : s.top, 1, dt); s.p.addScaledVector(w.set(0, 0, -1).applyQuaternion(s.q), s.v * dt); s.m.position.copy(s.p); s.m.quaternion.copy(s.q); s.m.visible = s.p.distanceToSquared(F.p) < 3.6e7; s.m.jets.forEach(j => j.scale.z = .8 + Math.random() * .3);
        // Per no trobar-te mai l'espai buit, una nau llunyana passa a creuar-se amb tu.
      }
      if (play && !G.drive && !help && (this.t = (this.t ?? 12) - dt) < 0) { this.t = 40; if (!L.some(s => s.p.distanceTo(F.p) < 1700)) { const s = L.filter(s => s.p.distanceTo(F.p) > 4200)[Math.random() * 3 | 0]; if (s) { s.p.copy(F.p).addScaledVector(F.fwd, 1500).add(w.set(Math.random() - .5, .15, Math.random() - .5).multiplyScalar(900)); s.q.setFromAxisAngle(UP, Math.random() * 6.28); s.used = 0; } } }
    },
    near() {
      if (help || G.combat > 0) return null; let s = null, bd = 170; for (const x of L) { const d = x.p.distanceTo(F.p); if (d < bd) { bd = d; s = x; } } if (!s) return null; const done = () => { s.used = 1; save(); };
      if (s.used) return { l: `Saludar: ${s.n}`, f: () => { sfx.ui(); emit('say', s.n, 'Bon viatge, Esparver.', 2.5); } };
      if (s.o === 0 && S.mis < misMax() && S.cr >= 35) return { l: 'Comprar un míssil per 35 cr', f: () => { S.cr -= 35; S.mis++; sfx.pick(); emit('say', s.n, 'Ha caigut d’un camió. No preguntis.', 3); done(); } };
      if (s.o === 1 && S.fuel < 85 && S.cr >= 20) return { l: 'Omplir el dipòsit per 20 cr', f: () => { S.cr -= 20; S.fuel = 100; sfx.pick(); emit('say', s.n, 'Ple fins dalt. Condueix amb seny.', 3); done(); } };
      if (load() > 0 && s.o !== 3) { let n = 0; for (const k in S.inv) n += (S.inv[k] || 0) * MIN[k].p; n = Math.round(n * 1.25); return { l: `Vendre-li la càrrega per ${n} cr`, f: () => { S.cr += n; for (const k in S.inv) { S.st.sold += S.inv[k]; S.inv[k] = 0; } sfx.pick(); emit('say', s.n, 'Un quart més del que et paguen a l’estació. No ho diguis a l’Ixara.', 4); done(); } }; }
      return { l: `Demanar notícies: ${s.n}`, f: () => { S.news = ((S.news ?? -1) + 1) % NEWS.length; sfx.ui(); emit('say', s.n, NEWS[S.news], 5); done(); } };
    },
    marks: () => { const a = []; for (const s of L) { const d = s.p.distanceTo(F.p); if (s === help) a.push({ p: s.p, n: 'Socors', d, k: 'sos', edge: 1, hp: s.hp / 100 }); else if (d < 1500) a.push({ p: s.p, n: s.n, d, k: 'way ship' }); } return a; },
  };
}
