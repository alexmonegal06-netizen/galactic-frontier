import * as T from 'three';
import { V, clamp, damp, lerp, sstep, rng, hash2 } from './util.js';
import { PLA, SIG } from './data.js';
import * as Mo from './models.js';
import { S, G, emit, give, save } from './state.js';
import { I, held, hit, key } from './input.js';
import { sfx, motif } from './audio.js';
import { loot, makeFx, cam, F, flight, shipPose, chase, face, segHit, dust, fov } from './fx.js';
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
  foes.forEach(f => scene.remove(f.m)); foes = []; G.combat = 0; F.st.x = F.st.y = 0; F.boost = 0; G.drive = 0;
  if (PLA[from]) { const o = pl[from], d = v.copy(o.position).negate().normalize().add(w.set(.25, .3, .2)).normalize(); F.p.copy(o.position).addScaledVector(d, PLA[from].r * 1.75); face(w.copy(d)); F.v = 130; F.thr = .6; }
  else if (from === 'sta') { F.p.copy(STA).add(v.set(-150, 20, 120)); face(w.set(...PLA.verdaia.pos).sub(F.p)); F.v = 30; F.thr = .3; }
  else { F.p.set(4300, 190, 2620); v.set(...PLA.verdaia.pos); F.p.sub(v).multiplyScalar(2.1).add(v); face(w.set(...PLA.verdaia.pos).sub(F.p)); F.v = 40; F.thr = .35; }
  noHit = 9; amT = 90 + Math.random() * 60;
}
export function spawnFoe(p, o = {}) { const m = Mo.pirate(o.big); m.position.copy(p); scene.add(m); const lv = S.frag.length; foes.push({ m, p: p.clone(), q: new T.Quaternion(), v: 60, hp: (o.big ? 260 : 34 + lv * 10), mx: o.big ? 260 : 34 + lv * 10, c: 1 + Math.random() * 2, st: 0, t: 0, big: !!o.big, r: o.big ? 12 : 5, d: V(), home: o.home, n: o.n || (o.big ? 'Buit alfa' : 'Pirata') }); }
function ahead(d, s) { return v.copy(F.p).addScaledVector(F.fwd, d).add(w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(s)).clone(); }
export function ambush(n, t) { for (let i = 0; i < n; i++) spawnFoe(ahead(650, 260)); G.combat = 6; sfx.no(); emit('say', 'Brúixola', t); }
export function damage(n) { if (G.god) return; noHit = 0; G.hurt = 1; sfx.hurt(); G.shake = Math.min(1, G.shake + .25); const a = Math.min(G.sh, n); G.sh -= a; S.hull -= (n - a); if (S.hull <= 0) { S.hull = 0; fx.boom(F.p, 1.6); sh.visible = false; emit('dead', 'nau'); } }
export function bodies() { return Object.keys(PLA).filter(k => !PLA[k].hidden || S.frag.length === 3).map(k => ({ id: k, n: PLA[k].n, p: pl[k].position, r: PLA[k].r })); }
export function targets() { const a = [...bodies(), { id: 'sta', n: 'Estació Llindar', p: STA, r: 70 }, { id: 'camp', n: 'Camp d’asteroides', p: FIELD, r: 200 }]; PW.forEach(o => { if (S.seen['w_' + o.id] || F.p.distanceTo(o.p) < 2600) a.push({ id: o.id, n: o.n, p: o.p, r: 30 }); }); const b = S.ms.find(m => m.t === 'paquet' && !m.ok); if (b) a.push({ id: 'boia', n: 'Boia d’entrega', p: V(...b.pos), r: 20 }); return a; }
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
  const T0 = G.mode === 'title' || G.mode === 'end', play = G.mode === 'space'; du.visible = !T0;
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
    guns(dt); foeTick(dt); story(dt); shipPose(sh, dt); chase(dt);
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
  for (const f of foes) if (segHit(p0, b.p, f.p, f.r)) { f.hp -= b.dmg; f.hit = .12; fx.puff(b.p, '#ffb060', 6, 24, 1.3, .3); sfx.hit(); G.hitm = 1; if (f.hp <= 0) kill(f); return true; }
  if (b.p.distanceToSquared(FIELD) < 1.7e6) for (const a of asts) if (a.on && segHit(p0, b.p, a.p, a.s * .95)) { a.hp -= b.dmg; fx.puff(b.p, '#ffd0a0', 5, 16, 1.4, .4); G.hitm = 1; if (a.hp <= 0) { a.on = false; fx.boom(a.p, a.s / 22); const n = give(Math.random() < .35 ? 'cristall' : 'ferrita', 2 + a.s / 9 | 0); if (n) loot(scene, a.p, '#ffd0a0', n + 2, 1.1); emit('mined'); emit('toast', n ? `+${n} minerals a la bodega` : 'Bodega plena'); if (n) sfx.pick(); setTimeout(() => { a.on = true; a.hp = 20 + a.s * 2; }, 180000); } return true; }
  return false;
}
function kill(f) { foes.splice(foes.indexOf(f), 1); scene.remove(f.m); fx.boom(f.p, f.big ? 3 : 1.1); const c = f.big ? 400 : 55 + S.frag.length * 20; S.cr += c; S.st.kills++; S.rep++; emit('kill'); emit('toast', `${f.n} fora de combat · +${c} cr`); if (!foes.length) { G.combat = 1.5; emit('clear'); save(); } }
function foeTick(dt) {
  G.combat = Math.max(0, G.combat - dt);
  for (const f of foes) {
    const d = f.p.distanceTo(F.p); f.t -= dt; f.c -= dt; f.hit = Math.max(0, (f.hit || 0) - dt);
    if (d < 1500 && G.mode === 'space') G.combat = Math.max(G.combat, 2); else if (f.home && d > 1700) { v.copy(f.home).sub(f.p); if (v.length() < 200) f.d.set(Math.random() - .5, 0, Math.random() - .5); else f.d.copy(v); f.st = 2; }
    if (d < 1500 && f.st === 2) f.st = 0;
    if (f.st === 0) { f.d.copy(F.p).addScaledVector(F.vel, Math.min(1.2, d / 420)).sub(f.p); if (d < (f.big ? 190 : 85)) { f.st = 1; f.t = 1.6 + Math.random() * 1.5; f.d.set(Math.random() - .5, (Math.random() - .5) * .7, Math.random() - .5).normalize().addScaledVector(v.copy(f.p).sub(F.p).normalize(), .5); } } else if (f.st === 1 && f.t <= 0) f.st = 0;
    const dir = v.copy(f.d).normalize(); m4.lookAt(UP.clone().set(0, 0, 0), dir, w.set(0, 1, 0)); q.setFromRotationMatrix(m4); f.q.rotateTowards(q, dt * (f.big ? .7 : 1.45)); const fw = V(0, 0, -1).applyQuaternion(f.q); const a = fw.dot(dir);
    f.v = damp(f.v, (f.big ? 60 : f.st === 1 ? 150 : 96 + S.frag.length * 8) + (d > 600 ? 90 : 0), 1.5, dt); f.vel = fw.clone().multiplyScalar(f.v); f.p.addScaledVector(f.vel, dt);
    for (const b of bodies()) if (f.p.distanceTo(b.p) < b.r + 40) f.p.sub(b.p).setLength(b.r + 40).add(b.p); for (const o of foes) if (o !== f) { const e = v.copy(f.p).sub(o.p), l = e.length(); if (l < f.r + o.r + 14 && l > .1) f.p.addScaledVector(e, dt * 2 / l * 8); }
    if (f.st === 0 && a > .985 && d < 560 && f.c <= 0 && G.mode === 'space') { f.b = (f.b || 0) + 1; f.c = f.b % 4 ? .19 : f.big ? .9 : 1.7; const e = .022, dd = fw.clone().add(w.set((Math.random() - .5) * e, (Math.random() - .5) * e, (Math.random() - .5) * e)).normalize(); fx.shoot(f.p.clone().addScaledVector(fw, f.r), dd, 400, true, f.big ? 9 : 5 + S.frag.length, 1.8); sfx.foe(clamp(220 / d, .1, 1)); }
    f.m.position.copy(f.p); f.m.quaternion.copy(f.q); f.m.jets.forEach(j => j.scale.z = 1 + Math.random() * .3); if (f.hp < f.mx * .4 && Math.random() < dt * 14) fx.puff(f.p, '#ff6a30', 1, 5, 4, .8);
  }
  if (G.mode === 'space' && !foes.some(f => f.home) && F.p.distanceTo(FIELD) < 1500 && belt <= 0 && (S.st.lands > 0 || S.ms.some(m => m.t === 'caça'))) { belt = 200; for (let i = 0; i < 2 + (S.rep > 6); i++) spawnFoe(v.copy(FIELD).add(w.set(Math.random() * 500 - 250, 150, Math.random() * 500 - 250)).clone(), { home: FIELD }); emit('say', 'Brúixola', 'Pirates entre les roques. Ens han vist.'); }
  if (!foes.length) belt -= dt; foes.forEach(f => { if (f.p.distanceTo(F.p) > 5000) { scene.remove(f.m); f.gone = 1; } }); foes = foes.filter(f => !f.gone);
}
function story(dt) {
  if (foes.length || G.drive || F.p.distanceTo(STA) < 900) return; amT -= dt;
  if (S.frag.length && !S.tips.amb) { S.tips.amb = 1; amT = 14; } if (amT < 0 && S.st.lands) { amT = 170 + Math.random() * 140; ambush(1 + (S.rep > 4) + (S.frag.length > 1), ['Contacte hostil! Venen de cara.', 'Els Buits ens han seguit. Armes a punt.', 'Algú vol el que portem a la bodega.'][Math.random() * 3 | 0]); }
  if (S.frag.length === 3 && !S.tips.guard && F.p.distanceTo(pl.orfe.position) < 1500) { S.tips.guard = 1; const good = S.trust >= 3; ambush(good ? 2 : 3, good ? 'Els Buits! Però n’hi ha pocs… l’Ixara els ha despistat.' : 'Els Buits ens esperaven. Algú els ha venut les coordenades. L’Ixara era l’única que ho sabia.'); if (!good) spawnFoe(ahead(900, 100), { big: 1 }); else S.hull = 100; }
}
export function near() { // què hi ha a mà per a la tecla d'ús
  if (G.drive) return null; if (F.p.distanceTo(STA) < 210) return { l: 'Acoblar-se a l’estació', f: () => emit('dock') };
  for (const b of bodies()) if (F.p.distanceTo(b.p) < b.r * 1.62 + 60) return { l: 'Entrar a ' + b.n, f: () => G.combat > 0 && foes.some(f => f.p.distanceTo(F.p) < 700) ? (emit('toast', 'Primer treu-te els pirates de sobre'), sfx.no()) : emit('land', b.id) };
  const m = S.ms.find(m => m.t === 'paquet' && !m.ok); if (m && F.p.distanceTo(buoy.position) < 160) return { l: 'Entregar el paquet', f: () => emit('paquet', m) }; return null;
}
export function scans() { const a = PW.filter(o => !S.seen['w_' + o.id]).map(o => ({ id: 'w_' + o.id, n: o.n, p: o.p, max: 420, wreck: 1 })); for (const b of bodies()) if (!S.seen['p_' + b.id]) a.push({ id: 'p_' + b.id, n: b.n, p: b.p, max: 2600, planet: b.id, wide: 1 }); return a; }
export function marks() { const a = []; const t = getT(); for (const x of targets()) { const d = F.p.distanceTo(x.p); a.push({ p: x.p, n: x.n, d, k: x.id === G.target ? 'tgt' : PLA[x.id] && S.frag.length < 3 && !PLA[x.id].hidden && !S.frag.includes(x.id) ? 'sig' : 'way', edge: x.id === G.target || x.id === 'boia', r: x.r }); } foes.forEach(f => a.push({ p: f.p, n: f.n, d: f.p.distanceTo(F.p), k: 'foe', hp: f.hp / f.mx, edge: 1 })); if (lead) a.push({ p: lead.p, k: 'lead' }); return a; }
export function titleCam(t) { const p = pl.verdaia.position, a = t * .012 + 2.42; cam.position.set(p.x + Math.cos(a) * 1050, p.y + 130, p.z + Math.sin(a) * 1050); cam.lookAt(p.x, p.y, p.z); const po = innerWidth < innerHeight; cam.rotateY(po ? 0 : .27); cam.rotateX(po ? .2 : 0); sh.visible = true; q.copy(cam.quaternion); sh.position.copy(cam.position).add(v.set(po ? 0 : 7.5, (po ? 3.6 : -1.4) + Math.sin(t * .7) * .25, -24).applyQuaternion(q)); sh.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(.18, .75 + Math.sin(t * .2) * .08, -.28 + Math.sin(t * .5) * .04))); sh.jets.forEach(j => j.scale.z = .8 + Math.random() * .1); F.p.copy(cam.position); F.v = 20; }
export function endCam(t, k) { sh.visible = true; F.p.set(3400, 1700, -8000); const g = v.copy(gal.position).sub(F.p).normalize(); sh.position.copy(F.p); sh.lookAt(w.copy(F.p).addScaledVector(g, -10)); cam.position.copy(F.p).addScaledVector(g, -26 - t * .5).add(w.set(4, 2, 0)); cam.lookAt(gal.position); if (k === 'respondre') setGal(sstep(3, 11, t)); }
