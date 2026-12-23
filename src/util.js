import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash2 = (x, y, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 11, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const GX = [1, -1, 1, -1, 1.41, -1.41, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.41, -1.41];
const gr = (ix, iy, x, y) => { const h = hash2(ix, iy) & 7; return GX[h] * x + GY[h] * y; };
export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  return lerp(lerp(gr(ix, iy, fx, fy), gr(ix + 1, iy, fx - 1, fy), u), lerp(gr(ix, iy + 1, fx, fy - 1), gr(ix + 1, iy + 1, fx - 1, fy - 1), u), v);
}
export function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; }
export function ridged(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(noise(x, y)) * 1.6; s += a * n * n; x = x * 2.1 + 31.7; y = y * 2.1 + 12.3; a *= .5; } return s; }

// ---- geometria: tot són peces pintades per vèrtex i fusionades ----
export function paint(g, col, glow = 0, top = null) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeVertexNormals(); g.computeBoundingBox();
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), e = new Float32Array(n).fill(glow);
  const A = new T.Color(col), B = top ? new T.Color(top) : A, b = g.boundingBox, H = b.max.y - b.min.y || 1, C = new T.Color();
  for (let i = 0; i < n; i++) { C.copy(A).lerp(B, (p.getY(i) - b.min.y) / H); c.set([C.r, C.g, C.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('glow', new T.BufferAttribute(e, 1));
  return g;
}
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)));
export const mir = g => { const a = g.clone().applyMatrix4(new T.Matrix4().makeScale(-1, 1, 1)); for (const k in a.attributes) { const t = a.attributes[k], s = t.itemSize, r = t.array; for (let i = 0; i < t.count; i += 3) for (let j = 0; j < s; j++) { const q = r[(i + 1) * s + j]; r[(i + 1) * s + j] = r[(i + 2) * s + j]; r[(i + 2) * s + j] = q; } } return a; };
export const merge = a => mergeGeometries(a.flat());
export function loft(sec, n = 10, pw = 2.6) { // sec: [z, mig ample, mig alt, y]
  const pos = [], ring = s => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / n, c = Math.cos(a), d = Math.sin(a), q = 2 / pw; return [Math.sign(c) * Math.abs(c) ** q * s[1], Math.sign(d) * Math.abs(d) ** q * s[2] + s[3], s[0]]; });
  const R = sec.map(ring);
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = R[j][i], b = R[j][(i + 1) % n], c = R[j + 1][i], d = R[j + 1][(i + 1) % n]; pos.push(...a, ...b, ...c, ...b, ...d, ...c); }
  for (const [r, f] of [[R[0], 1], [R[R.length - 1], 0]]) for (let i = 1; i < n - 1; i++) pos.push(...r[0], ...(f ? r[i + 1] : r[i]), ...(f ? r[i] : r[i + 1]));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function plate(pts, th = .12) { // polígon al pla XZ amb gruix
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1])));
  const g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .4, bevelSize: th * .5, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, -th / 2, 0); return g;
}
export function rough(g, amt, seed = 1) { const p = g.attributes.position, m = new Map(), r = rng(seed); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!m.has(k)) m.set(k, 1 + (r() - .5) * amt); const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } return g; }

export const clock = { value: 0 };
export function mat(o = {}) {
  const { sway = 0, ...r } = o;
  const m = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .72, metalness: .05, ...r });
  m.onBeforeCompile = s => {
    s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow=glow;
#if ${sway ? 1 : 0}
#ifdef USE_INSTANCING
 float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17; float sw=${(+sway).toFixed(3)}*position.y; transformed.x+=sin(uT*1.3+ph)*sw; transformed.z+=cos(uT*1.05+ph*1.7)*sw*.7;
#endif
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow;');
  };
  m.customProgramCacheKey = () => 'gf' + sway; return m;
}
export const GLSL = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.02+7.3;a*=.5;}return s;}
`;
export function glowTex(hard = 0) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(hard ? .3 : .12, hard ? '#fff' : 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
