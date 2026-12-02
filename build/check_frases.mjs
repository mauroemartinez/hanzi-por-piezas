// Valida build/frases.json contra el currículo: node build/check_frases.mjs
// Cada hanzi tiene que estar en la lista, y cada sílaba del pinyin tiene que ser
// una lectura conocida de su carácter (el tono neutro se avisa, no es error).
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const ctx = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(new URL('app/data.js', root), 'utf8'), ctx);
const items = ctx.window.HP_DATA.items;
const byH = new Map(items.map((r, i) => [r[0], { i, r }]));
const frases = JSON.parse(fs.readFileSync(new URL('build/frases.json', root), 'utf8'));

const bare = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Lecturas que un carácter toma dentro de las palabras de la lista (便 es «pián» en 便宜).
const inWords = new Map();
for (const [h, , , , py] of items) {
  const chars = [...h];
  const syl = py.split(/\s+/);
  if (chars.length < 2 || chars.length !== syl.length) continue;
  chars.forEach((ch, n) => { if (!inWords.has(ch)) inWords.set(ch, new Set()); inWords.get(ch).add(syl[n].toLowerCase()); });
}
const readings = ch => {
  const [, , , , py, , , x = {}] = byH.get(ch).r;
  return new Set([py, ...(x.f || []).map(f => f[0]), ...(x.r || []), ...(inWords.get(ch) || [])].map(s => s.toLowerCase()));
};
const HAN = /\p{Script=Han}/u;
const errors = [];
const warns = [];
const seen = new Set();
for (const f of frases) {
  const id = f.h;
  if (seen.has(id)) errors.push(`${id}: repetida`);
  seen.add(id);
  for (const k of ['h', 'py', 't', 'es', 'lit']) if (typeof f[k] !== 'string' || !f[k].trim()) errors.push(`${id}: falta «${k}»`);
  if (!['c', 'r', 'd'].includes(f.t)) errors.push(`${id}: tipo desconocido`);
  for (const k of ['es', 'lit', 'nota']) if (f[k] && /\s$|^\s/.test(f[k])) errors.push(`${id}: espacios de más en «${k}»`);
  const chars = [...f.h].filter(c => HAN.test(c));
  const syl = f.py.replace(/[,.!?]/g, ' ').trim().split(/\s+/);
  if (chars.length !== syl.length) { errors.push(`${id}: ${chars.length} caracteres y ${syl.length} sílabas`); continue; }
  chars.forEach((ch, n) => {
    if (!byH.has(ch)) { errors.push(`${id}: ${ch} no está en el currículo`); return; }
    const known = readings(ch);
    const s = syl[n].toLowerCase();
    if (known.has(s)) return;
    if ([...known].some(r => bare(r) === bare(s))) warns.push(`${id}: ${ch} «${s}» (lecturas: ${[...known].join(', ')})`);
    else errors.push(`${id}: ${ch} no se lee «${s}» (lecturas: ${[...known].join(', ')})`);
  });
  const item = byH.get(f.h);
  if (item && item.r[4].toLowerCase() !== f.py.toLowerCase()) warns.push(`${id}: el currículo dice «${item.r[4]}»`);
}
// Oraciones de ejemplo: build/ejemplos.json es { ficha: [[oración, pinyin, español], …] },
// de la más simple a la más avanzada.
const ejemplos = JSON.parse(fs.readFileSync(new URL('build/ejemplos.json', root), 'utf8'));
let oraciones = 0;
for (const [key, lines] of Object.entries(ejemplos)) {
  if (!byH.has(key)) errors.push(`ejemplo ${key}: la ficha no está en el currículo`);
  if (!Array.isArray(lines) || !lines.length || lines.length > 3) { errors.push(`ejemplo ${key}: lleva de 1 a 3 oraciones`); continue; }
  for (const line of lines) {
    oraciones++;
    if (!Array.isArray(line) || line.length !== 3 || line.some(s => typeof s !== 'string' || !s.trim() || s !== s.trim())) { errors.push(`ejemplo ${key}: cada oración es [chino, pinyin, español]`); continue; }
    const [hz, py] = line;
    if (!hz.includes(key)) errors.push(`ejemplo ${key}: «${hz}» no usa la ficha`);
    for (const ch of hz) if (HAN.test(ch) && !byH.has(ch)) errors.push(`ejemplo ${key}: ${ch} no está en el currículo («${hz}»)`);
    if (HAN.test(py) || !/[a-zü]/i.test(py)) errors.push(`ejemplo ${key}: revisar el pinyin de «${hz}»`);
  }
}

for (const w of warns) console.log('aviso: ' + w);
for (const e of errors) console.log('ERROR: ' + e);
const n = t => frases.filter(f => f.t === t).length;
console.log(`${frases.length} frases: ${n('c')} chengyu, ${n('r')} refranes, ${n('d')} deseos · ${Object.keys(ejemplos).length} fichas con ${oraciones} oraciones de ejemplo · ${errors.length} errores, ${warns.length} avisos`);
if (!errors.length && process.argv.includes('--write')) {
  const head = '// Generado por «node build/check_frases.mjs --write». Editá build/frases.json y build/ejemplos.json.\n';
  fs.writeFileSync(new URL('app/frases.js', root), head + 'window.HP_FRASES=' + JSON.stringify(frases) + ';\nwindow.HP_EJEMPLOS=' + JSON.stringify(ejemplos) + ';\n');
  console.log('app/frases.js actualizado');
}
process.exit(errors.length ? 1 : 0);
