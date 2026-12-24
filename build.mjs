// node build.mjs        → web pròpia: dist/index.html (català) i dist/en/index.html (anglès)
//                         portals:    portals/poki i portals/crazygames (anglès, amb el seu SDK)
// node build.mjs prova  → les mateixes, a prova/, amb les eines de prova (window.GF) enceses
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { swap } from './eines/textos.mjs';
const prova = process.argv[2] === 'prova', base = prova ? 'prova/' : '', read = f => fs.readFileSync(f, 'utf8');
const face = (fam, dir, w) => `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${dir}/files/${dir}-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const fonts = [400, 500, 600].map(w => face('Saira', 'saira', w)).join('') + [500, 600, 800].map(w => face('Saira Condensed', 'saira-condensed', w)).join('');
const SDK = { poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js', crazy: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' };
const igual = new Set(JSON.parse(read('src/lang/igual.json'))), falten = new Set();
const falta = k => { const t = k.replace(/<[^>]*>?/g, ' ').replace(/\{\d+\}/g, ' ').trim(); if (/[a-zà-ú]{2}/i.test(t) && (/[A-ZÀ-Ú À-ÿ’·]/.test(t) || /(^| )(de|del|i|la|el|els|les|per|amb|un|una|segons)( |$)/.test(t)) && !igual.has(k) && !/gl_|vec[234]|uniform|varying|#include|rgba?\(|gradient\(|^#[0-9a-f]{3,6}/.test(k)) falten.add(k); };
async function fes(out, lang, portal) {
  const dic = lang === 'ca' ? null : JSON.parse(read(`src/lang/${lang}.json`));
  const plugins = dic ? [{ name: 'llengua', setup(b) { b.onLoad({ filter: /[\\/]src[\\/][^\\/]+\.js$/ }, a => ({ contents: swap(read(a.path), dic, falta), loader: 'js' })); } }] : [];
  const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, target: 'es2022', write: false, charset: 'utf8', plugins, define: { __PORTAL__: JSON.stringify(portal), __LANG__: JSON.stringify(lang), __DEV__: String(!portal || prova) } });
  let h = read('src/index.html'); if (dic) for (const [a, b] of Object.entries(JSON.parse(read(`src/lang/${lang}.html.json`)))) { if (!h.includes(a)) throw Error('No trobo a index.html: ' + a); h = h.replaceAll(a, () => b); }
  if (portal) h = h.replace(/<meta name="claude:search"[^>]*>\n?/, ''); h = h.replace('<!--SDK-->', portal ? `<script src="${SDK[portal]}"></script>` : '');
  h = h.replace('/*CSS*/', () => fonts + read('src/style.css')).replace('/*JS*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script'));
  fs.mkdirSync(path.dirname(base + out), { recursive: true }); fs.writeFileSync(base + out, h); console.log(base + out, (h.length / 1024 | 0) + ' KB');
}
await Promise.all([fes('dist/index.html', 'ca', ''), fes('dist/en/index.html', 'en', ''), fes('portals/poki/index.html', 'en', 'poki'), fes('portals/crazygames/index.html', 'en', 'crazy')]);
if (falten.size) { console.error('SENSE TRADUIR:\n' + [...falten].map(k => JSON.stringify(k)).join('\n')); process.exitCode = 1; }
