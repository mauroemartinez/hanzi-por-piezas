// Genera app/voces.js: qué palabras y caracteres de la app tienen grabación de una persona
// en audio-cmn (voz de Yue Tan, CC BY-SA). Así la app no prueba archivos que no existen.
// Uso: node build/audio_words.mjs   (lee el árbol del repositorio con la API pública de GitHub)
import fs from 'node:fs';
import vm from 'node:vm';

const COMMIT = 'f759a0f18f27690742957619e1248ed91e9b3f2c';   // el mismo que usan las sílabas (app/pinyin.js)
const DIR = '64k/hsk/';
const r = await fetch(`https://api.github.com/repos/hugolpz/audio-cmn/git/trees/${COMMIT}?recursive=1`, { headers: { 'User-Agent': 'hanzi-por-piezas-build' } });
if (!r.ok) throw new Error('GitHub respondió ' + r.status);
const tree = (await r.json()).tree;
const recorded = new Set(tree.map(t => t.path).filter(p => p.startsWith(DIR + 'cmn-') && p.endsWith('.mp3'))
  .map(p => p.slice(DIR.length + 4, -4)));

// Solo las que están en la lista de la app.
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync('app/data.js', 'utf8'), ctx);
const data = ctx.window.HP_DATA;
const hanzi = new Set(data.items.map(it => it[0]));   // cada ítem empieza por su hanzi
const words = [...recorded].filter(w => hanzi.has(w)).sort();
if (words.length < 1000) throw new Error('Muy pocas palabras en común (' + words.length + '): ¿cambió el formato de data.js?');

fs.writeFileSync('app/voces.js', `// Generado por build/audio_words.mjs. No editar a mano.
// Palabras con grabación de una persona: Yue Tan, audio-cmn (CC BY-SA 4.0).
window.HP_VOICES = {
  base: "https://cdn.jsdelivr.net/gh/hugolpz/audio-cmn@${COMMIT}/${DIR}cmn-",
  words: ${JSON.stringify(words.join(' '))}
};
`);
console.log(`${words.length} de ${recorded.size} grabaciones están en la lista de la app.`);
