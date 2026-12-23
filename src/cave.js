// Coves: una cadena de sales i túnels. Terra i sostre són dos mapes d'alçada que es troben a les parets,
// i la llum dels cristalls es pinta directament als vèrtexs (no costa res en temps real).
import * as T from 'three';
import * as Mo from './models.js';
import { V, rng, noise, clamp, fbm } from './util.js';
import { SIG } from './data.js';
const LOOK = {
  verdaia: { a: '#4a3a62', b: '#2f6a66', glow: ['#ff8fc0', '#7ef7d4'], fog: '#1a1430', seed: 21, n: 'Cova dels fanals' },
  cendra: { a: '#5a3c38', b: '#2f2228', glow: ['#ff8a3a', '#ffd070'], fog: '#200c0c', seed: 34, n: 'Gola de brasa' },
  nivia: { a: '#7fa8cc', b: '#4a6a9c', glow: ['#7fe3ff', '#c8a8ff'], fog: '#12203a', seed: 57, n: 'Cor de glacera' },
};
export const caveName = k => LOOK[k]?.n;
export function makeCave(k, x0, y0, z0, yaw, rel, node) {
  const L = LOOK[k], r = rng(L.seed), R = [[0, 0, 5]], links = [], g = new T.Group(); let a = yaw, x = 0, z = 0;
  for (let i = 0; i < 6; i++) { a += (r() - .5) * 1.5; const rad = i === 5 ? 15 : i % 2 ? 11 + r() * 3 : 7 + r() * 2, d = 17 + rad; x -= Math.sin(a) * d; z -= Math.cos(a) * d; R.push([x, z, rad]); links.push([i, i + 1, 3.6 + r()]); }
  for (const j of [2, 4]) { const s = j === 2 ? 1 : -1, A = Math.atan2(-(R[j + 1][0] - R[j - 1][0]), -(R[j + 1][1] - R[j - 1][1])) + s * 1.57; R.push([R[j][0] - Math.sin(A) * 25, R[j][1] - Math.cos(A) * 25, 8]); links.push([j, R.length - 1, 3.4]); }
  const sd = (px, pz) => { px -= x0; pz -= z0; let m = 1e9; for (const [cx, cz, cr] of R) m = Math.min(m, Math.hypot(px - cx, pz - cz) - cr); for (const [i, j, w] of links) { const A = R[i], B = R[j], dx = B[0] - A[0], dz = B[1] - A[1], t = clamp(((px - A[0]) * dx + (pz - A[1]) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(px - A[0] - dx * t, pz - A[1] - dz * t) - w); } return m + noise(px * .16, pz * .16) * 2.2; };
  const fl = (px, pz) => y0 + fbm(px * .045, pz * .045 + 7, 3) * 3.4, up = (px, pz, s = sd(px, pz)) => fl(px, pz) + (s < 0 ? 3.5 * Math.sqrt(-s) + Math.min(0, noise(px * .5, pz * .5)) * Math.min(2.6, -s * .5) : -s * .8);
  // cristalls i llums
  const lights = [], cr = [[], []]; R.forEach(([cx, cz, rad], i) => { const n = i ? 3 + (rad > 9 ? 3 : 0) : 1; for (let j = 0; j < n; j++) { const an = r() * 6.28, d = rad * (.72 + r() * .2), px = x0 + cx + Math.cos(an) * d, pz = z0 + cz + Math.sin(an) * d; if (sd(px, pz) > -.5) continue; const c = j % 3 === 1 ? 1 : 0, ce = r() < .4, s = .7 + r() * 1.5; const y = ce ? up(px, pz) : fl(px, pz); cr[c].push(Mo.minGeo().applyMatrix4(new T.Matrix4().compose(V(px, y, pz), new T.Quaternion().setFromEuler(new T.Euler(ce ? Math.PI : 0, an, 0)), V(s, s * (1 + r()), s)))); lights.push([px, y + (ce ? -1.5 : 1.5), pz, new T.Color(L.glow[c]), 1 + s]); } });
  const cg = L.glow.map((c, i) => { const m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5, flatShading: true, roughness: .25 }); for (const q of cr[i]) g.add(new T.Mesh(q, m)); return m; });
  let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (const [cx, cz, rad] of R) { mnx = Math.min(mnx, cx - rad - 5); mxx = Math.max(mxx, cx + rad + 5); mnz = Math.min(mnz, cz - rad - 5); mxz = Math.max(mxz, cz + rad + 5); }
  const S = 1.35, nx = Math.ceil((mxx - mnx) / S) + 1, nz = Math.ceil((mxz - mnz) / S) + 1, D = new Float32Array(nx * nz), pos = [[], []], col = [[], []], id = [new Int32Array(nx * nz).fill(-1), new Int32Array(nx * nz).fill(-1)], ix = [[], []]; const A = new T.Color(L.a), B = new T.Color(L.b), C = new T.Color();
  const X = i => x0 + mnx + i * S, Z = j => z0 + mnz + j * S; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = sd(X(i), Z(j));
  const vert = (s, i, j) => { const q = j * nx + i; if (id[s][q] >= 0) return id[s][q]; const px = X(i), pz = Z(j), y = s ? up(px, pz, D[q]) : fl(px, pz) + clamp(D[q] + 1.6, 0, 3) * .5; pos[s].push(px, y, pz); C.copy(A).lerp(B, clamp(.5 + noise(px * .11, pz * .11 + s * 9) * 1.3, 0, 1)).multiplyScalar(.34 + clamp(-D[q] * .03, 0, .16)); for (const [lx, ly, lz, lc, li] of lights) { const d2 = (px - lx) ** 2 + (y - ly) ** 2 + (pz - lz) ** 2; if (d2 > 520) continue; const f = li * .5 / (1 + d2 * .13); C.r += lc.r * f; C.g += lc.g * f; C.b += lc.b * f; } const mx = Math.max(C.r, C.g, C.b), q0 = 1 / (1 + mx * .75); col[s].push(C.r * q0, C.g * q0, C.b * q0); return id[s][q] = pos[s].length / 3 - 1; };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; if (Math.min(D[q], D[q + 1], D[q + nx], D[q + nx + 1]) > .8) continue; for (const s of [0, 1]) { const a = vert(s, i, j), b = vert(s, i + 1, j), c = vert(s, i, j + 1), d = vert(s, i + 1, j + 1); s ? ix[1].push(a, b, c, b, d, c) : ix[0].push(a, c, b, b, c, d); } }
  const mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true }); for (const s of [0, 1]) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos[s], 3)); q.setAttribute('color', new T.Float32BufferAttribute(col[s], 3)); q.setIndex(ix[s]); q.computeVertexNormals(); g.add(new T.Mesh(q, mt)); }
  // contingut: tres fanals per encendre, minerals i la relíquia al fons
  const lamps = [1, R.length - 2, R.length - 1].map((i, n) => { const px = x0 + R[i][0], pz = z0 + R[i][1], y = fl(px, pz), m = Mo.pylon(3.4, '#3a3450'); m.position.set(px, y - .2, pz); const s = Mo.spr(Mo.GT, SIG, 1, .9); s.position.set(px, y + 3.9, pz); g.add(m, s); return { p: V(px, y, pz), s, lit: rel, n }; });
  const E = R[6], ex = x0 + E[0], ez = z0 + E[1], ey = fl(ex, ez), sh = Mo.shard(); sh.scale.setScalar(.8); sh.position.set(ex, ey + 2.2, ez); sh.visible = !rel; const cup = new T.Mesh(new T.IcosahedronGeometry(2, 1), new T.MeshStandardMaterial({ color: L.glow[0], emissive: L.glow[0], emissiveIntensity: .5, transparent: true, opacity: .4, flatShading: true, depthWrite: false })); cup.position.copy(sh.position); cup.visible = !rel; const ped = Mo.boulder('#5a5270'); const pm = new T.Mesh(ped, Mo.M.rock); pm.position.set(ex, ey - .5, ez); g.add(sh, cup, pm);
  const nodes = new Set(), keep = nodes; for (const i of [1, 3, 5, 7, 8, 6, 6]) { const an = r() * 6.28, d = R[i][2] * .62, px = x0 + R[i][0] + Math.cos(an) * d, pz = z0 + R[i][1] + Math.sin(an) * d; if (sd(px, pz) < -1.4) keep.add(node(px, fl(px, pz), pz, g, i === 6 || i > 6 ? 3 : i === 3 ? 0 : 1)); }
  const f0 = R[1], y1 = Math.atan2(-f0[0], -f0[1]);
  return { k, g, L, sd, fl, up, lamps, nodes, sh, cup, relic: V(ex, ey, ez), rel, start: V(x0, fl(x0, z0), z0), yaw: y1, door: V(x0, fl(x0, z0), z0), dispose() { g.traverse(o => o.geometry && !o.isSprite && o.geometry !== nodes.values().next().value?.m.geometry && o.geometry.dispose()); cg.forEach(m => m.dispose()); mt.dispose(); } };
}
export function mouth(k) {
  const L = LOOK[k], g = new T.Group(), b = Mo.boulder({ verdaia: '#6a5a78', cendra: '#3a2a30', nivia: '#9ab4cc' }[k], { verdaia: '#a58fb0', cendra: '#6a4a44', nivia: '#ffffff' }[k]); for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), m = new T.Mesh(b, Mo.M.rock); m.position.set(Math.cos(a) * 4.6, Math.sin(a) * 4.9 - .6, (i % 2) * .5); m.scale.set(2.1, 1.9, 2.3 + (i % 3) * .5); m.rotation.set(i, i * 2.1, i); m.castShadow = m.receiveShadow = true; g.add(m); }
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(b, Mo.M.rock); m.position.set((i - 2.5) * 1.9, 1.2 + (i % 2) * 1.6, 3.4); m.scale.setScalar(3.1); m.rotation.set(i * 2, i, 0); m.castShadow = true; g.add(m); }
  const d = new T.Mesh(new T.CircleGeometry(4, 24, 0, Math.PI), new T.MeshBasicMaterial({ color: L.fog })); d.position.set(0, -.2, -.1); d.rotation.y = Math.PI; g.add(d); const s = Mo.spr(Mo.GT, L.glow[0], 7, .55); s.position.set(0, 1.6, -.5); g.add(s); return g;
}
