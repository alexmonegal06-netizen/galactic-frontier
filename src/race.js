// Curses d'anelles: un recorregut a cada planeta. Cada anella refreda el turbo.
import * as T from 'three';
import { S, G, emit, save } from './state.js';
import { rng, V, clamp } from './util.js';
import { F, cool, segHit } from './fx.js';
import { sfx } from './audio.js';
export const MED = ['', 'bronze', 'plata', 'or'], PRIZE = [0, 150, 350, 700];
const mat = c => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.7), transparent: true, opacity: .9, fog: false }), geo = new T.TorusGeometry(13, .75, 8, 40), thin = new T.TorusGeometry(15.4, .16, 6, 40);
export function makeRace(W, ground, seed) {
  const g = new T.Group(), P = [], o = W.k === 'orfe', N = 14; let r, a, x, z;
  // A Orfe el recorregut ha d'esquivar el Far, que empeny la nau enfora.
  for (let s = 0, ok = 0; !ok && s < 200; s++) { const q = rng(seed + s * 7); let A = q() * 6.28, X = o ? -330 : 60, Z = o ? 300 : 260; ok = 1; for (let i = 0; i < N && ok; i++) { q(); if (o && Math.hypot(X, Z) < 230) ok = 0; if (i < N - 1) { A += (q() - .5) * 1.35; const d = 185 + q() * 60; X -= Math.sin(A) * d; Z -= Math.cos(A) * d; } } r = rng(seed + s * 7); }
  a = r() * 6.28; x = W.site.x + (o ? -330 : 60); z = W.site.z + (o ? 300 : 260); const wy = W.c.water.y;
  for (let i = 0; i < N; i++) { let y = wy; for (const [q, w] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30], [Math.sin(a) * 85, Math.cos(a) * 85]]) y = Math.max(y, ground(x + q, z + w)); y += 24 + r() * 26; if (i) y = clamp(y, P[i - 1].y - 45, P[i - 1].y + 60); P.push(V(x, y, z)); if (i < N - 1) { a += (r() - .5) * 1.35; const d = 185 + r() * 60; x -= Math.sin(a) * d; z -= Math.cos(a) * d; } }
  // cap tram pot tallar una muntanya
  for (let k = 0; k < 6; k++) for (let i = 0; i < N - 1; i++) for (const t of [.25, .5, .75]) { const A = P[i], B = P[i + 1], h = Math.max(wy, ground(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t)) + 14, y = A.y + (B.y - A.y) * t; if (y < h) { A.y += (h - y) * .7; B.y += (h - y) * .7; } }
  let len = 0; for (let i = 1; i < N; i++) len += P[i].distanceTo(P[i - 1]); const M = [mat('#7ef7d4'), mat('#f0614a'), mat('#ece4d6')]; M[2].opacity = .4;
  const rings = P.map((p, i) => { const m = new T.Group(); m.add(new T.Mesh(geo, M[0]), new T.Mesh(thin, M[2])); m.position.copy(p); m.lookAt(i < N - 1 ? P[i + 1] : p.clone().multiplyScalar(2).sub(P[i - 1])); g.add(m); return m; });
  const R = { g, P, N, len, on: 0, i: 0, t: 0, lim: [0, len / 52, len / 78, len / 120], last: V(), end: 0 };
  R.pos = () => R.on ? P[R.i] : P[0];
  R.stop = m => { R.on = 0; R.i = 0; G.race = null; R.wait = 4; if (m) emit('toast', m); };
  R.tick = (dt, fly) => {
    R.wait = Math.max(0, (R.wait || 0) - dt); rings.forEach((m, i) => { m.visible = R.on ? i >= R.i && i < R.i + 3 : i === 0; m.children[0].material = M[R.on && i === R.i ? 1 : i === R.i + 1 || !R.on ? 0 : 2]; m.children[1].rotation.z += dt; const s = i === R.i && R.on ? 1 + Math.sin(G.time * 6) * .04 : 1; m.scale.setScalar(s); });
    if (!fly) { if (R.on) R.stop('Cursa abandonada'); R.last.copy(F.p); return; }
    const hit = !R.wait && segHit(R.last, F.p, P[R.i], 15.5); R.last.copy(F.p);
    if (R.on) { R.t += dt; if (R.t > R.lim[1]) { sfx.no(); R.stop('S’ha acabat el temps. Torna a l’anella de sortida quan vulguis.'); return; } G.race = { t: R.t, i: R.i, n: N, lim: R.lim }; if (F.p.distanceTo(P[R.i]) > 900) { R.stop('T’has allunyat massa del recorregut'); return; } }
    if (!hit) return; if (!R.on) { R.on = 1; R.t = 0; R.i = 1; sfx.ok(); emit('raceon', R); return; }
    cool(.3); sfx.ping(R.i / N); sfx.pick(); G.shake = Math.max(G.shake, .15); if (++R.i < N) return;
    const m = R.t <= R.lim[3] ? 3 : R.t <= R.lim[2] ? 2 : 1, old = S.race[W.k]; const om = old?.m || 0, cr = m > om ? PRIZE[m] - PRIZE[om] : 0; S.race[W.k] = { m: Math.max(m, om), t: Math.min(R.t, old?.t ?? 1e9) }; S.cr += cr; save(); emit('raceend', { t: R.t, m, cr, best: !old || R.t < old.t }); R.stop();
  };
  R.dispose = () => M.forEach(m => m.dispose()); return R;
}
