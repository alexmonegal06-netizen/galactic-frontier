// Postprocés propi: escena amb antialiàsing → resplendor a baixa resolució → una sola passada final a pantalla.
import * as T from 'three';
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scn.add(quad);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs, un, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec2 p;' + fs, uniforms: { t: { value: null }, p: { value: new T.Vector2() }, ...un }, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const bright = mk('vec3 s(vec2 o){return min(texture2D(t,u+o*p).rgb,vec3(12.));}void main(){vec3 c=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.6,l),1.);}');
const down = mk('vec3 s(vec2 o){return texture2D(t,u+o*p).rgb;}void main(){gl_FragColor=vec4((s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))/8.,1.);}');
const up = mk('vec3 s(vec2 o){return texture2D(t,u+o*p).rgb;}void main(){gl_FragColor=vec4((s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,1.))+s(vec2(0.,-1.)))/6.+(s(vec2(-.5,-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5,.5)))/12.,1.);}', {}, { blending: T.AdditiveBlending, transparent: true });
const fin = mk('uniform sampler2D b;uniform float k,w;void main(){vec2 q=u-.5;vec3 c=texture2D(t,u).rgb;if(w>.01){float r=length(q),e=smoothstep(.2,.72,r)*w;vec2 d=q*e*.07;c=(c*2.+texture2D(t,u-d).rgb+texture2D(t,u-d*2.).rgb+texture2D(t,u-d*3.).rgb)/5.;}c+=texture2D(b,u).rgb*k;c*=1.-dot(q,q)*(.38+w*.5);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { b: { value: null }, k: { value: .5 }, w: { value: 0 } }, { toneMapped: true });
let rt, L = [];
// Efecte de velocitat: 0 = res, 1 = turbo a fons.
export const warp = w => { fin.uniforms.w.value = w; };
export function postSize(w, h, samples) { rt?.dispose(); L.forEach(o => o.dispose()); w = Math.max(2, w | 0); h = Math.max(2, h | 0); rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples }); L = [4, 8, 16, 32, 64].map(d => new T.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), { type: T.HalfFloatType, depthBuffer: false })); }
const pass = (R, m, src, dst) => { quad.material = m; m.uniforms.t.value = src.texture; m.uniforms.p.value.set(1 / src.width, 1 / src.height); R.setRenderTarget(dst); R.render(scn, cam); };
export function post(R, s, c, k) { const ac = R.autoClear; R.setRenderTarget(rt); R.render(s, c); R.autoClear = false; pass(R, bright, rt, L[0]); for (let i = 1; i < L.length; i++) pass(R, down, L[i - 1], L[i]); for (let i = L.length - 1; i > 0; i--) pass(R, up, L[i], L[i - 1]); fin.uniforms.b.value = L[0].texture; fin.uniforms.k.value = k; pass(R, fin, rt, null); R.autoClear = ac; }
