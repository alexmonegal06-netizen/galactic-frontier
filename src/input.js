import { S, G } from './state.js';
import { clamp } from './util.js';
const down = new Set(), edge = new Set(); export const I = { dx: 0, dy: 0, mx: 0, my: 0, sx: 0, sy: 0, rebind: null };
const press = c => { if (!down.has(c)) edge.add(c); down.add(c); };
export const held = a => down.has(S.bind[a]) || down.has('T:' + a);
export const hit = a => edge.has(S.bind[a]) || edge.has('T:' + a);
export const endFrame = () => { edge.clear(); I.dx = I.dy = 0; };
export const clear = () => { down.clear(); edge.clear(); I.mx = I.my = I.sx = I.sy = 0; };
const NM = { Space: 'Espai', ShiftLeft: 'Maj', ShiftRight: 'Maj dreta', Mouse0: 'Clic', Mouse2: 'Clic dret', Tab: 'Tab', ControlLeft: 'Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const TN = { use: 'la mà', scan: 'l’escàner', fire: 'el raig', jump: 'la motxilla', boost: 'el turbo', drive: 'el salt', missile: 'el míssil', menu: 'el menú' };
// Mostra la lletra del teclat de qui juga (ZQSD en un AZERTY): els controls ja van per posició.
let lay = null; try { navigator.keyboard?.getLayoutMap?.().then(m => { lay = m; }, () => { }); } catch { }
export const key = (a, code = S.bind[a]) => G.touch && code === S.bind[a] ? TN[a] || a : NM[code] || lay?.get(code)?.toUpperCase() || code.replace(/^Key|^Digit/, '');
const play = () => ['space', 'fly', 'foot'].includes(G.mode) && !G.menu;
export function initInput(cv, ui) {
  addEventListener('keydown', e => { if (I.rebind) { e.preventDefault(); if (e.code !== 'Escape') { const o = Object.keys(S.bind).find(k => S.bind[k] === e.code); if (o) S.bind[o] = S.bind[I.rebind.a]; S.bind[I.rebind.a] = e.code; } const f = I.rebind.f; I.rebind = null; f(); return; }
    if (e.target.matches?.('input')) return; if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.code === 'Space' && !e.target.matches?.('button'))) e.preventDefault(); if (e.code === 'Escape' && !e.repeat) { G.onEsc?.(); return; } if (!e.repeat) press(e.code); });
  // Dins d'un portal, la roda no ha de moure la pàgina de fora.
  addEventListener('wheel', e => { const s = e.target.closest?.('.sheet section'); if (!s || s.scrollHeight <= s.clientHeight) e.preventDefault(); }, { passive: false }); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', clear); addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { if (!G.touch) { G.touch = true; document.documentElement.classList.add('touch'); } } });
  cv.addEventListener('mousedown', e => { if (G.touch || !play()) return; if (document.pointerLockElement !== cv && !G.noLock) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { G.noLock = true; } if (!G.noLock) return; } press('Mouse' + e.button); });
  addEventListener('mouseup', e => down.delete('Mouse' + e.button));
  // El navegador rebutja la captura uns instants després d'Esc: només es dona per impossible si no ha funcionat mai.
  let ever = false, fails = 0; document.addEventListener('pointerlockerror', () => { if (!ever && ++fails > 2) G.noLock = true; });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) ever = true; if (document.pointerLockElement !== cv && play()) G.onUnlock?.(); });
  addEventListener('mousemove', e => { if (G.touch || !play() || !(document.pointerLockElement === cv || G.noLock)) return; I.dx += clamp(e.movementX, -150, 150); I.dy += clamp(e.movementY, -150, 150); });
  // tàctil
  const st = ui.querySelector('#stick'), kn = st.firstElementChild; let sid = null, ox = 0, oy = 0, lid = null, lx = 0, ly = 0;
  const pad = ui.querySelector('#touch');
  pad.addEventListener('pointerdown', e => { const b = e.target.closest('[data-a]'); if (b) { press('T:' + b.dataset.a); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } return; }
    if (e.clientX < innerWidth * .45 && sid === null) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; st.style.transform = `translate(${ox}px,${oy}px)`; st.classList.add('on'); kn.style.transform = ''; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === sid) { let x = (e.clientX - ox) / 52, y = (e.clientY - oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.sx = x; I.sy = y; kn.style.transform = `translate(${x * 36}px,${y * 36}px)`; } else if (e.pointerId === lid) { I.dx += (e.clientX - lx) * 2.1; I.dy += (e.clientY - ly) * 2.1; lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; I.sx = I.sy = 0; st.classList.remove('on'); } if (e.pointerId === lid) lid = null; const b = e.target.closest?.('[data-a]'); if (b) { down.delete('T:' + b.dataset.a); b.classList.remove('on'); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
export const move = () => ({ x: clamp((held('right') ? 1 : 0) - (held('left') ? 1 : 0) + I.sx, -1, 1), y: clamp((held('fwd') ? 1 : 0) - (held('back') ? 1 : 0) - I.sy, -1, 1) });
