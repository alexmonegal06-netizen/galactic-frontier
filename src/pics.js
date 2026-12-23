// Retrats en 3D per als menús: es dibuixen un sol cop en un racó del llenç i es guarden com a imatge.
import * as T from 'three';
import * as Mo from './models.js';
import { PLA } from './data.js';
import { G } from './state.js';
export const BG = '#1b2430'; const pic = {}; let R, cam;
export const initPics = r => { R = r; cam = new T.PerspectiveCamera(30, 1, .1, 9000); };
function shot(sc, w, h) {
  const cv = R.domElement, k = Math.min(1, cv.width / w, cv.height / h); w = Math.floor(w * k); h = Math.floor(h * k); const p = R.getPixelRatio(); cam.aspect = w / h; cam.updateProjectionMatrix(); sc.background = new T.Color(BG);
  const vp = R.getViewport(new T.Vector4()), au = R.autoClear; R.setRenderTarget(null); R.autoClear = true; R.setScissorTest(true); R.setViewport(0, 0, w / p, h / p); R.setScissor(0, 0, w / p, h / p); R.render(sc, cam); R.autoClear = au; R.setScissorTest(false); R.setViewport(vp);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); return c.toDataURL('image/jpeg', .9);
}
const make = { nau() {
  const sc = new T.Scene(), o = Mo.ship(), l = new T.DirectionalLight('#fff0dc', 3.4), b = new T.DirectionalLight('#7ef7d4', 1.6); sc.environment = G.env; sc.environmentIntensity = .6; l.position.set(-5, 9, -6); b.position.set(8, 1, 7); sc.add(o, l, b); o.jets.forEach(j => j.visible = false); o.traverse(m => { if (m.material?.isShaderMaterial || m.isSprite) m.visible = false; });
  cam.position.set(-9.4, 6, -13.6); cam.lookAt(.3, .1, .6); const u = shot(sc, 720, 400); return u;
} };
export const forget = k => { delete pic[k]; };
export function img(k) {
  if (pic[k]) return pic[k]; try {
    if (make[k]) return pic[k] = make[k](); const c = PLA[k], sc = new T.Scene(), o = Mo.planet(c, c.r); o.position.set(...c.pos); if (k === 'verdaia') o.ball.rotation.y = .75; o.u.sun.value.set(-.62, .42, .66).normalize(); sc.add(o); cam.position.set(c.pos[0], c.pos[1], c.pos[2] + c.r * (c.ring ? 8.6 : 4.5)); cam.lookAt(o.position); const u = shot(sc, 360, 360); o.traverse(m => m.geometry?.dispose()); return pic[k] = u;
  } catch { return ''; }
}
