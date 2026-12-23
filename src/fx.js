import * as T from 'three';
import { V, damp, clamp, lerp, rng } from './util.js';
import { GT, spr } from './models.js';
import { S, G, emit } from './state.js';
import { I, held, move } from './input.js';
import { sfx } from './audio.js';
export const cam = new T.PerspectiveCamera(62, 1, .3, 90000);
const q1 = new T.Quaternion(), e1 = new T.Euler(0, 0, 0, 'YXZ'), v1 = V(), v2 = V(), m1 = new T.Matrix4();
export function makeFx(scene, N = 700) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), g = new T.BufferGeometry(), L = [];
  const A = (n, a, s) => { const b = new T.BufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, ap = A('position', pos, 3), ac = A('c', col, 3), as = A('s', siz, 1);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: GT }, h: { value: 800 } }, vertexShader: 'attribute vec3 c;attribute float s;varying vec3 v;uniform float h;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,s*h/max(.1,-p.z));}', fragmentShader: 'uniform sampler2D t;varying vec3 v;void main(){gl_FragColor=vec4(v*texture2D(t,gl_PointCoord).a,1.);}' });
  const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); const C = new T.Color();
  const bolts = [], BM = new T.InstancedMesh(new T.CylinderGeometry(.16, .16, 6, 5).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ toneMapped: false, fog: false }), 140); BM.frustumCulled = false; BM.count = 0; BM.setColorAt(0, C); scene.add(BM);
  const rings = [];
  const fx = {
    bolts, puff(p, c, n = 8, sp = 6, size = 1, life = .6, base) { C.set(c); for (let i = 0; i < n && L.length < N; i++) { const d = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(sp * (.3 + Math.random())); if (base) d.add(base); L.push({ p: p.clone(), v: d, l: life * (.5 + Math.random() * .7), m: life, s: size * (.6 + Math.random() * .8), r: C.r * 2, g: C.g * 2, b: C.b * 2 }); } },
    boom(p, k = 1) { fx.puff(p, '#fff0c8', 14, 16 * k, 5 * k, .5); fx.puff(p, '#ff8a3a', 34, 34 * k, 4.5 * k, 1.1); fx.puff(p, '#ff4020', 26, 14 * k, 7 * k, 1.7); fx.puff(p, '#ffe0a0', 26, 80 * k, .9 * k, 1.5);
      const f = spr(GT, '#ffd8a0', 60 * k, 1); f.position.copy(p); scene.add(f); const r = new T.Mesh(new T.RingGeometry(.94, 1, 48), new T.MeshBasicMaterial({ color: '#ffb070', transparent: true, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); r.position.copy(p); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(r); rings.push({ f, r, t: 0, k });
      const d = p.distanceTo(cam.position); G.shake = Math.min(1, G.shake + clamp(k * 90 / (d + 40), 0, .9)); sfx.boom(clamp(260 / (d + 120), .1, 1) * Math.min(1.2, k)); },
    shoot(p, d, sp, foe, dmg, life = 1.7) { if (bolts.length < 140) bolts.push({ p: p.clone(), v: d.clone().multiplyScalar(sp), foe, dmg, l: life }); },
    tick(dt, onBolt) {
      m.uniforms.h.value = innerHeight * G.pr * .9;
      for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.l -= dt; if (o.l <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; } o.p.addScaledVector(o.v, dt); o.v.multiplyScalar(1 - dt * 1.6); }
      L.forEach((o, i) => { const k = clamp(o.l / o.m, 0, 1); pos[i * 3] = o.p.x; pos[i * 3 + 1] = o.p.y; pos[i * 3 + 2] = o.p.z; col[i * 3] = o.r * k; col[i * 3 + 1] = o.g * k * k; col[i * 3 + 2] = o.b * k * k; siz[i] = o.s * (1.4 - k * .6); });
      g.setDrawRange(0, L.length); if (L.length) ap.needsUpdate = ac.needsUpdate = as.needsUpdate = true;
      for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.l -= dt; v1.copy(b.p); b.p.addScaledVector(b.v, dt); if (b.l <= 0 || onBolt?.(b, v1)) { bolts[i] = bolts[bolts.length - 1]; bolts.pop(); } }
      bolts.forEach((b, i) => { m1.lookAt(b.p, v2.copy(b.p).add(b.v), T.Object3D.DEFAULT_UP); m1.setPosition(b.p); BM.setMatrixAt(i, m1); BM.setColorAt(i, b.foe ? C.setRGB(5, .9, .4) : C.setRGB(.8, 4, 3.4)); }); BM.count = bolts.length; if (bolts.length) { BM.instanceMatrix.needsUpdate = true; BM.instanceColor.needsUpdate = true; }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.r.scale.setScalar(r.k * (4 + 70 * (1 - Math.exp(-r.t * 3)))); r.r.material.opacity = Math.max(0, .8 - r.t); r.f.material.opacity = Math.max(0, 1 - r.t * 3.4); if (r.t > 1) { scene.remove(r.r, r.f); r.r.geometry.dispose(); r.r.material.dispose(); r.f.material.dispose(); rings.splice(i, 1); } }
    },
  }; return fx;
}
export const segHit = (a, b, c, r) => { v2.subVectors(b, a); const l = v2.lengthSq(), t = l ? clamp((c.x - a.x) * v2.x / l + (c.y - a.y) * v2.y / l + (c.z - a.z) * v2.z / l, 0, 1) : 0; const x = a.x + v2.x * t - c.x, y = a.y + v2.y * t - c.y, z = a.z + v2.z * t - c.z; return x * x + y * y + z * z < r * r; };

// Vol: compartit entre l'espai i l'atmosfera.
export const F = { p: V(), yaw: 0, pit: 0, v: 0, thr: .35, wy: 0, wp: 0, st: { x: 0, y: 0 }, cy: 0, cp: 0, bank: 0, boost: 0, fwd: V(0, 0, -1), vel: V(), q: new T.Quaternion() };
export function face(d) { F.yaw = Math.atan2(-d.x, -d.z); F.pit = Math.asin(clamp(d.y / (d.length() || 1), -1, 1)); F.cy = F.yaw; F.cp = F.pit; }
// Escalfament del turbo: si el deixes anar a la zona vermella (80-99 %) es purga de cop; si arriba al 100 %, es bloqueja.
export const HOT = .8; F.heat = 0; F.hot = 0;
function heat(dt, on) {
  F.cold = Math.max(0, (F.cold || 0) - dt); if (on && !F.hot && !F.cold) { F.heat += dt / (5 + S.up.motor * 1.3); F.on = 1; if (F.heat > HOT && Math.floor(G.time * 7) !== F.bp) { F.bp = Math.floor(G.time * 7); sfx.tick(.9); } if (F.heat >= 1) { F.heat = 1; F.hot = 1; F.on = 0; G.shake = Math.max(G.shake, .5); sfx.over(); emit('hot'); } return; }
  if (F.on) { F.on = 0; if (F.heat > HOT) { F.heat = .15; F.purge = 1; F.kick = 1.3; F.v *= 1.15; sfx.purge(); emit('purge'); } } F.purge = Math.max(0, (F.purge || 0) - dt * 1.5); F.heat = Math.max(0, F.heat - dt / (F.hot ? 3.6 : 4.5)); if (F.hot && F.heat < .3) F.hot = 0;
}
export const rest = dt => { F.on = 0; heat(dt, false); };
export const cool = k => { F.heat = Math.max(0, F.heat - k); };
export function flight(dt, o) {
  const m = move(), s = F.st;
  if (!o.auto) {
    if (G.touch) { const c = v => Math.sign(v) * Math.abs(v) ** 1.5; s.x = damp(s.x, c(I.sx), 9, dt); s.y = damp(s.y, c(I.sy), 9, dt); }
    else { s.x += I.dx * .0042 * S.opt.sens; s.y += I.dy * .0042 * S.opt.sens; const l = Math.hypot(s.x, s.y); if (l > 1) { s.x /= l; s.y /= l; } s.x = damp(s.x, 0, 1.5, dt); s.y = damp(s.y, 0, 1.5, dt); }
    const kx = G.touch ? s.x : clamp(s.x + m.x * .8, -1, 1);
    F.wy = damp(F.wy, -kx * o.turn, 7, dt); F.wp = damp(F.wp, -s.y * o.turn * .8 * (S.opt.inv ? -1 : 1), 7, dt);
    if (G.touch) { if (held('fwd')) F.thr = clamp(F.thr + dt * .9, 0, 1); if (held('back')) F.thr = clamp(F.thr - dt * 1.1, 0, 1); } else F.thr = clamp(F.thr + m.y * dt * .9, 0, 1);
    heat(dt, held('boost')); F.boost = damp(F.boost, held('boost') && !F.hot ? 1 : 0, F.hot ? 8 : 4, dt); if (F.boost > .5) F.thr = Math.max(F.thr, .8);
    F.v = damp(F.v, F.thr * o.max + F.boost * o.boost, F.boost > .3 ? 2.4 : 1.6, dt);
  } else { F.on = 0; heat(dt, false); F.boost = damp(F.boost, 0, 3, dt); F.wy = damp(F.wy, 0, 5, dt); F.wp = damp(F.wp, 0, 5, dt); s.x = s.y = 0; }
  F.yaw += F.wy * dt; F.pit = clamp(F.pit + F.wp * dt, -1.4, 1.4); F.bank = damp(F.bank, F.wy * .62, 5, dt);
  F.q.setFromEuler(e1.set(F.pit, F.yaw, 0)); F.fwd.set(0, 0, -1).applyQuaternion(F.q); F.vel.copy(F.fwd).multiplyScalar(F.v); F.p.addScaledVector(F.vel, dt);
}
const JC = [new T.Color('#5fc8ff'), new T.Color('#ff7a3c').multiplyScalar(2.6)];
export function shipPose(o, dt) {
  o.position.copy(F.p); o.quaternion.setFromEuler(e1.set(F.pit + F.wp * .1, F.yaw + F.wy * .08, F.bank));
  // Encesa del turbo: cop de càmera, so i flamarada. Es rearma quan el deixes anar.
  const b = Math.max(F.boost, Math.min(1, G.drive || 0)); if (b > .12 && !F.lit) { F.lit = 1; F.kick = 1; G.shake = Math.max(G.shake, .55); sfx.turbo(); } else if (b < .06) F.lit = 0; F.kick = damp(F.kick || 0, 0, 3.2, dt);
  const fl = Math.random() * .1, k = .08 + F.thr * .72 + b * 1.7 + (G.drive || 0) * .8 + F.kick * .9 + fl, w = .55 + F.thr * .4 + b * .95 + F.kick * .4; o.plume.forEach(j => { j.visible = b > .03 && !(G.mode === 'foot'); const z = b * .9 + F.kick * .55 + fl; j.scale.set(.55 + b * .5 + F.kick * .3, .55 + b * .5 + F.kick * .3, z); }); o.jets[0].material.uniforms.c.value.lerpColors(JC[0], JC[1], b); o.jets.forEach((j, i) => i < 2 ? j.scale.set(w, w, k) : j.scale.set(1, 1, Math.max(.001, b * 1.5 + F.kick * .5)));
  o.gl.forEach(j => { j.scale.setScalar(.9 + F.thr * 2 + b * 1.9 + F.kick * 4 + fl * 2); j.material.color.lerpColors(JC[0], JC[1], b * .85); }); o.visible = !G.first;
}
export function chase(dt, dist = 17, high = 4.9) {
  F.cy = damp(F.cy, F.yaw, G.first ? 60 : 6.5, dt); F.cp = damp(F.cp, F.pit, G.first ? 60 : 6.5, dt); q1.setFromEuler(e1.set(F.cp, F.cy, F.bank * (G.first ? .5 : .18)));
  const b = F.boost + (G.drive || 0) * 1.6; if (G.first) cam.position.copy(F.p).add(v1.set(0, 1.05, -2.2).applyQuaternion(q1)); else cam.position.copy(F.p).add(v1.set(0, high, dist - 1.5 + F.thr * 2 + b * 1.2 + (F.kick || 0) * 5).applyQuaternion(q1));
  cam.quaternion.copy(q1); if (!G.first) cam.rotateX(-.09); fov(58 + F.thr * 6 + b * 24 + (F.kick || 0) * 8, dt); if (b > .3) G.shake = Math.max(G.shake, Math.min(b, 1) * .28); shake(dt);
}
export function fov(f, dt) { const n = damp(cam.fov, f + (cam.aspect < 1 ? 14 : 0), 4, dt); if (Math.abs(n - cam.fov) > .01) { cam.fov = n; cam.updateProjectionMatrix(); } }
export function shake(dt) { G.shake = Math.max(0, G.shake - dt * 1.3); const k = G.shake ** 2 * .05 * (S.opt.shk ?? 1), t = G.time * 38; if (k > 1e-5) { cam.rotateX(Math.sin(t) * k); cam.rotateY(Math.sin(t * 1.3 + 2) * k); cam.rotateZ(Math.sin(t * .9 + 4) * k); } }
export function dust(n = 170) { const r = rng(2), P = Array.from({ length: n }, () => { const a = r() * 6.283, d = 14 + r() * 90; return [Math.cos(a) * d, Math.sin(a) * d, r() * 260]; }), a = new Float32Array(n * 6), c = new Float32Array(n * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); for (let i = 0; i < n; i++) c.set([0, 0, 0, .55, .8, .85], i * 6); g.setAttribute('color', new T.BufferAttribute(c, 3));
  const o = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); o.frustumCulled = false;
  o.tick = (dt, sp) => { const len = Math.min(120, .4 + sp * .035); P.forEach((p, i) => { p[2] += Math.min(sp, 1500) * dt; if (p[2] > 30) p[2] -= 260; a.set([p[0], p[1], p[2] - 230 - len, p[0], p[1], p[2] - 230], i * 6); }); g.attributes.position.needsUpdate = true; o.position.copy(cam.position); o.quaternion.copy(cam.quaternion); o.material.opacity = clamp(.12 + sp / 500, 0, 1); }; return o; }

// Línies de velocitat: tires 3D al voltant de la càmera. Van amb qualsevol qualitat gràfica.
const SN = 130, sg = new T.InstancedBufferGeometry(); { const r = rng(9), a = new Float32Array(SN * 4); for (let i = 0; i < SN; i++) a.set([r() * 6.283, 8 + r() ** 1.5 * 34, r(), r()], i * 4); sg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.setAttribute('i', new T.InstancedBufferAttribute(a, 4)); sg.instanceCount = SN; }
const su = { s: { value: 0 }, w: { value: 0 } };
export const speed = new T.Mesh(sg, new T.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  vertexShader: 'attribute vec4 i;uniform float s,w;varying float a;varying vec2 q;varying float h;void main(){float z=-220.+mod(i.z*230.+s*(.75+i.w*.5),230.),l=4.+w*30.;vec2 c=vec2(cos(i.x),sin(i.x));vec3 p=vec3(c*i.y+vec2(-c.y,c.x)*position.x*(.035+w*.05),z-position.y*l);q=vec2(position.x,position.y);h=i.w;a=smoothstep(-220.,-130.,z)*smoothstep(-2.,-9.,p.z)*step(i.w,.15+w);gl_Position=projectionMatrix*vec4(p,1.);}',
  fragmentShader: 'uniform float w;varying float a,h;varying vec2 q;void main(){float f=a*(1.-q.x*q.x)*(1.-q.y)*min(1.,w*1.3);gl_FragColor=vec4(mix(vec3(.65,.95,1.),vec3(1.,.72,.5),step(.7,h))*f*1.15,f);}' }));
speed.frustumCulled = false; speed.visible = false; speed.renderOrder = 9; let st = 0;
export function speedTick(scene, w) { const dt = clamp(G.time - st, 0, .1); st = G.time; speed.visible = w > .02; if (!speed.visible) return; if (speed.parent !== scene) scene.add(speed); su.s.value = (su.s.value + dt * (70 + w * 330)) % 46000; su.w.value = w; }

// Botí: els trossos de mineral salten i volen cap a tu.
const lg = new T.OctahedronGeometry(1), lp = [], lt = V();
export function loot(scene, p, color, n, s = .16) { for (let i = 0; i < Math.min(n, 7); i++) { let o = lp.find(o => !o.on); if (!o) { if (lp.length > 23) return; lp.push(o = { m: new T.Mesh(lg, new T.MeshBasicMaterial()), v: V() }); } const a = Math.random() * 6.283; o.on = 1; o.t = -i * .05; o.s = s; o.m.material.color.set(color).multiplyScalar(1.6); o.m.position.copy(p); o.v.set(Math.cos(a), 1.1 + Math.random(), Math.sin(a)).multiplyScalar(s * 24); o.m.scale.setScalar(s); scene.add(o.m); } }
export function lootTick(dt, target, foot) { for (const o of lp) { if (!o.on) continue; o.t += dt; const m = o.m; m.rotation.x += dt * 7; m.rotation.y += dt * 5; lt.copy(target); if (foot) lt.y += 1.1; if (o.t < .35) { o.v.y -= o.s * 60 * dt; m.position.addScaledVector(o.v, dt); } else { const k = o.t - .35; m.position.lerp(lt, Math.min(1, dt * (3 + k * k * 60))); m.scale.setScalar(o.s * Math.max(.35, 1 - k * .6)); if (m.position.distanceTo(lt) < (foot ? .5 : 3) || k > 1.2) { o.on = 0; m.removeFromParent(); sfx.tick(.4 + Math.random() * .5); } } } }
