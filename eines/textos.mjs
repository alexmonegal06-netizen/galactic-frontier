// Troba tots els textos del joc (cadenes i plantilles) i els sap canviar per una altra llengua.
// Una plantilla es tracta sencera, amb {0}, {1}… al lloc de cada expressió, perquè es puguin canviar d'ordre.
import { parse } from 'acorn';
export function pieces(src) {
  const out = [], ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  (function walk(n, par, k) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(x => walk(x, par, k)); return; } if (typeof n.type !== 'string') return;
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') return;
    if (n.type === 'Literal' && typeof n.value === 'string' && !(par?.type === 'Property' && k === 'key')) out.push({ s: n.start, e: n.end, key: n.value, ex: [] });
    if (n.type === 'TemplateLiteral') out.push({ s: n.start, e: n.end, tpl: 1, key: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), ex: n.expressions.map(x => [x.start, x.end]) });
    for (const p in n) if (p !== 'type' && p !== 'start' && p !== 'end') walk(n[p], n, p);
  })(ast); return out;
}
export function swap(src, dic, miss) {
  const ps = pieces(src).sort((a, b) => a.s - b.s);
  const run = (a, b, list) => { let o = '', at = a; for (const p of list.filter((p, i) => !list.some(q => q !== p && q.s <= p.s && q.e >= p.e))) { o += src.slice(at, p.s) + one(p, list); at = p.e; } return o + src.slice(at, b); };
  const one = (p, list) => { const ex = p.ex.map(([a, b]) => run(a, b, list.filter(q => q !== p && q.s >= a && q.e <= b))), t = dic[p.key]; if (t === undefined) miss?.(p.key);
    if (!p.tpl) return t === undefined ? src.slice(p.s, p.e) : JSON.stringify(t);
    const esc = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${'); return '`' + (t ?? p.key).split(/(\{\d+\})/).map(x => /^\{\d+\}$/.test(x) ? '${' + ex[+x.slice(1, -1)] + '}' : esc(x)).join('') + '`'; };
  return run(0, src.length, ps);
}
