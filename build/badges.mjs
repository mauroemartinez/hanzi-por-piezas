// Etiquetas de lenguajes del README (español e inglés), con el porcentaje que calcula GitHub.
// Uso: node build/badges.mjs   (lee la API pública de GitHub y reescribe el bloque entre
// <!-- lenguajes:inicio --> y <!-- lenguajes:fin --> en README.md y README.en.md).
// Qué cuenta y qué no lo decide .gitattributes: los datos generados no suman.
import fs from 'node:fs';

const REPO = 'mauroemartinez/hanzi-por-piezas';
// Colores de GitHub (linguist) e ícono de Simple Icons de cada lenguaje.
const LOOK = {
  JavaScript: ['f1e05a', 'javascript', 'black'],
  CSS: ['663399', 'css', 'white'],
  Python: ['3572A5', 'python', 'white'],
  HTML: ['e34c26', 'html5', 'white'],
  PLpgSQL: ['336790', 'postgresql', 'white'],
  TypeScript: ['3178c6', 'typescript', 'white'],
};

const r = await fetch(`https://api.github.com/repos/${REPO}/languages`, { headers: { 'User-Agent': 'hanzi-por-piezas-badges' } });
if (!r.ok) throw new Error('GitHub respondió ' + r.status);
const langs = Object.entries(await r.json());
const total = langs.reduce((a, [, n]) => a + n, 0);
const badges = langs.map(([name, n]) => {
  const pct = (100 * n / total).toFixed(1);
  const [color, logo, logoColor] = LOOK[name] || ['8b949e', '', 'white'];
  const label = encodeURIComponent(name.replace(/-/g, '--'));
  const icon = logo ? `&logo=${logo}&logoColor=${logoColor}` : '';
  return `![${name} ${pct}%](https://img.shields.io/badge/${label}-${pct}%25-${color}?style=flat-square${icon})`;
}).join('\n');

for (const file of ['README.md', 'README.en.md']) {
  const s = fs.readFileSync(file, 'utf8');
  const re = /(<!-- lenguajes:inicio -->)[\s\S]*?(<!-- lenguajes:fin -->)/;
  if (!re.test(s)) throw new Error(file + ': falta el bloque <!-- lenguajes:inicio --> … <!-- lenguajes:fin -->');
  fs.writeFileSync(file, s.replace(re, `$1\n${badges}\n$2`));
}
console.log(langs.map(([name, n]) => `${name} ${(100 * n / total).toFixed(1)}%`).join(' · '));
