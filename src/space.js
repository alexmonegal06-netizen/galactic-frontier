import * as T from 'three';
import { V, clamp, damp, lerp, sstep, rng, hash2 } from './util.js';
import { PLA, SIG } from './data.js';
import * as Mo from './models.js';
import { S, G, emit, give, save, misMax, dif } from './state.js';
import { I, held, hit, key } from './input.js';
import { sfx, motif } from './audio.js';
import { loot, makeFx, cam, F, flight, shipPose, chase, face, segHit, dust, fov } from './fx.js';
import { makeTraffic } from './traffic.js';
let tr = null; export const traffic = () => tr;
export const scene = new T.Scene(); export const STA = V(4750, 170, 2350); const FIELD = V(1500, 0, 3300);
export const PW = [{ id: 'mestral', n: 'Nau abandonada', p: V(900, 260, 5600) }, { id: 'gavina', n: 'Nau abandonada', p: V(-5100, -180, 1300) }, { id: 'xaloc', n: 'Nau abandonada', p: V(4600, 500, -4200) }];
let fx, sh, sky, st, du, sta, sun, sunL, amb, asts = [], astM = [], foes = [], gal, cool = 0, side = 1, noHit = 9, lead = null, amT = 100, buoy, belt = 0; export const pl = {};
const v = V(), w = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), UP = V(0, 1, 0);
export const maxSh = () => [60, 95, 140, 200][S.up.escut];
export const foesN = () => foes.length;
export function init(R) {
  const bake = new T.Scene(); bake.add(Mo.nebula()); const rt = new T.WebGLCubeRenderTarget(G.touch ? 512 : 1024, { type: T.HalfFloatType }), cc = new T.CubeCamera(1, 200, rt); cc.update(R, bake); scene.background = rt.texture; scene.backgroundIntensity = 1.25;
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float s=smoothstep(.75,.95,dot(p,normalize(vec3(.6,.5,.4))));gl_FragColor=vec4(mix(vec3(.05,.07,.1),vec3(.35,.42,.5),p.y*.5+.5)+vec3(2.6,2.2,1.8)*s+vec3(.1,.3,.28)*smoothstep(.2,.0,abs(p.y)),1.);}' })));
  const pm = new T.PMREMGenerator(R); G.env = pm.fromScene(es, .03).texture; scene.environment = G.env; scene.environmentIntensity = .55;
  sky = Mo.stars(G.touch ? 3200 : 5200); scene.add(sky); sky.renderOrder = -2;
  sun = new T.Group(); sun.add(new T.Mesh(new T.SphereGeometry(620, 32, 20), new T.MeshBasicMaterial({ color: new T.Color(6, 4.6, 3.2) })), Mo.spr(Mo.GT, '#ffc890', 7000, .85), Mo.spr(Mo.GT, '#ff9a60', 16000, .3)); scene.add(sun);
  sunL = new T.DirectionalLight('#fff0dc', 2.5); amb = new T.HemisphereLight('#6fa0a8', '#3a2030', .35); scene.add(sunL, sunL.target, amb);
  for (const k in PLA) { const o = Mo.planet(PLA[k], PLA[k].r); o.position.set(...PLA[k].pos); o.u.sun.value.copy(o.position).negate().normalize(); scene.add(o); pl[k] = o; }
  sta = Mo.station(); sta.position.copy(STA); scene.add(sta);
  const r = rng(12); for (let k = 0; k < 3; k++) { const n = 60, im = new T.InstancedMesh(Mo.rockGeo(k * 5 + 1), Mo.M.rock, n); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = 160 + r() ** .7 * 780; const o = { p: V(Math.cos(a) * d, (r() - .5) * 260, Math.sin(a) * d).add(FIELD), s: 6 + r() ** 4 * 52, a: r() * 6, w: (r() - .5) * .3, k, i, hp: 0, ax: V(r() - .5, r() - .5, r() - .5).normalize() }; o.hp = 20 + o.s * 2; o.on = true; asts.push(o); } im.frustumCulled = false; scene.add(im); astM.push(im); }
  PW.forEach((o, i) => { const m = Mo.wreck(); m.position.copy(o.p); m.rotation.set(i, i * 2, .5); m.scale.setScalar(1.6); scene.add(m); o.m = m; });
  buoy = new T.Group(); buoy.add(Mo.spr(Mo.GT, '#ffe08a', 40), new T.Mesh(new T.OctahedronGeometry(5), new T.MeshStandardMaterial({ color: '#e9e0d0', flatShading: true }))); scene.add(buoy);
  sh = Mo.ship(); scene.add(sh); du = dust(); scene.add(du); fx = makeFx(scene); gal = Mo.galaxy(); gal.position.set(-26000, 21000, -52000); gal.scale.setScalar(190); gal.rotation.set(1.25, 0, -.35); scene.add(gal); astDraw(0); setGal(S.end === 'respondre' ? 1 : 0);
}
export const setGal = k => { gal.visible = k > 0; gal.pts.material.opacity = k * .55; gal.pts.material.size = 26 * 190 / 7; gal.core.material.opacity = k * .8; };
function astDraw(dt) { for (const o of asts) { o.a += o.w * dt; q.setFromAxisAngle(o.ax, o.a); m4.compose(o.p, q, v.setScalar(o.on ? o.s : .001)); astM[o.k].setMatrixAt(o.i, m4); } astM.forEach(m => m.instanceMatrix.needsUpdate = true); }
export function place(from) {
  foes.forEach(f => scene.remove(f.m)); foes = []; tr?.drop(); clearShots(); F.heat = F.hot = 0; G.combat = 0; F.st.x = F.st.y = 0; F.boost = 0; G.drive = 0;
  if (PLA[from]) { const o = pl[from], d = v.copy(o.position).negate().normalize().add(w.set(.25, .3, .2)).normalize(); F.p.copy(o.position).addScaledVector(d, PLA[from].r * 1.75); face(w.copy(d)); F.v = 130; F.thr = .6; }
  else if (from === 'sta') { F.p.copy(STA).add(v.set(-150, 20, 120)); face(w.set(...PLA.verdaia.pos).sub(F.p)); F.v = 30; F.thr = .3; }
  else { F.p.set(4300, 190, 2620); v.set(...PLA.verdaia.pos); F.p.sub(v).multiplyScalar(2.1).add(v); face(w.set(...PLA.verdaia.pos).sub(F.p)); F.v = 40; F.thr = .35; }
  noHit = 9; amT = 90 + Math.random() * 60;
}
// hp vida, r radi, v velocitat, w gir, d dany, n trets per ràfega, c descans, near distància de maniobra
const FT = {
  pirata: { n: 'Pirata', hp: 34, r: 5, v: 96, w: 1.45, d: 5, b: 4, c: 1.7, near: 85, cr: 55 }, vespa: { n: 'Vespa', hp: 18, r: 4, v: 150, w: 2.3, d: 3, b: 3, c: 1.1, near: 60, cr: 40 },
  cuirassat: { n: 'Cuirassat', hp: 260, r: 8, v: 66, w: .95, d: 13, b: 3, c: 1.7, near: 170, cr: 190, slow: 1 }, minador: { n: 'Minador', hp: 60, r: 5.5, v: 118, w: 1.1, d: 4, b: 3, c: 2.2, near: 150, cr: 110 },
  dron: { n: 'Dron de pràctiques', hp: 24, r: 7, v: 26, w: .5, d: 0, b: 1, c: 1e9, near: 1, cr: 0, slow: 1 },
  alfa: { n: 'Buit alfa', hp: 260, r: 12, v: 60, w: .7, d: 9, b: 4, c: .9, near: 190, cr: 400, slow: 1 }, voraç: { n: 'Capità Voraç', hp: 900, r: 17, v: 70, w: .75, d: 9, b: 7, c: 1, near: 260, cr: 1500, slow: 1 },
};
export function spawnFoe(p, o = {}) {
  const t = o.t || (o.big ? 'alfa' : 'pirata'), c = FT[t], m = t === 'pirata' || t === 'alfa' ? Mo.pirate(t === 'alfa') : Mo.foe(t), hp = c.hp * dif().hp * (c.slow ? 1 : 1 + S.frag.length * .28); m.position.copy(p); scene.add(m);
  const f = { m, t, c, p: p.clone(), q: new T.Quaternion(), v: 60, hp, mx: hp, cd: 1 + Math.random() * 2, st: 0, tm: 0, big: c.slow, r: c.r, d: V(), home: o.home, n: o.n || c.n, sp: 4, w: Math.random() * 6 }; if (t === 'voraç') { f.gen = m.gens.map(g => ({ g, hp: 150, p: V() })); f.ph = 0; boss = f; } foes.push(f); return f;
}
export const spawnDron = () => { spawnFoe(ahead(300, 60), { t: 'dron' }); }; export const hasDron = () => foes.some(f => f.t === 'dron');
export function dropDron() { foes = foes.filter(f => f.t !== 'dron' || (scene.remove(f.m), 0)); }
// Barreja d'enemics segons com va la partida.
const mix = i => { const r = Math.random(), l = S.frag.length + (S.rep > 6) + (S.rep > 14); if (i === 0 && l > 1 && r < .35) return 'cuirassat'; if (l > 0 && r < .55) return 'vespa'; if (l > 1 && r < .75) return 'minador'; return 'pirata'; };
let boss = null; export const bossInfo = () => boss && foes.includes(boss) ? { n: boss.n, k: boss.hp / boss.mx, g: boss.gen.filter(g => g.hp > 0).length } : null;
export const LAIR = V(-1200, 500, -5200);
function ahead(d, s) { return v.copy(F.p).addScaledVector(F.fwd, d).add(w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(s)).clone(); }
export function ambush(n, t) { for (let i = 0; i < n; i++) { const k = mix(i); spawnFoe(ahead(650, 260), { t: k }); if (k === 'vespa') spawnFoe(ahead(680, 260), { t: k }); } G.combat = 6; sfx.no(); emit('say', 'Brúixola', t); }
export function damage(n) { if (G.god || !n) return; n *= dif().dmg; noHit = 0; G.hurt = 1; sfx.hurt(); G.shake = Math.min(1, G.shake + .25); const a = Math.min(G.sh, n); G.sh -= a; S.hull -= (n - a); if (S.hull <= 0) { S.hull = 0; fx.boom(F.p, 1.6); sh.visible = false; emit('dead', 'nau'); } }
export function bodies() { return Object.keys(PLA).filter(k => !PLA[k].hidden || S.frag.length === 3).map(k => ({ id: k, n: PLA[k].n, p: pl[k].position, r: PLA[k].r })); }
export const dress = () => sh.dress();
export function targets() { const a = [...bodies(), { id: 'sta', n: 'Estació Llindar', p: STA, r: 70 }, { id: 'camp', n: 'Camp d’asteroides', p: FIELD, r: 200 }]; PW.forEach(o => { if (S.seen['w_' + o.id] || S.want === o.id || F.p.distanceTo(o.p) < 2600) a.push({ id: o.id, n: S.want === o.id ? 'Nau de la Mestral' : o.n, p: o.p, r: 30 }); }); const b = S.ms.find(m => m.t === 'paquet' && !m.ok); if (S.lair && !foes.includes(boss)) a.push({ id: 'cau', n: 'Cau d’en Voraç', p: LAIR, r: 60 }); if (b) a.push({ id: 'boia', n: 'Boia d’entrega', p: V(...b.pos), r: 20 }); return a; }
export const getT = () => targets().find(t => t.id === G.target);
function drive(dt) {
  const t = getT(); if (!t) { stop(); return; } const d = F.p.distanceTo(t.p), sd = t.r * 1.25 + 150; const dir = v.copy(t.p).sub(F.p).normalize();
  for (const b of [{ p: sun.position, r: 1000 }, ...bodies(), { p: STA, r: 90 }]) { if (b.id === t.id || (b.p === STA && t.id === 'sta')) continue; w.copy(b.p).sub(F.p); const al = w.dot(dir); if (al > 0 && al < d && w.length() < b.r + 3400) { const off = w.addScaledVector(dir, -al), l = off.length(); if (l < b.r * 1.6) { if (l < 1) off.set(0, -1, 0); dir.addScaledVector(off.normalize(), -(1 - l / (b.r * 1.6)) * 1.6).normalize(); } } }
  const yw = Math.atan2(-dir.x, -dir.z), pt = Math.asin(clamp(dir.y, -1, 1)); let dy = (yw - F.yaw) % 6.28318; if (dy > Math.PI) dy -= 6.28318; if (dy < -Math.PI) dy += 6.28318; const k = 1 - Math.exp(-3.2 * dt); F.yaw += dy * k; F.pit += (pt - F.pit) * k; F.bank = damp(F.bank, clamp(dy, -.7, .7), 4, dt); G.dT += dt;
  const al = Math.abs(dy) + Math.abs(pt - F.pit) < .12, go = al || G.dOn; if (go && !G.dOn) { G.dOn = 1; sfx.drive(); } F.v = damp(F.v, go && G.dT > .6 ? Math.min(2600, 90 + (d - sd) * 1.5) : 30, 1.9, dt); G.drive = damp(G.drive, go ? clamp(F.v / 1800, .05, 1) : .05, 3, dt); G.shake = Math.max(G.shake, G.drive * .22);
  if (go) S.fuel = Math.max(0, S.fuel - F.v * dt * .0036 * (1 - S.up.motor * .16)); if (d < sd + 45) stop(1); else if (S.fuel <= 0) { stop(); emit('toast', 'Sense combustible: els motors normals no en gasten.'); }
}
function stop(ok) { G.drive = 0; G.dOn = 0; F.thr = .35; if (ok) { sfx.ok(); G.shake = .5; } }
export function tick(dt) {
  tr ??= makeTraffic(scene, { stops: [STA, V(...PLA.verdaia.pos).add(V(PLA.verdaia.r * 2.1, 60, PLA.verdaia.r * .8)), V(1500, 240, 2300)], bodies, puff: p => fx.puff(p, '#ff8a50', 3, 12, 3, .8), boom: p => fx.boom(p, 2.2) });
  const T0 = G.mode === 'title' || G.mode === 'end', play = G.mode === 'space'; tr.tick(dt, play); G.boss = foes.includes(boss); du.visible = !T0;
  if (play) {
    G.sh = noHit > 4 ? Math.min(maxSh(), G.sh + dt * (9 + S.up.escut * 5)) : G.sh; noHit += dt; if (S.fuel < 30) S.fuel = Math.min(30, S.fuel + dt * .5);
    const t = getT();
    if (G.drive) { drive(dt); flight(dt, { auto: 1 }); if (hit('drive') || hit('back')) stop(); }
    else { flight(dt, { turn: 1.25, max: 95 + S.up.motor * 14, boost: 170 + S.up.motor * 55 });
      if (hit('drive') || I.jq) { I.jq = 0; if (!t) emit('toast', `Tria un destí al mapa (${key('menu')})`); else if (G.combat > 0) { emit('toast', 'No pots saltar en ple combat'); sfx.no(); } else if (F.p.distanceTo(t.p) < t.r * 1.25 + 420) emit('toast', 'Ja hi ets a tocar'); else if (S.fuel < 3) { emit('toast', 'Falta combustible. Se’n recarrega una mica sol.'); sfx.no(); } else { G.drive = .05; G.dT = 0; G.dOn = 0; } } }
    // xocs
    for (const b of [...bodies(), { p: sun.position, r: 700, sun: 1 }]) { const d = F.p.distanceTo(b.p), m = b.r * 1.07 + 12; if (d < m) { F.p.sub(b.p).setLength(m).add(b.p); if (b.sun) damage(30 * dt); } }
    if (F.p.distanceTo(STA) < 66) { F.p.sub(STA).setLength(66).add(STA); F.v *= .5; }
    if (F.p.distanceTo(FIELD) < 1300) for (const a of asts) if (a.on && F.p.distanceToSquared(a.p) < (a.s + 3) ** 2) { F.p.sub(a.p).setLength(a.s + 5).add(a.p); damage(8 + F.v * .06); F.v *= .3; F.thr *= .4; }
    guns(dt); missiles(dt); foeTick(dt); story(dt); shipPose(sh, dt); chase(dt);
  } else if (G.mode === 'dead') { foeTick(dt); fov(70, dt); }
  if (F.p.distanceTo(FIELD) < 5000 || T0) astDraw(dt); sta.rotation.y += dt * .03; sky.position.copy(cam.position); sky.material.uniforms.px.value = G.pr;
  for (const k in pl) { pl[k].ball.rotation.y += dt * .006; if (PLA[k].hidden) pl[k].visible = S.frag.length === 3; } const b = S.ms.find(m => m.t === 'paquet' && !m.ok); buoy.visible = !!b; if (b) { buoy.position.set(...b.pos); buoy.rotation.y += dt; }
  const c = T0 ? cam.position : F.p; sunL.position.copy(c).addScaledVector(v.copy(c).normalize(), -400); sunL.target.position.copy(c); gal.rotation.y += dt * .004;
  du.tick(dt, F.v); fx.tick(dt, bolt);
}
function guns(dt) {
  cool -= dt; lead = null; let best = Math.cos(G.touch ? .24 : .13), dmg = [9, 13, 18, 25][S.up.armes]; if (G.drive) return;
  for (const f of foes) { const d = f.p.distanceTo(F.p); if (d > 900) continue; v.copy(f.p).addScaledVector(f.vel || w.set(0, 0, 0), d / 700); const a = v.clone().sub(F.p).normalize().dot(F.fwd); if (a > best) { best = a; lead = { f, p: v.clone() }; } }
  if (held('fire') && cool <= 0) { cool = .17 - S.up.armes * .018; side = -side; const g = w.set(side * 4.1, -.4, -2).applyQuaternion(F.q).add(F.p).clone(), a = lead ? lead.p : v.copy(F.p).addScaledVector(F.fwd, 700).clone(); fx.shoot(g, a.clone().sub(g).normalize(), 700 + F.v, false, dmg, 1.4); sfx.laser(); }
}
function bolt(b, p0) {
  if (b.foe) { if (G.mode === 'space' && segHit(p0, b.p, F.p, 4.2)) { damage(b.dmg); fx.puff(b.p, '#8ff0ff', 8, 20, 1.4, .3); return true; } return false; }
  for (const m of shots) if (m.foe && segHit(p0, b.p, m.p, 3.4)) { m.l = 0; fx.boom(m.p, .5); G.hitm = 1; return true; }
  for (const m of mines) if (segHit(p0, b.p, m.p, 5)) { m.l = 0; fx.boom(m.p, .8); G.hitm = 1; return true; }
  for (const f of foes) {
    if (f.gen) for (const g of f.gen) if (g.hp > 0 && segHit(p0, b.p, g.p, 6)) { g.hp -= b.dmg; fx.puff(b.p, '#8fd8ff', 8, 26, 1.6, .35); sfx.hit(); G.hitm = 1; if (g.hp <= 0) genDown(f, g); return true; }
    if (segHit(p0, b.p, f.p, f.r)) { hurtFoe(f, b.dmg, b.p); return true; }
  }
  if (b.p.distanceToSquared(FIELD) < 1.7e6) for (const a of asts) if (a.on && segHit(p0, b.p, a.p, a.s * .95)) { a.hp -= b.dmg; fx.puff(b.p, '#ffd0a0', 5, 16, 1.4, .4); G.hitm = 1; if (a.hp <= 0) { a.on = false; fx.boom(a.p, a.s / 22); const n = give(Math.random() < .35 ? 'cristall' : 'ferrita', 2 + a.s / 9 | 0); if (n) loot(scene, a.p, '#ffd0a0', n + 2, 1.1); emit('mined'); emit('toast', n ? `+${n} minerals a la bodega` : 'Bodega plena'); if (n) sfx.pick(); setTimeout(() => { a.on = true; a.hp = 20 + a.s * 2; }, 180000); } return true; }
  return false;
}
const shielded = f => f.gen?.some(g => g.hp > 0);
function hurtFoe(f, d, p) { const sd = shielded(f); f.hp -= sd ? d * .08 : d; f.hit = .12; fx.puff(p, sd ? '#6fc0ff' : '#ffb060', 6, 24, 1.3, .3); sfx.hit(); G.hitm = 1; if (sd) { f.m.bub.material.uniforms.k.value = 3; if (!S.tips.gen) { S.tips.gen = 1; emit('say', 'Brúixola', 'L’escut ho para tot. Rebenta-li primer els dos generadors blaus.'); } } if (f.hp <= 0) kill(f); }
function genDown(f, g) { g.g.visible = false; fx.boom(g.p, 1.2); const n = f.gen.filter(g => g.hp > 0).length; emit('toast', n ? 'Un generador menys' : 'Escut a terra. Ara!'); if (!n) sfx.ok(); }
function kill(f) {
  if (!foes.includes(f)) return; foes.splice(foes.indexOf(f), 1); scene.remove(f.m); fx.boom(f.p, f.t === 'voraç' ? 4.5 : f.big ? 2.4 : 1.1); f.dead = 1; if (f.t === 'dron') { emit('kill', 'dron'); sfx.ok(); G.combat = 0; return; } const c = Math.round((f.c.cr + (f.big ? 0 : S.frag.length * 20)) * dif().cr); S.cr += c; S.st.kills++; S.rep++; if (f.t === 'cuirassat' || f.t === 'alfa') S.st.heavy++; emit('kill', f.t); emit('toast', `${f.n} fora de combat · +${c} cr`);
  if (S.mis < misMax() && Math.random() < (f.big ? 1 : .35)) { S.mis++; emit('toast', 'Has recuperat un míssil'); }
  if (f.t === 'voraç') { boss = null; S.st.boss++; shots.forEach(m => m.l = 0); emit('boss'); } if (!foes.length) { G.combat = 1.5; emit('clear'); save(); }
}
// Míssils (teus i d'ells) i mines.
let shots = [], mines = []; export const lock = { f: null, t: 0 }; let al = 0; export const threat = () => shots.some(m => m.foe && m.p.distanceToSquared(F.p) < 250000);
function clearShots() { [...shots, ...mines].forEach(m => scene.remove(m.m)); shots = []; mines = []; lock.f = null; lock.t = 0; boss = null; }
function launch(p, dir, foe, tg) { const m = Mo.missile(foe); m.scale.setScalar(foe ? 1.6 : 1.1); m.position.copy(p); scene.add(m); shots.push({ m, p: p.clone(), d: dir.clone().normalize(), v: foe ? 90 : F.v + 60, foe, tg, l: foe ? 9 : 5 }); sfx.missile(); }
function missiles(dt) {
  let b = null, bs = Math.cos(G.touch ? .3 : .2); for (const f of foes) { v.copy(f.p).sub(F.p); const d = v.length(); if (d > 1100) continue; const a = v.dot(F.fwd) / d; if (a > bs) { bs = a; b = f; } }
  if (b !== lock.f) { lock.f = b; lock.t = 0; } if (b && S.mis > 0) { const o = lock.t; lock.t = Math.min(1, o + dt / .7); if (o < 1 && lock.t >= 1) { sfx.lock(); if (!S.tips.lk) { S.tips.lk = 1; emit('say', 'Brúixola', G.touch ? 'Blanc fixat. Prem el botó del míssil.' : `Blanc fixat. ${key('missile')} per llançar un míssil.`); } } } else lock.t = 0;
  if (hit('missile') && !G.drive) { if (!S.mis) { emit('toast', 'No et queden míssils. En venen a l’estació.'); sfx.no(); } else if (lock.t < 1) { emit('toast', b ? 'Encara no el tens fixat' : 'Cap blanc al davant'); sfx.no(); } else { S.mis--; launch(w.set(0, -1.4, -2).applyQuaternion(F.q).add(F.p), F.fwd, 0, b); G.shake = Math.max(G.shake, .3); lock.t = -1; } }
  for (const m of shots) {
    m.l -= dt; const tp = m.foe ? F.p : foes.includes(m.tg) ? m.tg.p : null; if (tp) { v.copy(tp).sub(m.p); const L = v.length(); v.divideScalar(L || 1); const tr = (m.foe ? 1.15 : 3.4) * dt, an = m.d.angleTo(v); if (an > 1e-3) m.d.lerp(v, Math.min(1, tr / an)).normalize(); }
    m.v = damp(m.v, m.foe ? 205 : 520, 1.6, dt); w.copy(m.p); m.p.addScaledVector(m.d, m.v * dt); m.m.position.copy(m.p); m.m.lookAt(v.copy(m.p).sub(m.d)); fx.puff(m.p, m.foe ? '#ff7040' : '#9ff0e0', 1, 3, 2.4, .7);
    if (m.foe) { if (segHit(w, m.p, F.p, 5)) { m.l = 0; fx.boom(m.p, .8); damage(24); } } else for (const f of foes) { const g = f.gen?.find(g => g.hp > 0 && segHit(w, m.p, g.p, 9)); if (g) { m.l = 0; fx.boom(m.p, 1); g.hp -= 100; if (g.hp <= 0) genDown(f, g); break; } if (segHit(w, m.p, f.p, f.r + 2)) { m.l = 0; fx.boom(m.p, 1); hurtFoe(f, 80 + S.up.armes * 30, m.p); break; } }
  }
  for (const m of mines) { m.l -= dt; m.m.rotation.y += dt * 2; const d = m.p.distanceTo(F.p); if (m.l < 24 && d < 26) { m.l = 0; fx.boom(m.p, 1.1); damage(20); } }
  shots = shots.filter(m => m.l > 0 || (scene.remove(m.m), 0)); mines = mines.filter(m => m.l > 0 || (scene.remove(m.m), 0)); if (threat() && (al -= dt) < 0) { al = .5; sfx.alarm(); }
}
function foeTick(dt) {
  G.combat = Math.max(0, G.combat - dt);
  for (const f of foes) {
    if (f.t === 'dron') { f.a = (f.a ?? 0) + dt; if (f.p.distanceTo(F.p) > 900) f.p.copy(ahead(320, 60)); f.vel = w.set(Math.cos(f.a * .9), Math.sin(f.a * 1.3) * .5, 0).applyQuaternion(cam.quaternion).multiplyScalar(22).clone(); f.p.addScaledVector(f.vel, dt); f.m.position.copy(f.p); f.m.rotation.y += dt; f.m.jets.forEach(j => j.visible = false); continue; }
    const d = f.p.distanceTo(F.p); f.tm -= dt; f.cd -= dt; const C = f.c; f.hit = Math.max(0, (f.hit || 0) - dt);
    if (f.tgt) { // assetja una nau de pas fins que hi arribes
      if (d < 620 || f.hit > 0) foes.forEach(o => o.tgt = null);
      else { f.ph0 += dt * .8; v.copy(f.tgt.p).add(w.set(Math.cos(f.ph0) * 95, Math.sin(f.ph0 * 1.7) * 34, Math.sin(f.ph0) * 95)); w.copy(v).sub(f.p); f.vel = w.clone().clampLength(0, 130); f.p.addScaledVector(f.vel, dt); m4.lookAt(UP.clone().set(0, 0, 0), w.copy(f.tgt.p).sub(f.p), v.set(0, 1, 0)); q.setFromRotationMatrix(m4); f.q.rotateTowards(q, dt * 3); if (f.cd <= 0 && d < 2400) { f.cd = .5 + Math.random() * .8; fx.shoot(f.p.clone(), w.copy(f.tgt.p).sub(f.p).normalize().clone(), 400, true, 0, 1.8); } f.m.position.copy(f.p); f.m.quaternion.copy(f.q); if (d < 1500) G.combat = Math.max(G.combat, 2); continue; }
    }
    if (d < 1500 && G.mode === 'space') G.combat = Math.max(G.combat, 2); else if (f.home && d > 1700) { v.copy(f.home).sub(f.p); if (v.length() < 200) f.d.set(Math.random() - .5, 0, Math.random() - .5); else f.d.copy(v); f.st = 2; }
    if (d < 1500 && f.st === 2) f.st = 0;
    if (f.st === 0) { f.d.copy(F.p).addScaledVector(F.vel, Math.min(1.2, d / 420)).sub(f.p); if (d < C.near) { f.st = 1; if (f.t === 'minador' && mines.length < 14) for (let i = 0; i < 3; i++) { const m = Mo.mine(), p = f.p.clone().add(w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(60)); m.position.copy(p); scene.add(m); mines.push({ m, p, l: 25 }); } f.tm = 1.6 + Math.random() * 1.5; f.d.set(Math.random() - .5, (Math.random() - .5) * .7, Math.random() - .5).normalize().addScaledVector(v.copy(f.p).sub(F.p).normalize(), .5); } } else if (f.st === 1 && f.tm <= 0) f.st = 0;
    const dir = v.copy(f.d).normalize(); m4.lookAt(UP.clone().set(0, 0, 0), dir, w.set(0, 1, 0)); q.setFromRotationMatrix(m4); f.q.rotateTowards(q, dt * C.w); const fw = V(0, 0, -1).applyQuaternion(f.q); const a = fw.dot(dir);
    f.v = damp(f.v, (C.v + (C.slow ? 0 : (f.st === 1 ? 50 : 0) + S.frag.length * 8)) + (d > 600 ? 90 : 0), 1.5, dt); f.vel = fw.clone().multiplyScalar(f.v); f.p.addScaledVector(f.vel, dt);
    for (const b of bodies()) if (f.p.distanceTo(b.p) < b.r + 40) f.p.sub(b.p).setLength(b.r + 40).add(b.p); for (const o of foes) if (o !== f) { const e = v.copy(f.p).sub(o.p), l = e.length(); if (l < f.r + o.r + 14 && l > .1) f.p.addScaledVector(e, dt * 2 / l * 8); }
    if (f.st === 0 && a > .985 && d < 560 && f.cd <= 0 && G.mode === 'space') { f.b = (f.b || 0) + 1; f.cd = f.b % C.b ? (C.slow ? .24 : .17) : C.c; const e = .022, dd = fw.clone().add(w.set((Math.random() - .5) * e, (Math.random() - .5) * e, (Math.random() - .5) * e)).normalize(); fx.shoot(f.p.clone().addScaledVector(fw, f.r), dd, 400, true, C.d + (C.slow ? 0 : S.frag.length), 1.8); sfx.foe(clamp(220 / d, .1, 1)); }
    if (f.t === 'vespa') { const k = G.time * 3 + f.w; f.p.addScaledVector(w.set(Math.cos(k), Math.sin(k * 1.3), 0).applyQuaternion(f.q), dt * 34); }
    f.m.position.copy(f.p); f.m.quaternion.copy(f.q); if (f.gen) bossTick(f, d, dt); else if (f.t === 'cuirassat' && G.mode === 'space' && d < 900 && (f.sp -= dt) < 0) { f.sp = 8; launch(V(0, 3, -4).applyQuaternion(f.q).add(f.p), V(0, .4, -1).applyQuaternion(f.q), 1); misTip(); } f.m.jets.forEach(j => j.scale.z = 1 + Math.random() * .3); if (f.hp < f.mx * .4 && Math.random() < dt * 14) fx.puff(f.p, '#ff6a30', 1, 5, 4, .8);
  }
  if (G.mode === 'space' && !foes.some(f => f.home) && F.p.distanceTo(FIELD) < 1500 && belt <= 0 && (S.st.lands > 0 || hunting())) { belt = 200; for (let i = 0; i < 2 + (S.rep > 6); i++) spawnFoe(v.copy(FIELD).add(w.set(Math.random() * 500 - 250, 150, Math.random() * 500 - 250)).clone(), { home: FIELD, t: (S.hunt || S.ms.some(m => m.t === 'gran')) && !i ? 'cuirassat' : mix(i) }); emit('say', 'Brúixola', 'Pirates entre les roques. Ens han vist.'); }
  if (!foes.length) { belt -= dt; if (belt > 12 && hunting()) belt = 12; } foes.forEach(f => { if (f.p.distanceTo(F.p) > 5000) { scene.remove(f.m); f.gone = 1; } }); foes = foes.filter(f => !f.gone);
}
const hunting = () => S.hunt || (S.ch.i === 0 && S.ch.on === 1) || S.ms.some(m => m.t === 'caça' || m.t === 'gran');
function misTip() { if (!S.tips.mis) { S.tips.mis = 1; emit('say', 'Brúixola', `Míssils! Dispara’ls o fuig amb ${key('boost')}.`); } }
function bossTick(f, d, dt) {
  f.m.updateMatrixWorld(); f.gen.forEach(g => { g.g.rotation.y += dt * 3; g.g.getWorldPosition(g.p); }); const s = shielded(f), k = f.m.bub.material.uniforms.k; f.m.bub.visible = s; k.value = damp(k.value, .7, 4, dt);
  if (G.mode !== 'space') return; f.sp -= dt; if (f.sp < 0 && d < 1300) { f.sp = s ? 9 : 6.5; for (const x of [-9, 9]) { const p = V(x, 3, -4).applyQuaternion(f.q).add(f.p); launch(p, V(x * .08, .35, -1).applyQuaternion(f.q), 1); } misTip(); }
  const q = f.hp / f.mx; if (f.ph < 2 && q < [.62, .3][f.ph]) { f.ph++; emit('say', 'Capità Voraç', f.ph === 1 ? 'Vespes! Mengeu-vos-el.' : 'No... Ningú no contesta aquell senyal. Ningú!'); for (let i = 0; i < 2 + f.ph; i++) spawnFoe(V(Math.random() * 80 - 40, 30, 60).applyQuaternion(f.q).add(f.p), { t: 'vespa' }); }
}
export function distress() { tr.help(ahead(1500, 300), s => Array.from({ length: 2 + (S.rep > 8) }, (_, i) => spawnFoe(w.copy(s.p).add(V(90 - i * 90, 20, 60)).clone(), { t: i ? mix(i) : 'pirata' }))); }
function story(dt) {
  if (S.lair && !foes.includes(boss) && G.mode === 'space' && !G.drive && F.p.distanceTo(LAIR) < 1500) { spawnFoe(LAIR.clone(), { t: 'voraç', home: LAIR }); sfx.horn(); emit('say', 'Capità Voraç', 'Tu ets qui va recollint trossos de senyal? S’ha acabat.'); return; }
  if (foes.length || G.drive || S.tut >= 0 || F.p.distanceTo(STA) < 900) return; amT -= dt;
  if (S.frag.length && !S.tips.amb) { S.tips.amb = 1; amT = 14; } if (amT < 0 && S.st.lands) { amT = 130 + Math.random() * 120; if (Math.random() < .5) { distress(); return; } ambush(1 + (S.rep > 4) + (S.frag.length > 1), ['Contacte hostil! Venen de cara.', 'Els Buits ens han seguit. Armes a punt.', 'Algú vol el que portem a la bodega.'][Math.random() * 3 | 0]); }
  if (S.frag.length === 3 && !S.tips.guard && F.p.distanceTo(pl.orfe.position) < 1500) { S.tips.guard = 1; const good = S.trust >= 3; ambush(good ? 2 : 3, good ? 'Els Buits! Però n’hi ha pocs… l’Ixara els ha despistat.' : 'Els Buits ens esperaven. Algú els ha venut les coordenades. L’Ixara era l’única que ho sabia.'); if (!good) spawnFoe(ahead(900, 100), { big: 1 }); else S.hull = 100; }
}
export function near() { // què hi ha a mà per a la tecla d'ús
  if (G.drive) return null; if (F.p.distanceTo(STA) < 210) return { l: 'Acoblar-se a l’estació', f: () => emit('dock') };
  for (const b of bodies()) if (F.p.distanceTo(b.p) < b.r * 1.62 + 60) return { l: 'Entrar a ' + b.n, f: () => G.combat > 0 && foes.some(f => f.p.distanceTo(F.p) < 700) ? (emit('toast', 'Primer treu-te els pirates de sobre'), sfx.no()) : emit('land', b.id) };
  const m = S.ms.find(m => m.t === 'paquet' && !m.ok); if (m && F.p.distanceTo(buoy.position) < 160) return { l: 'Entregar el paquet', f: () => emit('paquet', m) }; return tr.near();
}
export function scans() { const a = PW.filter(o => !S.seen['w_' + o.id]).map(o => ({ id: 'w_' + o.id, n: o.n, p: o.p, max: 420, wreck: 1 })); for (const b of bodies()) if (!S.seen['p_' + b.id]) a.push({ id: 'p_' + b.id, n: b.n, p: b.p, max: 2600, planet: b.id, wide: 1 }); return a; }
export function marks() { const a = []; const t = getT(); for (const x of targets()) { const d = F.p.distanceTo(x.p); a.push({ p: x.p, n: x.n, d, k: x.id === G.target ? 'tgt' : PLA[x.id] && S.frag.length < 3 && !PLA[x.id].hidden && !S.frag.includes(x.id) ? 'sig' : 'way', edge: x.id === G.target || x.id === 'boia', r: x.r }); } foes.forEach(f => a.push({ p: f.p, n: f.gen ? '' : f.n, d: f.p.distanceTo(F.p), k: 'foe', hp: f.hp / f.mx, edge: 1 })); shots.forEach(m => m.foe && a.push({ p: m.p, n: 'Míssil', d: m.p.distanceTo(F.p), k: 'foe mis', hp: 1, edge: 1 })); if (foes.includes(boss)) boss.gen.forEach(g => g.hp > 0 && a.push({ p: g.p, n: g.p.distanceTo(F.p) < 420 ? 'Generador' : '', k: 'foe gen', hp: g.hp / 150 })); if (lock.f && lock.t > 0) a.push({ p: lock.f.p, k: 'lock' + (lock.t >= 1 ? ' ok' : ''), hp: lock.t }); if (lead) a.push({ p: lead.p, k: 'lead' }); a.push(...tr.marks()); return a; }
export function titleCam(t) { const p = pl.verdaia.position, a = t * .012 + 2.42; cam.position.set(p.x + Math.cos(a) * 1050, p.y + 130, p.z + Math.sin(a) * 1050); cam.lookAt(p.x, p.y, p.z); const po = innerWidth < innerHeight; cam.rotateY(po ? 0 : .27); cam.rotateX(po ? .2 : 0); sh.visible = true; q.copy(cam.quaternion); sh.position.copy(cam.position).add(v.set(po ? 0 : 7.5, (po ? 3.6 : -1.4) + Math.sin(t * .7) * .25, -24).applyQuaternion(q)); sh.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(.18, .75 + Math.sin(t * .2) * .08, -.28 + Math.sin(t * .5) * .04))); sh.jets.forEach(j => j.scale.z = .8 + Math.random() * .1); F.p.copy(cam.position); F.v = 20; }
export function endCam(t, k) { sh.visible = true; F.p.set(3400, 1700, -8000); const g = v.copy(gal.position).sub(F.p).normalize(); sh.position.copy(F.p); sh.lookAt(w.copy(F.p).addScaledVector(g, -10)); cam.position.copy(F.p).addScaledVector(g, -26 - t * .5).add(w.set(4, 2, 0)); cam.lookAt(gal.position); if (k === 'respondre') setGal(sstep(3, 11, t)); }
