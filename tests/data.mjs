// Invariantes del currículo y de sus archivos generados; no necesita navegador ni red.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app = new URL('../app/', import.meta.url);
const context = vm.createContext({ window: {} });
for (const name of ['data.js', 'es.js']) vm.runInContext(fs.readFileSync(new URL(name, app), 'utf8'), context);
const { HP_DATA: data, HP_ES: es } = context.window;
const seen = new Set();
const counts = {};
const characters = [];
const traditional = new Set();
for (const [i, [hz, kind, level, band, py, gloss, deps, extra]] of data.items.entries()) {
  assert.equal(typeof hz, 'string');
  assert.ok(hz.length && !seen.has(hz), `Hanzi vacío o duplicado: ${hz}`);
  seen.add(hz);
  assert.ok([0, 1, 2, 3].includes(kind), `Tipo inválido: ${hz}`);
  assert.ok(level >= 0 && level <= data.bands.length && band >= 1 && band <= data.bands.length, `Etapa inválida: ${hz}`);
  assert.equal(typeof py, 'string');
  assert.ok(Array.isArray(gloss) && gloss.length, `Sin significado: ${hz}`);
  assert.ok(deps.every(d => Number.isInteger(d) && d >= 0 && d < i), `Dependencia fuera de orden: ${hz}`);
  counts[band] = (counts[band] || 0) + 1;
  if (band <= 4 || kind === 0) assert.ok(es.g[hz]?.trim(), `Falta español: ${hz}`);
  if ([...hz].length === 1) characters.push(hz);
  if (extra?.t) {
    assert.equal(typeof extra.t, 'string', `Forma tradicional inválida: ${hz}`);
    assert.notEqual(extra.t, hz);
    const form = [...extra.t];
    assert.equal(form.length, [...hz].length, `La forma tradicional no se alinea: ${hz}`);
    [...hz].forEach((ch, j) => { if (ch !== form[j]) traditional.add(form[j]); });
  }
}
assert.equal(data.items.find(r => r[0] === '尔')?.[7]?.t, '爾', 'El carácter suelto toma su forma tradicional del contexto');
assert.equal(JSON.stringify(counts), JSON.stringify(data.counts), 'Los totales por etapa deben coincidir');
for (const [name, source] of [['es.json', es.g], ['es_etymology.json', es.e]]) {
  const curated = JSON.parse(fs.readFileSync(new URL('../build/' + name, import.meta.url), 'utf8'));
  for (const [hz, text] of Object.entries(curated)) {
    if (seen.has(hz)) assert.equal(source[hz], text, `${name}: regenerar traducción de ${hz}`);
  }
}
const shards = new Map();
context.HP_STROKES = (n, strokes) => shards.set(n, strokes);
for (const name of fs.readdirSync(new URL('strokes/', app))) {
  if (name.endsWith('.js')) vm.runInContext(fs.readFileSync(new URL('strokes/' + name, app), 'utf8'), context);
}
const drawn = new Set();
const validStrokes = (strokes, hz) => assert.ok(strokes.s.length > 0 && strokes.s.length === strokes.m.length && strokes.s.length === strokes.g.length, `Trazos incompletos: ${hz}`);
for (const [i, hz] of characters.entries()) {
  const shard = shards.get(Math.floor(i / data.shard));
  assert.ok(shard, `Falta archivo de trazos: ${hz}`);
  const strokes = shard[hz];
  if (!strokes) continue; // Algunas piezas no tienen trazos en la fuente original.
  validStrokes(strokes, hz);
  drawn.add(hz);
}
assert.deepEqual([...data.missingStrokes], characters.filter(ch => !drawn.has(ch)));
let added = 0;
for (const name of fs.readdirSync(new URL('strokes-traditional/', app))) {
  const id = name.replace(/\.js$/, '');
  vm.runInContext(fs.readFileSync(new URL('strokes-traditional/' + name, app), 'utf8'), context);
  for (const [hz, strokes] of Object.entries(shards.get(id))) {
    assert.ok(traditional.has(hz) && !drawn.has(hz), `Trazos tradicionales duplicados o sin ficha: ${hz}`);
    assert.equal(data.tradStrokes[hz], id);
    validStrokes(strokes, hz);
    drawn.add(hz);
    added++;
  }
}
assert.equal(Object.keys(data.tradStrokes).length, added);
const missing = [...traditional].filter(ch => !drawn.has(ch));
assert.deepEqual(missing.sort(), ['獃', '薙'].sort(), 'Revisar la cobertura si cambian las fuentes');
console.log(`OK: ${seen.size} ítems, orden y traducciones. Tradicionales: ${traditional.size - missing.length} con trazos (${added} nuevos), ${missing.length} sin trazos.`);
