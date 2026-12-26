// Captura de portades i vídeos amb escenes reals del joc, fotograma a fotograma, amb un Chrome sense finestra.
// node promo/captura.mjs <carpeta de sortida> "w=1920&h=1080&ss=1&shots=a,b&every=1&ext=jpg" [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const [out, q, port = 5211] = process.argv.slice(2), here = import.meta.dirname; fs.mkdirSync(out, { recursive: true });
const seed = '<script>{let s=7;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.reseed=n=>{s=n}}</script>';
let n = 0; const t0 = Date.now(), end = c => { ch.kill(); srv.close(); srv.closeAllConnections(); console.log(`${n} imatges · ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(c); };
const srv = http.createServer((r, s) => {
  const u = new URL(r.url, 'http://x');
  if (r.method === 'POST') { const b = []; r.on('data', d => b.push(d)); r.on('end', () => { const d = Buffer.concat(b); s.end(); if (u.pathname === '/log') { console.log(d.toString()); if (/^ERROR/.test(d)) end(1); } else if (u.pathname === '/fi') end(0); else { fs.writeFileSync(path.join(out, path.basename(u.searchParams.get('n'))), d); n++; } }); return; }
  if (u.pathname === '/') { const h = fs.readFileSync(path.join(here, '../prova/dist/en/index.html'), 'utf8').replace('<head>', () => '<head>' + seed).replace('</body>', () => '<script src="/escenes.js"></script></body>'); s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(h); }
  else if (u.pathname === '/escenes.js') { s.setHeader('content-type', 'text/javascript; charset=utf-8'); s.end(fs.readFileSync(path.join(here, 'escenes.js'))); } else { s.statusCode = 404; s.end(); }
}).listen(port, '127.0.0.1');
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--force-device-scale-factor=1', '--window-size=1920,1080', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'gf-cap-')), `http://127.0.0.1:${port}/?${q}`], { stdio: 'ignore' });
setTimeout(() => { console.log('MASSA TEMPS'); end(1); }, (+process.env.LIM || 75) * 1000);
