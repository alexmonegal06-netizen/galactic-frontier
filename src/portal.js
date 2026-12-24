// Connexió amb els portals de jocs. __PORTAL__ el posa build.mjs: '' (web pròpia), 'poki' o 'crazy'.
// Si l'SDK no carrega (bloquejador d'anuncis, sense xarxa), el joc funciona igual i no diu res.
import { G } from './state.js'; import { clear } from './input.js'; import * as A from './audio.js';
export const PORTAL = __PORTAL__;
const sdk = () => PORTAL === 'poki' ? window.PokiSDK : PORTAL === 'crazy' ? window.CrazyGames?.SDK : null;
let q = Promise.resolve(), playing = false, first = true;
const then = f => { q = q.then(f).catch(() => { }); };
const mute = s => { G.mute = !!s?.muteAudio; A.vols(); };
export function initPortal() {
  if (!PORTAL) return; then(() => sdk()?.init());
  if (PORTAL === 'poki') then(() => sdk()?.gameLoadingFinished()); else then(() => { const g = sdk()?.game; if (!g) return; mute(g.settings); g.addSettingsChangeListener?.(mute); });
}
const start = () => then(() => (PORTAL === 'poki' ? sdk() : sdk()?.game)?.gameplayStart()), stop = () => then(() => (PORTAL === 'poki' ? sdk() : sdk()?.game)?.gameplayStop());
// Poki: pausa publicitària només en tornar al joc. Mentre dura, el joc s'atura, calla i no escolta tecles.
function pause() { if (PORTAL !== 'poki' || !sdk()) { start(); return; } G.hold = 1; clear(); then(() => sdk().commercialBreak(() => A.pause(true))); then(() => { G.hold = 0; clear(); A.pause(document.hidden); }); start(); }
export function portalTick() {
  if (!PORTAL) return; const live = (['space', 'fly', 'foot'].includes(G.mode) && !G.menu) || (G.mode === 'trans' && playing); if (live === playing) return; playing = live;
  if (!live) stop(); else if (first) { first = false; start(); } else pause();
}
