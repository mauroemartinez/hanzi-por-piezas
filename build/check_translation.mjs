// Valida un lote traducido: node check.mjs <lote.tsv> <salida.json>
import fs from 'node:fs';

const [, , tsvPath, jsonPath] = process.argv;
const rows = fs.readFileSync(tsvPath, 'utf8').split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
const isHints = /pistas/.test(tsvPath);
let out;
try { out = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch (e) { console.log('ERROR: el JSON no se puede leer: ' + e.message); process.exit(1); }

const errors = [];
const warns = [];
const keys = Object.keys(out);
const want = rows.map(r => r[0]);
const wantSet = new Set(want);
for (const k of want) if (!(k in out)) errors.push('falta la clave ' + k);
for (const k of keys) if (!wantSet.has(k)) errors.push('clave de más: ' + k);
if (!errors.length && keys.join('') !== want.join('')) warns.push('las claves no están en el mismo orden que el lote');

const HAN = /[⺀-⿟㐀-䶿一-鿿豈-﫿]|[\uD840-\uD87F][\uDC00-\uDFFF]/g;
const ENGLISH = /\b(the|of|to|and|with|for|from|that|which|used|sb|sth|esp|variant|see|also|classifier|particle|surname|abbr)\b/i;
for (const r of rows) {
  const k = r[0];
  const v = out[k];
  if (v == null) continue;
  if (typeof v !== 'string' || !v.trim()) { errors.push(k + ': valor vacío o no es texto'); continue; }
  if (v !== v.trim()) errors.push(k + ': espacios al principio o al final');
  if (/[\t\n\r]/.test(v)) errors.push(k + ': tiene tabulaciones o saltos de línea');
  if (ENGLISH.test(v)) warns.push(k + ': ¿inglés sin traducir? → ' + v);
  if (isHints) {
    const a = (r[2].match(HAN) || []).slice().sort().join('');
    const b = (v.match(HAN) || []).slice().sort().join('');
    if (a !== b) warns.push(k + ': los hanzi de la pista no coinciden (' + (r[2].match(HAN) || []).join('') + ' / ' + (v.match(HAN) || []).join('') + ') → ' + v);
    if (/[.]$/.test(v)) errors.push(k + ': termina en punto → ' + v);
    if (r[1] === 'pictofonético' && /^[A-ZÁÉÍÓÚÑ]/.test(v)) warns.push(k + ': pista pictofonética con mayúscula → ' + v);
    if (r[1] !== 'pictofonético' && /^[a-záéíóúñ]/.test(v)) warns.push(k + ': pista sin mayúscula inicial → ' + v);
  } else {
    let depth = 0;
    for (const ch of v) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ';' && depth > 0) { errors.push(k + ': punto y coma dentro de un paréntesis → ' + v); break; }
    }
    if ((v.match(/\(/g) || []).length !== (v.match(/\)/g) || []).length) errors.push(k + ': paréntesis sin cerrar → ' + v);
    if (/[.]$/.test(v) && !/…$/.test(v)) errors.push(k + ': termina en punto → ' + v);
    if (/;(?! )/.test(v) || / ;/.test(v)) errors.push(k + ': separador mal escrito (va «; ») → ' + v);
    if (v.length > 90) warns.push(k + ': glosa larga (' + v.length + ') → ' + v);
    if (v.split('; ').length > 4) warns.push(k + ': más de 4 acepciones → ' + v);
    if (v.split('; ').some(s => !s.trim())) errors.push(k + ': acepción vacía → ' + v);
  }
}
if (isHints) {
  // la misma pista pictofonética en inglés debe dar la misma traducción
  const seen = new Map();
  for (const r of rows) {
    if (r[1] !== 'pictofonético' || out[r[0]] == null) continue;
    const prev = seen.get(r[2]);
    if (prev && prev[1] !== out[r[0]]) warns.push(`«${r[2]}» traducido distinto: ${prev[0]} → ${prev[1]} / ${r[0]} → ${out[r[0]]}`);
    else if (!prev) seen.set(r[2], [r[0], out[r[0]]]);
  }
}
for (const w of warns) console.log('aviso: ' + w);
for (const e of errors) console.log('ERROR: ' + e);
console.log(`${rows.length} filas, ${keys.length} claves, ${errors.length} errores, ${warns.length} avisos`);
console.log(errors.length ? 'FALLA' : 'OK');
process.exit(errors.length ? 1 : 0);
