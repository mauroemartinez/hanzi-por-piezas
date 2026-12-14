/* Hanzi por piezas · github.com/mauroemartinez
   Datos, progreso, repaso espaciado (FSRS-4.5), trazos y vistas. Sin dependencias
   propias: Hanzi Writer (CDN) es opcional y solo se usa para animar y practicar. */
(() => {
'use strict';

const SVGNS = 'http://www.w3.org/2000/svg';
const HW_URL = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js';
const DAY = 86400000;
const BATCH = 5;
const WEEKDAY = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const KIND = ['Pieza', 'Carácter', 'Palabra', 'Carácter'];
const IDS_OPS = new Set('⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻');
const POS = {
  n: 'sustantivo', v: 'verbo', a: 'adjetivo', d: 'adverbio', m: 'numeral', q: 'clasificador',
  r: 'pronombre', p: 'preposición', c: 'conjunción', u: 'partícula', y: 'partícula modal',
  e: 'interjección', o: 'onomatopeya', i: 'modismo', l: 'frase hecha', t: 'expresión de tiempo',
  f: 'posición', s: 'lugar', nr: 'nombre propio', ns: 'topónimo', nz: 'nombre propio',
  b: 'adjetivo', z: 'adjetivo', vn: 'verbo', an: 'adjetivo', ad: 'adjetivo', h: 'prefijo', k: 'sufijo',
};

// ============ utilidades ============
const $ = (sel, root = document) => root.querySelector(sel);
const fmt = n => n.toLocaleString('es-AR');
const pad2 = n => String(n).padStart(2, '0');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const round2 = x => Math.round(x * 100) / 100;
const plural = (n, one, many) => (n === 1 ? one : many);
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function append(el, kids) {
  for (const k of kids) {
    if (k == null || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'hidden') el.hidden = true;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, kids);
  return el;
}
function svgEl(tag, attrs) {
  const el = document.createElementNS(SVGNS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}
const ICONS = {
  play: ['M8 5.5v13l10.5-6.5z', true],
  stop: ['M7 7h10v10H7z', true],
  pencil: ['M20.5 3.5l-6.8 6.8M13 9.6l1.4 1.4M12.6 11.3c-2.5-1-5.1.5-5.9 3.1-.5 1.7-1.4 3.1-2.7 4.3 3.1.4 6.3-.6 8.2-3 1.2-1.5 1.5-3.1.4-4.4z', false],
  sound: ['M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11', false],
  back: ['M14.5 5.5L8 12l6.5 6.5', false],
  undo: ['M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', false],
  star: ['M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z', false],
};
function icon(name, extra) {
  const [d, filled] = ICONS[name];
  const svg = svgEl('svg', { viewBox: '0 0 24 24', class: 'ico' + (filled ? ' ico-fill' : '') + (extra ? ' ' + extra : ''), 'aria-hidden': 'true' });
  svg.append(svgEl('path', { d }));
  return svg;
}
// Atajo de teclado dibujado sobre un botón; solo se ve donde hay teclado y mouse.
const keyHint = key => h('kbd', { class: 'kbd', 'aria-hidden': 'true', text: key });
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject({ code: 'timeout' }), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

// ============ carga de datos ============
// Los datos viajan como archivos .js para que la página funcione también abierta
// desde el disco; si un <script> propio no carga, se leen con fetch.
function loadJsFile(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('no cargó ' + url));
    document.head.append(s);
  });
}
async function fetchWrapped(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}
async function loadGlobal(url, name) {
  try {
    await loadJsFile(url);
    if (window[name]) return window[name];
  } catch (e) { /* se intenta con fetch */ }
  const data = await fetchWrapped(url);
  window[name] = data;
  return data;
}

let D = null;            // datos crudos
let ES = {};             // glosas en español (parciales)
let ES_E = {};           // pistas de etimología en español (parciales)
let ITEMS = [];          // currículo en orden
let BY_H = new Map();    // hanzi -> ítem
let USED = [];           // índice -> ítems que lo usan

function decode() {
  ITEMS = D.items.map((r, i) => ({ i, h: r[0], kind: r[1], level: r[2], band: r[3], py: r[4], en: r[5], deps: r[6], x: r[7] || {} }));
  BY_H = new Map(ITEMS.map(it => [it.h, it]));
  USED = ITEMS.map(() => []);
  let ord = 0;
  for (const it of ITEMS) {
    for (const d of it.deps) USED[d].push(it.i);
    if ([...it.h].length === 1) it.ord = ord++;
  }
}
function leafList(it) {
  if (it._l) return it._l;
  const out = [];
  const seq = it.x.d;
  if (seq) {
    for (const ch of seq) {
      if (IDS_OPS.has(ch) || ch === '？' || ch === it.h || out.includes(ch)) continue;
      out.push(ch);
    }
  }
  return (it._l = out);
}
function senses(it) {
  if (meta.lang === 'es') {
    const es = ES[it.h];
    if (es) return { list: es.split(/;\s*/), lang: 'es' };
  }
  return { list: it.en, lang: 'en' };
}
const shortGloss = (it, n = 2) => senses(it).list.slice(0, n).join('; ');
const levelLabel = it => (it.level ? D.bands[it.level - 1] : 'Extra');
// Pista de etimología, en español si está traducida.
const hintOf = it => (it.x.e ? (meta.lang === 'es' && ES_E[it.h]) || it.x.e[1] : '');
const selectedHanzi = it => (meta.script === 'traditional' && it.x.t) || it.h;
const scriptLang = () => meta.script === 'traditional' ? 'zh-Hant' : 'zh-Hans';
function alternateHanzi(it) {
  if (!it.x.t) return null;
  const traditional = meta.script === 'traditional';
  return h('span', { class: 'writing-variant' }, traditional ? 'Simplificado ' : 'Tradicional ',
    h('b', { class: 'zh', lang: traditional ? 'zh-Hans' : 'zh-Hant', text: traditional ? it.h : it.x.t }));
}

// Búsqueda: 0 coincide el hanzi, 1 pinyin exacto, 2 empieza igual, 3 pinyin lo contiene,
// 4 aparece en el significado; -1 no coincide. El pinyin se compara sin tonos, salvo
// que se escriban con número («hao3», «ni3hao3»); «v» vale por «ü» («nv» encuentra 女).
function searchKeys(it) {
  if (it._s) return it._s;
  let py = it.py;
  if (it.x.f) py += ' ' + it.x.f.map(f => f[0]).join(' ');
  if (it.x.r) py += ' ' + it.x.r.join(' ');
  py = plain(py);
  const main = plain(it.py).replace(/\s+/g, '');
  return (it._s = { py, joined: py.replace(/\s+/g, ''), main, gloss: plain(it.en.join(' ') + ' ' + (ES[it.h] || '')) });
}
const TONE_MARK = { '̄': 1, '́': 2, '̌': 3, '̀': 4 };
function toneMap(py) {           // «hǎo kàn» -> letras «haokan» y, letra por letra, el tono que lleva encima
  let letters = '';
  const tones = [];
  for (const ch of py.normalize('NFD').toLowerCase()) {
    if (TONE_MARK[ch]) { if (tones.length) tones[tones.length - 1] = TONE_MARK[ch]; }
    else if (ch >= 'a' && ch <= 'z') { letters += ch; tones.push(0); }
  }
  return { letters, tones };
}
function toneQuery(py) {         // «ni3hao» -> [['ni', 3], ['hao', -1]]; null si no trae tonos con número
  if (!/^(?:[a-z]+[0-5])+[a-z]*$/.test(py)) return null;
  const segs = [];
  const rest = py.replace(/([a-z]+)([0-5])/g, (_, s, n) => { segs.push([s, +n]); return ''; });
  if (rest) segs.push([rest, -1]);
  return segs;
}
function toneMatch(map, segs) {  // 0 no coincide; 1 es toda la lectura; 2 está al principio; 3 está adentro
  const want = segs.map(s => s[0]).join('');
  let best = 0;
  for (let at = map.letters.indexOf(want); at >= 0 && best !== 1; at = map.letters.indexOf(want, at + 1)) {
    let pos = at;
    let ok = true;
    for (const [s, tone] of segs) {
      if (tone >= 0) {             // una sílaba lleva una sola marca; el tono neutro (0 o 5), ninguna
        let found = 0;
        let marks = 0;
        for (let i = pos; i < pos + s.length; i++) if (map.tones[i]) { found = map.tones[i]; marks++; }
        if (tone === 0 || tone === 5 ? marks !== 0 : marks !== 1 || found !== tone) { ok = false; break; }
      }
      pos += s.length;
    }
    if (!ok) continue;
    const tier = at > 0 ? 3 : want.length === map.letters.length ? 1 : 2;
    if (!best || tier < best) best = tier;
  }
  return best;
}
function toneTier(it, segs) {
  const maps = it._t || (it._t = [it.py].concat(it.x.f ? it.x.f.map(f => f[0]) : [], it.x.r || []).map(toneMap));
  const main = toneMatch(maps[0], segs);
  if (main) return main;
  for (let i = 1; i < maps.length; i++) if (toneMatch(maps[i], segs)) return 3;
  return 0;
}
function searchQuery(text) {
  const q = plain(text.trim());
  const py = q.replace(/\s+/g, '').replace(/([ln])v/g, '$1u');
  return { q, py, tones: toneQuery(py) };
}
function searchTier(it, s) {
  if (it.h.includes(s.q) || it.x.t?.includes(s.q)) return 0;
  const k = searchKeys(it);
  if (s.tones) return toneTier(it, s.tones) || (k.gloss.includes(s.q) ? 4 : -1);
  if (k.main === s.py) return 1;
  if (k.main.startsWith(s.py)) return 2;
  if (k.py.includes(s.q) || k.joined.includes(s.py)) return 3;
  return k.gloss.includes(s.q) ? 4 : -1;
}

// ============ trazos ============
// Hanzi Writer se pide aparte y sin frenar el arranque: si el CDN tarda o no hay
// conexión, la página funciona igual y solo faltan la animación y la práctica.
const hw = { state: 'loading', wait: null };
hw.wait = (window.HanziWriter ? Promise.resolve() : loadJsFile('vendor/hanzi-writer.min.js').catch(() => loadJsFile(HW_URL)))
  .then(() => !!window.HanziWriter, () => false)
  .then(ok => { hw.state = ok ? 'ready' : 'failed'; return ok; });

const shardCache = new Map();
const shardWait = new Map();
window.HP_STROKES = (n, data) => {
  const done = shardWait.get(n);
  if (done) done(data); else shardCache.set(n, Promise.resolve(data));
};
const shardUrl = n => (typeof n === 'number' ? 'strokes/' : 'strokes-traditional/') + String(n).padStart(3, '0') + '.js';
// Todos los archivos de trazos de la escritura elegida: sirve para guardarlos y estudiar sin conexión.
function allShardUrls() {
  const ns = new Set();
  for (const it of ITEMS) if (it.ord != null) ns.add(Math.floor(it.ord / D.shard));
  if (meta.script === 'traditional') for (const n of Object.values(D.tradStrokes || {})) ns.add(n);
  return [...ns].map(shardUrl);
}
function loadShard(n) {
  if (shardCache.has(n)) return shardCache.get(n);
  const url = shardUrl(n);
  const p = new Promise(resolve => {
    let settled = false;
    const finish = data => { if (settled) return; settled = true; shardWait.delete(n); resolve(data); };
    shardWait.set(n, finish);
    loadJsFile(url)
      .then(() => { if (!settled) throw new Error('vacío'); })
      .catch(() => fetchWrapped(url).then(finish, () => { shardCache.delete(n); finish({}); }));
  });
  shardCache.set(n, p);
  return p;
}
function strokeShard(ch) {
  if (D.tradStrokes?.[ch] != null) return D.tradStrokes[ch];
  const it = BY_H.get(ch);
  if (it?.ord == null || D.missingStrokes?.includes(ch)) return null;
  return Math.floor(it.ord / D.shard);
}
function strokesFor(ch) {
  const shard = strokeShard(ch);
  return shard == null ? Promise.resolve(null) : loadShard(shard).then(o => o[ch] || null);
}
function glyphSvg(data, colorOf) {
  const svg = svgEl('svg', { viewBox: '0 0 1024 1024', class: 'glyph-svg', 'aria-hidden': 'true' });
  const g = svgEl('g', { transform: 'scale(1,-1) translate(0,-900)' });
  data.s.forEach((d, i) => {
    const path = svgEl('path', { d });
    path.style.fill = colorOf(i);
    g.append(path);
  });
  svg.append(g);
  return svg;
}
const pieceVar = i => 'var(--p' + (i % 6) + ')';
// Hanzi Writer solo entiende hex y rgb: los colores del tema (oklch) se pasan por un
// canvas de un píxel para obtener su rgb.
const rgbCache = new Map();
function rgbOf(color) {
  if (!rgbCache.has(color)) {
    let out = color;
    try {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#000';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      out = 'rgb(' + r + ',' + g + ',' + b + ')';
    } catch (e) { /* queda el color tal cual */ }
    rgbCache.set(color, out);
  }
  return rgbCache.get(color);
}

const liveStages = [];
const dialogStages = [];

function makeStage(it, opts = {}) {
  const original = [...it.h];
  const chars = [...selectedHanzi(it)];
  const single = chars.length === 1;
  // Los colores de las piezas corresponden a la descomposición de la forma simplificada.
  const leaves = single && chars[0] === it.h ? leafList(it) : [];
  const uniq = [...new Set(chars)];
  const neutral = !!opts.neutral;
  const data = chars.map(() => null);
  let mode = 'static';
  let writer = null;

  const row = h('div', { class: 'cells ' + (single ? 'one' : 'n' + Math.min(4, chars.length)) });
  const note = h('div', { class: 'stage-note' });
  const el = h('div', { class: 'stage' }, row, note);
  const cells = chars.map((ch, idx) => {
    const target = BY_H.get(chars.length === original.length ? original[idx] : ch);
    const cell = single || neutral || !target
      ? h('div', { class: 'cell', lang: scriptLang() })
      : h('button', { class: 'cell', type: 'button', lang: scriptLang(), 'aria-label': 'Ver ' + ch, onclick: () => openDetail(target) });
    row.append(cell);
    return cell;
  });

  function colorFor(idx, i) {
    if (neutral) return 'var(--ink)';
    if (!single) return pieceVar(uniq.indexOf(chars[idx]));
    const g = data[idx].g ? data[idx].g[i] : -1;
    return g >= 0 && g < leaves.length ? pieceVar(g) : 'var(--ink)';
  }
  function paint(idx) {
    if (opts.blank) { cells[idx].replaceChildren(); return; }
    if (data[idx]) {
      const glyph = glyphSvg(data[idx], i => colorFor(idx, i));
      if (cells[idx].tagName !== 'BUTTON') {
        glyph.removeAttribute('aria-hidden');
        glyph.setAttribute('role', 'img');
        glyph.setAttribute('aria-label', chars[idx]);
      }
      cells[idx].replaceChildren(glyph);
    } else {
      const cls = 'cell-text' + (!neutral && !single ? ' c' + (uniq.indexOf(chars[idx]) % 6) : '');
      cells[idx].replaceChildren(h('span', { class: cls, text: chars[idx] }));
    }
  }
  function paintAll() { cells.forEach((_, i) => paint(i)); }

  function hwOptions(size, extra) {
    const cs = getComputedStyle(document.documentElement);
    const tok = name => rgbOf(cs.getPropertyValue(name).trim());
    return Object.assign({
      width: size, height: size, padding: Math.round(size * 0.08),
      strokeColor: tok('--ink'), outlineColor: tok('--outline'),
      drawingColor: tok('--accent'), highlightColor: tok('--accent'),
      strokeAnimationSpeed: 1.1, delayBetweenStrokes: 160, drawingWidth: 6,
      // Una pista dibuja el trazo con su dirección en algo más de medio segundo y después se borra.
      strokeHighlightSpeed: 0.5,
      charDataLoader: (ch, done) => { strokesFor(ch).then(d => { if (d) done({ strokes: d.s, medians: d.m }); }); },
    }, extra);
  }
  function mount() {
    const cell = cells[0];
    const size = cell.clientWidth || 240;
    const box = h('div', { class: 'hw' });
    cell.replaceChildren(box);
    return { box, size };
  }
  function stop() {
    if (!writer) return;
    try { writer.cancelQuiz(); } catch (e) { /* no estaba en práctica */ }
    try { writer.pauseAnimation(); } catch (e) { /* no estaba animando */ }
    writer = null;
  }
  function reset() { stop(); mode = 'static'; note.replaceChildren(); paintAll(); }
  function ready() { return single && !!window.HanziWriter && !!data[0]; }
  function animate() {
    if (!ready()) return;
    stop();
    mode = 'anim';
    note.replaceChildren();
    const { box, size } = mount();
    const w = (writer = window.HanziWriter.create(box, chars[0], hwOptions(size, { showCharacter: false, showOutline: true })));
    w.animateCharacter({ onComplete: () => setTimeout(() => { if (writer === w && mode === 'anim') reset(); }, 1100) });
  }
  function quiz(outline, onDone) {
    if (!ready()) return false;
    stop();
    mode = 'quiz';
    const { box, size } = mount();
    let mistakes = 0;
    next = 0;
    hints = 0;
    const w = (writer = window.HanziWriter.create(box, chars[0], hwOptions(size, {
      showCharacter: false, showOutline: outline, showHintAfterMisses: 3, highlightOnComplete: true,
    })));
    w.quiz({
      onMistake: () => { mistakes++; },
      onCorrectStroke: d => { if (d && Number.isInteger(d.strokeNum)) next = d.strokeNum + 1; },
      onComplete: s => { if (writer === w) onDone(s && typeof s.totalMistakes === 'number' ? s.totalMistakes : mistakes, hints); },
    });
    return true;
  }
  // Ayuda: muestra un instante el trazo que toca, con su dirección. No lo cuenta como hecho:
  // después hay que escribirlo igual. Se puede pedir en cualquier momento de la práctica.
  let next = 0;
  let hints = 0;
  function hint() {
    if (mode !== 'quiz' || !writer || typeof writer.highlightStroke !== 'function') return false;
    hints++;
    writer.highlightStroke(next);
    return true;
  }
  function practice(outline) {
    const ok = quiz(outline, (n, helped) => {
      note.replaceChildren(
        h('span', { text: (n ? n + plural(n, ' error', ' errores') : 'Sin errores') + (helped ? ' · ' + helped + plural(helped, ' ayuda', ' ayudas') : '') }),
        h('button', { class: 'btn btn-chip', type: 'button', onclick: () => practice(false), text: 'Otra vez, sin guía' }),
        h('button', { class: 'btn btn-chip', type: 'button', onclick: reset, text: 'Listo' }));
    });
    if (!ok) return;
    note.replaceChildren(
      h('span', { text: outline ? 'Dibujá cada trazo sobre la guía.' : 'Dibujá el carácter de memoria.' }),
      hintButton(hint, 'btn-chip'),
      h('button', { class: 'btn btn-chip', type: 'button', onclick: reset, text: 'Salir' }));
  }

  paintAll();
  const loaded = Promise.all(chars.map((ch, idx) => strokesFor(ch).then(d => {
    if (!d) return;
    data[idx] = d;
    if (mode === 'static') paint(idx);
    if (single && opts.onData) opts.onData(d);
  })));
  return { el, note, row, loaded, animate, practice, quiz, hint, reset, stop, ready };
}
function hintButton(run, cls = 'btn-ghost') {
  return h('button', { class: 'btn ' + cls + ' hint-btn', type: 'button', title: 'Muestra un instante el trazo que sigue; después lo escribís vos' + (cls === 'btn-chip' ? '' : ' (tecla H)'), onclick: run },
    'Ver próximo trazo', cls === 'btn-chip' ? null : keyHint('H'));
}

// ============ audio ============
const audio = { voice: null, tts: null, rate: 0.85, onVoices: null };
function refreshAudioFlag() {
  document.documentElement.classList.toggle('can-speak', !!(audio.voice || audio.tts || (audio.human && recorded.size)));
}
// Voz grabada: palabras y caracteres dichos por una persona (Yue Tan, audio-cmn). Las que no
// tienen grabación, y las oraciones, usan la voz del dispositivo.
const HUMAN_VOICE = '@grabada';
const recorded = new Set((window.HP_VOICES?.words || '').split(' ').filter(Boolean));
// La voz elegida y la velocidad se guardan solo en este dispositivo: cada equipo trae voces distintas.
const LS_VOICE = 'hp1.voice';
const RATES = [[0.7, 'Lenta'], [0.85, 'Normal'], [1, 'Rápida']];
function voicePref() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(LS_VOICE)); } catch (e) { v = null; }
  v = v && typeof v === 'object' ? v : {};
  return { name: typeof v.name === 'string' ? v.name : '', rate: RATES.some(r => r[0] === v.rate) ? v.rate : 0.85 };
}
function zhVoices() {
  try { return speechSynthesis.getVoices().filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue/i.test(v.lang)); } catch (e) { return []; }
}
function pickVoice() {
  const zh = zhVoices();
  const pref = voicePref();
  audio.human = pref.name === HUMAN_VOICE && recorded.size > 0;
  audio.voice = zh.find(v => v.name === pref.name) || zh.find(v => /CN|Hans/i.test(v.lang)) || zh[0] || null;
  audio.rate = pref.rate;
  refreshAudioFlag();
  if (audio.onVoices) audio.onVoices();
}
function initAudio() {
  if ('speechSynthesis' in window) {
    pickVoice();
    try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) { /* sin evento */ }
  }
}
async function initTts(claude) {
  // La voz de la plataforma es solo un respaldo cuando el navegador no trae voz en chino.
  try {
    const t = await claude.use('tts');
    if (!t || typeof t.languages !== 'function') return;
    const langs = await t.languages().catch(() => null);
    if (!langs || !langs.some(l => /^zh/i.test(l))) return;
    audio.tts = t;
    t.onState(e => document.documentElement.classList.toggle('tts-speaking', e.state !== 'idle'));
    refreshAudioFlag();
  } catch (e) { /* sin voz de la plataforma */ }
}
function speak(text, toggle) {
  if (audio.human && recorded.has(text)) {
    if (toggle && syllablePlayer && !syllablePlayer.paused && syllablePlayer.hpText === text) { syllablePlayer.pause(); return; }
    syllablePlayer?.pause();
    try { speechSynthesis.cancel(); } catch (e) { /* sin voz del sistema */ }
    const player = new Audio(window.HP_VOICES.base + encodeURIComponent(text) + '.mp3');
    player.hpText = text;
    player.playbackRate = audio.rate < 0.8 ? 0.8 : audio.rate > 0.9 ? 1.15 : 1;   // lenta, normal o rápida
    syllablePlayer = player;
    // Sin internet (o si falla), la dice la voz del dispositivo.
    player.play().catch(() => { if (syllablePlayer === player) speakTts(text, toggle); });
    return;
  }
  speakTts(text, toggle);
}
function speakTts(text, toggle) {
  syllablePlayer?.pause();
  if (audio.voice) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = audio.voice;
      u.lang = audio.voice.lang;
      u.rate = audio.rate;
      speechSynthesis.speak(u);
    } catch (e) { /* sin audio */ }
    return;
  }
  const t = audio.tts;
  if (!t) return;
  if (toggle && t.active()) { t.stop().catch(() => {}); return; }
  t.speak(text, { language: 'zh-CN' }).catch(e => {
    if (e && (e.code === 'not_granted' || e.code === 'unavailable')) { audio.tts = null; refreshAudioFlag(); }
  });
}
function speakButton(text) {
  return h('button', { class: 'btn btn-chip speak-btn', type: 'button', title: 'Escuchar', onclick: e => { speak(text, true); if (e.detail) e.currentTarget.blur(); } },   // con el mouse no se queda con el foco: Enter sigue siendo «Siguiente»
    icon('sound', 'ico-sound'), icon('stop', 'ico-stop'), h('span', { class: 'lbl', text: 'Escuchar' }));
}

let syllablePlayer;
const pinyinCatalog = window.HP_PINYIN;
const syllables = pinyinCatalog?.index.split(' ').map(key => key.replace(/\d/g, '')).filter(key => key !== 'jv') || [];
function playSyllable(key, tone, status) {
  if (!syllables.includes(key) || tone < 1 || tone > 4) return;
  syllablePlayer?.pause();
  if (audio.voice) speechSynthesis.cancel();
  const file = key === 'ju' && tone === 4 ? 'jv' : key;
  const player = new Audio(pinyinCatalog.base + file + tone + '.mp3');
  syllablePlayer = player;
  status.textContent = '';
  player.play().catch(() => {
    if (syllablePlayer === player) status.textContent = 'No se pudo reproducir el audio. Probá de nuevo.';
  });
}

function syllableOf(py) {
  const spelling = py.toLowerCase().normalize('NFC').replace(/[üǖǘǚǜ]/g, 'v');
  if (!/^[\p{L}\p{M}]+$/u.test(spelling)) return null;
  const { letters, tones } = toneMap(py);
  const tone = tones.find(Boolean);
  const key = plain(spelling);
  return tone && letters && syllables.includes(key) ? { key, tone } : null;
}

// ============ progreso (local) ============
const LS_CARDS = 'hp1.cards';
const LS_META = 'hp1.meta';
let cards = {};          // hanzi -> [estabilidad, dificultad, vence, último repaso, repasos, fallos, última edición]
let meta = defaultMeta();
let saveTimer = 0;

const PET_IDS = ['jiao', 'bao', 'yuan', 'bing'];
const DAYS_MAX = 4000;       // días de estudio que se recuerdan: más de diez años de racha
function defaultMeta() {
  return { v: 2, lang: 'es', script: 'simplified', newPerDay: 15, autoAudio: true, simple: false, pieces: true, write: false, day: '', newToday: 0, newUpdated: 0, days: [], favs: {}, pet: { on: 'jiao', since: 0, xp: {}, at: 0 }, resetAt: 0, updated: 0 };
}
function validRec(r) {
  return Array.isArray(r) && r.length >= 6 && r.length <= 7 && r.every(Number.isFinite)
    && r[0] >= 0 && r[1] >= 0 && r[1] <= 10 && r[2] >= 0 && r[3] >= 0
    && Number.isInteger(r[4]) && r[4] >= -1 && Number.isInteger(r[5]) && r[5] >= 0
    && (r[4] <= 0 || (r[0] > 0 && r[1] >= 1)) && (r.length === 6 || r[6] >= 0);
}
const editedAt = r => r[6] ?? r[3];
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const validDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)
  && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
function cleanMeta(input) {
  const out = {};
  if (!isObject(input)) return out;
  if (input.lang === 'es' || input.lang === 'en') out.lang = input.lang;
  if (input.script === 'simplified' || input.script === 'traditional') out.script = input.script;
  if ([5, 10, 15, 20, 30, 50].includes(input.newPerDay)) out.newPerDay = input.newPerDay;
  for (const k of ['autoAudio', 'simple', 'pieces', 'write']) if (typeof input[k] === 'boolean') out[k] = input[k];
  for (const k of ['v', 'newToday', 'newUpdated', 'resetAt', 'updated']) if (Number.isSafeInteger(input[k]) && input[k] >= 0) out[k] = input[k];
  if (validDay(input.day)) out.day = input.day;
  if (Array.isArray(input.days)) out.days = [...new Set(input.days.filter(validDay))].sort().slice(-DAYS_MAX);
  if (isObject(input.favs)) {
    out.favs = {};
    for (const [hz, r] of Object.entries(input.favs)) {
      if (BY_H.has(hz) && Array.isArray(r) && (r[0] === 0 || r[0] === 1) && Number.isSafeInteger(r[1]) && r[1] >= 0) out.favs[hz] = r.slice(0, 2);
    }
  }
  const pet = input.pet;
  if (isObject(pet) && PET_IDS.includes(pet.on) && Number.isSafeInteger(pet.since) && pet.since >= 0 && isObject(pet.xp)) {
    const xp = {};
    for (const id of PET_IDS) if (Number.isSafeInteger(pet.xp[id]) && pet.xp[id] > 0) xp[id] = pet.xp[id];
    out.pet = { on: pet.on, since: pet.since, xp, at: Number.isSafeInteger(pet.at) && pet.at >= 0 ? pet.at : 0 };
  }
  return out;
}
function lsGet(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
function loadLocal() {
  const c = lsGet(LS_CARDS);
  if (isObject(c)) for (const k in c) if (BY_H.has(k) && validRec(c[k])) cards[k] = c[k];
  const m = lsGet(LS_META);
  if (isObject(m)) meta = Object.assign(defaultMeta(), cleanMeta(m));
  // v2: la pronunciación suena sola por defecto
  if (!(meta.v >= 2)) { meta.autoAudio = true; meta.v = 2; }
}
function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  const savedCards = lsSet(LS_CARDS, cards);
  const savedMeta = lsSet(LS_META, meta);
  let warning = $('#storage-warning');
  if (savedCards && savedMeta) { if (warning) warning.remove(); return true; }
  if (!warning) {
    warning = h('div', { id: 'storage-warning', class: 'storage-warning', role: 'alert' },
      'No se pudo guardar en este navegador. Antes de cerrar, ', h('a', { href: '#ajustes', text: 'descargá una copia de tu progreso' }), '.');
    document.body.append(warning);
  }
  return false;
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
// Al salir se escribe solo lo que quedó pendiente: una pestaña vieja que no cambió nada
// no tiene que pisar lo que guardó otra.
function savePending() { if (saveTimer) saveNow(); }
function setCard(hz, rec) {
  // Deshacer cambia la versión de la ficha, pero conserva la fecha que usa FSRS.
  const stamp = Math.max(Date.now(), cards[hz] ? editedAt(cards[hz]) + 1 : 0, editedAt(rec));
  cards[hz] = [...rec.slice(0, 6), stamp]; saveSoon(); markDirty(hz);
}
const SETTINGS = ['lang', 'script', 'newPerDay', 'autoAudio', 'simple', 'pieces', 'write'];

// Dos copias del progreso (la de la cuenta, o la que guardó otra pestaña) se combinan siempre
// igual: gana la ficha editada más tarde y no sobrevive nada anterior al último reinicio.
// Devuelven [cambió algo acá, qué hay acá más nuevo que allá].
function mergeCards(theirs, resetAt) {
  let changed = false;
  const ahead = [];
  for (const k in theirs) {
    const r = theirs[k];
    if (!BY_H.has(k) || !validRec(r) || editedAt(r) < resetAt) continue;
    const l = cards[k];
    if (!l || editedAt(r) > editedAt(l)) { cards[k] = r; changed = true; }
  }
  for (const k in cards) {
    const l = cards[k];
    if (editedAt(l) < resetAt) { delete cards[k]; changed = true; continue; }
    const r = theirs[k];
    if (!validRec(r) || editedAt(l) > editedAt(r)) ahead.push(k);
  }
  return [changed, ahead];
}
function mergeMeta(their) {
  their = cleanMeta(their);
  let changed = false;
  let ahead = false;
  const theirReset = their.resetAt || 0;
  if (theirReset > meta.resetAt) {
    meta.days = []; meta.newToday = 0; meta.newUpdated = 0; meta.day = ''; meta.pet = defaultMeta().pet; meta.resetAt = theirReset; changed = true;
  }
  const sameReset = theirReset === meta.resetAt;
  if ((their.updated || 0) > (meta.updated || 0)) {
    for (const k of SETTINGS) if (k in their) meta[k] = their[k];
    meta.updated = their.updated;
    changed = true;
  } else if ((meta.updated || 0) > (their.updated || 0)) {
    ahead = true;
  }
  const theirs = sameReset && Array.isArray(their.days) ? their.days : [];
  const union = [...new Set([...meta.days, ...theirs])].sort().slice(-DAYS_MAX);
  if (union.length !== theirs.length) ahead = true;
  if (union.join() !== meta.days.join()) { meta.days = union; changed = true; }
  if (!meta.favs || typeof meta.favs !== 'object') meta.favs = {};
  const theirFavs = their.favs && typeof their.favs === 'object' ? their.favs : {};
  for (const k in theirFavs) {
    const r = theirFavs[k];
    if (!Array.isArray(r) || r.length < 2 || !isFinite(r[1])) continue;
    const l = meta.favs[k];
    if (!l || r[1] > l[1]) { meta.favs[k] = [r[0] ? 1 : 0, +r[1]]; changed = true; }
  }
  for (const k in meta.favs) { const r = theirFavs[k]; if (!Array.isArray(r) || meta.favs[k][1] > r[1]) ahead = true; }
  const theirNew = their.newToday || 0;
  if (!sameReset) return [changed, true];
  // Compañeros: de lo que juntó cada uno queda lo más alto, y con quién se estudia lo decide el último cambio.
  if (their.pet) {
    const mine = meta.pet;
    for (const id of PET_IDS) {
      const a = mine.xp[id] || 0;
      const b = their.pet.xp[id] || 0;
      if (b > a) { mine.xp[id] = b; changed = true; } else if (a > b) ahead = true;
    }
    if (their.pet.at > mine.at) { mine.on = their.pet.on; mine.since = their.pet.since; mine.at = their.pet.at; changed = true; }
    else if (mine.at > their.pet.at) ahead = true;
  } else if (meta.pet.at) ahead = true;
  if (their.day === meta.day) {
    const revision = their.newUpdated || 0;
    if (revision > meta.newUpdated || (revision === meta.newUpdated && theirNew > meta.newToday)) {
      meta.newToday = theirNew; meta.newUpdated = revision; changed = true;
    } else if (revision < meta.newUpdated || theirNew < meta.newToday) ahead = true;
  } else if (typeof their.day === 'string' && their.day > meta.day) {
    meta.day = their.day;
    meta.newToday = theirNew;
    meta.newUpdated = their.newUpdated || 0;
    changed = true;
  } else {
    ahead = true;
  }
  return [changed, ahead];
}
// Otra pestaña con la página abierta guarda en el mismo lugar. Cuando lo hace, o al volver
// a esta, se toma de lo guardado lo que sea más nuevo en vez de pisarlo en el próximo guardado.
function adoptStored() {
  if (!D) return;                                  // todavía cargando: loadLocal() va a leer lo guardado
  const m = lsGet(LS_META);
  const c = lsGet(LS_CARDS);
  let changed = false;
  let ahead = false;
  if (m && typeof m === 'object') {
    [changed, ahead] = mergeMeta(m);
    const theirReset = cleanMeta(m).resetAt || 0;
    if (theirReset > (meta.resetAt || 0)) { meta.resetAt = theirReset; changed = true; }
    else if (theirReset < (meta.resetAt || 0)) ahead = true;
  }
  const [cardsChanged, cardsAhead] = mergeCards(c && typeof c === 'object' ? c : {}, meta.resetAt || 0);
  if (ahead || cardsAhead.length) saveSoon();
  if ((changed || cardsChanged) && !session && !dlg.open) render(true);
}
// Los ajustes llevan fecha (gana el más nuevo); los contadores del día se combinan aparte.
function touchMeta() { meta.updated = Date.now(); saveSoon(); sync.metaDirty = true; flushSoon(); }
// Días, favoritos y compañeros se combinan solos: alcanza con guardar y avisar, sin fecha.
function touchShared() { saveSoon(); sync.metaDirty = true; flushSoon(); }
function touchCounters() { meta.newUpdated = Math.max(Date.now(), meta.newUpdated + 1); saveSoon(); sync.metaDirty = true; flushSoon(); }
const unseen = it => { const c = cards[it.h]; return !c || c[4] < 0; };

// El «día de estudio» cambia a las 4 de la mañana.
function dayKey(ts = Date.now()) {
  const d = new Date(ts - 4 * 3600000);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function dayStart(ts) {
  const d = new Date(ts - 4 * 3600000);
  d.setHours(0, 0, 0, 0);
  return d.getTime() + 4 * 3600000;
}
function rollDay() {
  const k = dayKey();
  // Un día nuevo arranca en cero y sin fecha: si otro dispositivo ya aprendió hoy, vale su cuenta.
  if (meta.day !== k) { meta.day = k; meta.newToday = 0; meta.newUpdated = 0; touchShared(); }
}
function markStudied() {
  const k = dayKey();
  if (!meta.days.includes(k)) {
    meta.days.push(k);
    if (meta.days.length > DAYS_MAX) meta.days.shift();
    touchShared();
  }
}
// Racha con días de descanso: cada 3 días estudiados se gana 1 (se juntan hasta 3).
// Un día sin estudiar gasta uno y la racha sigue (ese día no suma); sin descansos, se
// corta. Sábados y domingos son libres: sin estudiar no cortan ni gastan descanso (tampoco
// suman); si estudiás, cuentan como cualquier día. Se recalcula siempre desde los días
// estudiados: no hay nada más que guardar.
const FREEZE_EVERY = 3;
const isWeekend = k => { const [y, m, d] = k.split('-').map(Number); const w = new Date(y, m - 1, d, 12).getDay(); return w === 0 || w === 6; };
const FREEZE_MAX = 3;
function nextDayKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  const t = new Date(y, m - 1, d + 1, 12);
  return t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());
}
function streakInfo() {
  const days = [...new Set(meta.days.filter(k => /^\d{4}-\d\d-\d\d$/.test(k)))].sort();
  const out = { run: 0, freezes: 0, used: [], iced: [], rest: [] };
  if (!days.length) return out;
  const studied = new Set(days);
  const today = dayKey();
  let earned = 0;                                 // días estudiados desde el último descanso ganado
  for (let k = days[0], guard = 0; k <= today && guard < 3000; k = nextDayKey(k), guard++) {
    if (studied.has(k)) {
      out.run++;
      if (++earned === FREEZE_EVERY) { earned = 0; out.freezes = Math.min(FREEZE_MAX, out.freezes + 1); }
    } else if (k === today) {
      break;                                      // hoy todavía hay tiempo
    } else if (isWeekend(k)) {
      out.rest.push(k);                           // fin de semana libre: no suma ni corta
    } else if (out.freezes > 0) {
      out.freezes--;
      out.used.push(k);
      out.iced.push(k);
    } else {
      out.run = 0;
      earned = 0;
      out.used = [];
    }
  }
  return out;
}
function streak() { return streakInfo().run; }

// ============ repaso espaciado: FSRS-4.5 ============
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
const RETENTION = 0.9;
const retr = (t, S) => Math.pow(1 + FACTOR * t / S, DECAY);
const intervalDays = S => S / FACTOR * (Math.pow(RETENTION, 1 / DECAY) - 1);
const d0 = G => clamp(W[4] - (G - 3) * W[5], 1, 10);
const dueAfter = (S, now) => dayStart(now) + Math.max(1, Math.round(intervalDays(S))) * DAY;

// Nota G: 1 otra vez, 2 difícil, 3 bien, 4 fácil. Devuelve la ficha nueva.
function schedule(rec, G, now) {
  const [S, Dif, , last, reps, lapses] = rec;
  if (reps <= 0) {                                  // todavía aprendiendo
    if (G === 1) return [0, 0, now + 60000, now, 0, lapses + 1];
    const g = lapses > 0 && G > 2 ? 2 : G;
    return [round2(W[g - 1]), round2(d0(g)), dueAfter(W[g - 1], now), now, 1, 0];
  }
  const t = Math.max(0, (now - last) / DAY);
  const R = retr(t, S);
  const D2 = clamp(W[7] * d0(3) + (1 - W[7]) * (Dif - W[6] * (G - 3)), 1, 10);
  if (G === 1) {
    const Sf = Math.min(S, W[11] * Math.pow(Dif, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
    return [round2(Math.max(0.1, Sf)), round2(D2), now + 600000, now, reps + 1, lapses + 1];
  }
  const inc = Math.exp(W[8]) * (11 - Dif) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1)
    * (G === 2 ? W[15] : 1) * (G === 4 ? W[16] : 1);
  const S2 = S * (1 + inc);
  return [round2(S2), round2(D2), dueAfter(S2, now), now, reps + 1, lapses];
}
const knownRec = now => [round2(W[3]), round2(d0(4)), dueAfter(W[3], now), now, 1, 0];

function relDue(ts, now = Date.now()) {
  const d = ts - now;
  if (d <= 0) return 'ahora';
  if (d < 3600000) return 'en ' + Math.max(1, Math.round(d / 60000)) + ' min';
  const days = Math.round((dayStart(ts) - dayStart(now)) / DAY);
  if (days <= 0) return 'en ' + Math.max(1, Math.round(d / 3600000)) + ' h';
  if (days === 1) return 'mañana';
  if (days < 30) return 'en ' + days + ' días';
  if (days < 365) { const m = Math.round(days / 30); return 'en ' + m + plural(m, ' mes', ' meses'); }
  return 'en ' + (days / 365).toFixed(1).replace('.', ',') + ' años';
}
function shortInterval(ts, now) {
  const d = ts - now;
  if (d < 3600000) return Math.max(1, Math.round(d / 60000)) + ' min';
  const days = Math.max(1, Math.round((dayStart(ts) - dayStart(now)) / DAY));
  if (days < 30) return days + plural(days, ' día', ' días');
  if (days < 365) { const m = Math.round(days / 30); return m + plural(m, ' mes', ' meses'); }
  return (days / 365).toFixed(1).replace('.', ',') + ' años';
}

// ============ sincronización con la cuenta (solo en la página publicada) ============
// Cada persona guarda su progreso en data/users/<id>/: 64 documentos «cXX» con las
// fichas y uno «meta» con los ajustes. Gana siempre la ficha editada más tarde.
const sync = { col: null, uid: '', ready: false, known: new Set(), dirty: new Map(), metaDirty: false, state: 'local', busy: false, timer: 0, hiddenAt: 0, retries: 0 };
const SYNC_TEXT = {
  local: 'El progreso se guarda en este navegador.',
  syncing: 'Sincronizando con tu cuenta…',
  ok: 'Progreso sincronizado con tu cuenta.',
  error: 'Sin conexión con tu cuenta: por ahora se guarda en este navegador.',
  off: 'No se pudo usar el guardado en tu cuenta: el progreso queda en este navegador.',
};
const SYNC_FATAL = ['revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'quota_exceeded'];
// Un fallo pasajero se reintenta pocas veces y con espera; uno definitivo apaga la sincronización.
function syncFailed(e, again) {
  const code = e && e.code;
  if (SYNC_FATAL.includes(code)) { sync.col = null; setSyncState('off'); return; }
  setSyncState('error');
  if (sync.retries < 3 && code !== 'resource_exhausted' && code !== 'invalid_argument') {
    sync.retries++;
    setTimeout(again, 15000 + Math.random() * 15000);
  }
}
function setSyncState(state) {
  sync.state = state;
  document.querySelectorAll('[data-sync]').forEach(el => { el.textContent = SYNC_TEXT[state]; });
}
function chunkOf(hz) {
  let x = 2166136261;
  for (let i = 0; i < hz.length; i++) { x ^= hz.charCodeAt(i); x = Math.imul(x, 16777619); }
  return 'c' + ((x >>> 0) % 64).toString(16).padStart(2, '0');
}
function markDirty(hz) {
  if (!sync.col) return;
  const c = chunkOf(hz);
  if (!sync.dirty.has(c)) sync.dirty.set(c, new Set());
  sync.dirty.get(c).add(hz);
  flushSoon();
}
function flushSoon() {
  if (!sync.col) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(flush, 1500);
}
async function flush() {
  // Sin una lectura completa no se sabe qué hay en la cuenta: subir ahora podría pisarlo.
  if (!sync.col || sync.busy || !sync.ready) return;
  sync.busy = true;
  try {
    while (sync.metaDirty || sync.dirty.size) {
      if (sync.metaDirty) {
        sync.metaDirty = false;
        try { await sync.col.doc('meta').set(JSON.parse(JSON.stringify(meta))); }
        catch (e) { sync.metaDirty = true; throw e; }
      }
      const next = sync.dirty.entries().next();
      if (next.done) continue;
      const [c, keys] = next.value;
      sync.dirty.delete(c);
      try {
        if (sync.known.has(c)) {
          const part = {};
          for (const k of keys) if (cards[k]) part[k] = cards[k];
          await sync.col.doc(c).update({ i: part });
        } else {
          const all = {};
          for (const k in cards) if (chunkOf(k) === c) all[k] = cards[k];
          await sync.col.doc(c).set({ v: 1, i: all });
          sync.known.add(c);
        }
      } catch (e) {
        const again = sync.dirty.get(c) || new Set();
        keys.forEach(k => again.add(k));
        sync.dirty.set(c, again);
        if (e && e.code === 'invalid_argument' && sync.known.has(c)) { sync.known.delete(c); continue; }
        throw e;
      }
    }
    sync.retries = 0;
    setSyncState('ok');
  } catch (e) {
    syncFailed(e, flush);
  } finally {
    sync.busy = false;
  }
}
async function pull() {
  if (!sync.col) return;
  setSyncState('syncing');
  try {
    const snap = await withTimeout(sync.col.get(), 10000);
    let remoteMeta = null;
    const remote = {};
    for (const doc of snap.docs) {
      const body = doc.data() || {};
      if (doc.id === 'meta') remoteMeta = body;
      else if (/^c[0-9a-f]{2}$/.test(doc.id)) { sync.known.add(doc.id); Object.assign(remote, body.i || {}); }
    }
    const resetAt = Math.max(meta.resetAt || 0, cleanMeta(remoteMeta).resetAt || 0);
    let [changed, ahead] = mergeCards(remote, resetAt);
    for (const k of ahead) {
      const c = chunkOf(k);
      if (!sync.dirty.has(c)) sync.dirty.set(c, new Set());
      sync.dirty.get(c).add(k);
    }
    if (remoteMeta) {
      const [metaChanged, metaAhead] = mergeMeta(remoteMeta);
      if (metaChanged) changed = true;
      if (metaAhead) sync.metaDirty = true;
    } else {
      sync.metaDirty = true;
    }
    if (meta.resetAt !== resetAt) { meta.resetAt = resetAt; sync.metaDirty = true; }
    if (changed) { saveNow(); if (!session) render(true); }
    sync.ready = true;
    await flush();
    if (sync.state === 'syncing') setSyncState('ok');
  } catch (e) {
    syncFailed(e, pull);
  }
}
async function attachSync(db, uid) {
  sync.col = db.collection('data/users/' + uid);
  await pull();
}
async function initRemote() {
  const claude = window.claude;
  if (!claude || typeof claude.use !== 'function') return;
  initTts(claude);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const uid = await user.id();
    if (uid) await attachSync(db, uid);
  } catch (e) { /* sin cuenta: queda el guardado local */ }
}
async function resetRemote() {
  if (!sync.col) return;
  sync.dirty.clear();
  for (const c of [...sync.known]) {
    try { await sync.col.doc(c).delete(); sync.known.delete(c); } catch (e) { /* se reintenta en la próxima sincronización */ }
  }
}

// ============ cuenta propia (Supabase, en la página publicada) ============
// Al entrar con Google o con un código por mail, el progreso usa la misma sincronización de
// arriba: los documentos van a la tabla «progress» y se combinan igual (gana la ficha más nueva).
// Lo que ya había en este navegador se suma a la cuenta; al salir, queda acá.
function supabaseCol(api) {
  return {
    async get() {
      const rows = await api.load();
      return { docs: (Array.isArray(rows) ? rows : []).map(r => ({ id: r.doc, data: () => r.body })) };
    },
    doc: id => ({ set: body => api.save(id, body), update: body => api.save(id, body), delete: () => api.remove(id) }),
  };
}
function detachSync() {
  clearTimeout(sync.timer);
  Object.assign(sync, { col: null, uid: '', ready: false, metaDirty: false, retries: 0 });
  sync.known.clear(); sync.dirty.clear();
  setSyncState('local');
}
function accountChanged() {
  const auth = window.HP_AUTH;
  const user = auth && auth.user();
  if (sync.uid && (!user || user.id !== sync.uid)) detachSync();
  if (user && !sync.col) {
    sync.col = supabaseCol(auth.progress);
    sync.uid = user.id;
    const hadLocal = Object.keys(cards).length > 0;
    pull().then(() => {
      // La primera vez que esta cuenta entra en este navegador, se cuenta qué pasó con lo de acá.
      if (sync.state !== 'ok' || lsGet(LS_SEEN) === user.id) return;
      lsSet(LS_SEEN, user.id);
      auth.welcome();
      const n = stats().learned;
      notice(hadLocal ? 'Listo: lo de este navegador ya está en tu cuenta (' + fmt(n) + plural(n, ' ficha aprendida', ' fichas aprendidas') + ').'
        : 'Listo: tu cuenta está creada. Lo que estudies se guarda solo.');
    });
  }
  document.querySelectorAll('[data-account]').forEach(el => el.replaceWith(accountBox()));
  document.querySelectorAll('[data-invite]').forEach(el => el.replaceWith(accountInvite()));
  if (!session && !dlg.open && location.hash === '#perfil') render(true);
}
const LS_SEEN = 'hp1.accountSeen';
const LS_INVITE = 'hp1.invite';
const INVITE_PAUSE = 14 * 86400000;   // «Ahora no» la esconde dos semanas
function notice(text) {
  const el = h('div', { class: 'notice', role: 'status', text });
  document.body.append(el);
  setTimeout(() => el.remove(), 7000);
}
async function initAccount() {
  const auth = window.HP_AUTH;
  if (!auth || sync.col) return;
  auth.onChange(accountChanged);
  await auth.ready;
  accountChanged();
  if (auth.user() && location.hash === '#ajustes' && !session) render(true);
}
// Lo que no se puede deshacer pregunta antes: el botón abre un recuadro rojo que dice qué se
// pierde, con «Cancelar» enfocado. Recién «Sí» lo hace.
let dangerSeq = 0;
function dangerButton(label, ask) {
  const box = h('div', { class: 'danger-wrap' });
  const draw = refocus => {
    const b = h('button', { class: 'btn btn-chip btn-danger', type: 'button', text: label, onclick: open });
    box.replaceChildren(b);
    if (refocus) b.focus();                         // al cancelar, el foco vuelve al botón
  };
  function open() {
    const id = 'danger-' + ++dangerSeq;
    const msg = h('p', { class: 'small', role: 'status' });
    const no = h('button', { class: 'btn btn-chip', type: 'button', text: 'Cancelar', onclick: () => draw(true) });
    const yes = h('button', { class: 'btn btn-chip btn-danger-solid', type: 'button', text: ask.yes, onclick: async () => {
      yes.disabled = no.disabled = true;
      msg.textContent = ask.busy || 'Un momento…';
      try { await ask.run(); }
      catch (e) { yes.disabled = no.disabled = false; msg.textContent = ask.fail || 'No se pudo. Probá de nuevo.'; }
    } });
    box.replaceChildren(h('div', { class: 'danger-ask', role: 'alertdialog', 'aria-labelledby': id, 'aria-describedby': id + '-t',
      onkeydown: e => { if (e.key === 'Escape' && !no.disabled) { e.preventDefault(); draw(true); } } },
      h('p', { class: 'danger-title', id }, h('span', { 'aria-hidden': 'true', text: '⚠ ' }), ask.title),
      h('p', { id: id + '-t', text: ask.text }), ask.extra ? ask.extra() : null,
      h('div', { class: 'inline' }, yes, no), msg));
    requestAnimationFrame(() => no.focus());
  }
  draw(false);
  return box;
}
function accountBox() {
  const auth = window.HP_AUTH;
  const box = h('div', { class: 'account', 'data-account': '1' });
  if (!auth) return box;
  const msg = h('p', { class: 'small', role: 'status', text: auth.error() });
  const busy = (b, on) => { b.disabled = on; };
  const user = auth.user();
  if (user) {
    const out = h('button', { type: 'button', class: 'btn btn-chip', text: 'Cerrar sesión', onclick: async () => {
      busy(out, true); await flush(); await auth.signOut();
    } });
    const wipe = dangerButton('Borrar mis datos de la nube', {
      title: '¿Borrar tus datos de la nube?',
      text: 'Se borran el progreso guardado en tu cuenta y tu puntaje del ranking, y se cierra la sesión. Lo que hay en este navegador queda. No se puede deshacer.',
      yes: 'Sí, borrar de la nube', busy: 'Borrando…', fail: 'No se pudo borrar. Probá de nuevo.',
      run: async () => { await auth.deleteMyData(); detachSync(); await auth.signOut(); },
    });
    box.append(h('h3', { text: 'Tu cuenta' }),
      h('p', {}, 'Entraste como ', h('b', { text: user.email || 'tu cuenta' }), '. El progreso se guarda en la nube y se combina en cada dispositivo donde entres.'),
      h('div', { class: 'inline' }, out, wipe), msg,
      h('p', { class: 'small muted', text: 'Al cerrar sesión, lo estudiado sigue en este navegador. Borrar tus datos de la nube no toca lo de este navegador.' }));
    return box;
  }
  box.append(h('h3', { text: 'Guardar en la nube' }),
    h('p', { text: 'Entrá con tu cuenta para seguir en cualquier dispositivo. Lo que ya estudiaste en este navegador se suma a tu cuenta.' }),
    ...loginControls(auth, msg), msg);
  return box;
}
// Invitación en Hoy para quien todavía no entró: a quien empieza, crear la cuenta; a quien ya
// estudió, subir lo de este navegador.
// Desde el navegador del celular, Hoy sugiere instalarla como app. En Android el botón abre
// el diálogo del sistema; en iPhone se explica cómo. «Ahora no» la esconde un mes.
const LS_INSTALL = 'hp1.installTip';
const INSTALL_GUIDE = 'https://github.com/mauroemartinez/hanzi-por-piezas/blob/main/docs/instalar.md';
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvt = e;
  document.querySelectorAll('[data-install]').forEach(el => el.replaceWith(installTip()));
});
window.addEventListener('appinstalled', () => { installEvt = null; document.querySelectorAll('[data-install]').forEach(el => el.replaceWith(installTip())); });
const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installTip() {
  const box = h('div', { 'data-install': '1', hidden: true });
  if (!isPhone() || isInstalled() || Date.now() - (lsGet(LS_INSTALL) || 0) < 30 * DAY) return box;
  const ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
  const later = h('button', { type: 'button', class: 'btn btn-quiet', text: 'Ahora no',
    onclick: () => { lsSet(LS_INSTALL, Date.now()); box.replaceWith(installTip()); } });
  const install = installEvt ? h('button', { type: 'button', class: 'btn btn-primary', text: 'Instalar', onclick: async () => {
    const e = installEvt;
    installEvt = null;
    try { await e.prompt(); await e.userChoice; } catch (err) { /* el navegador no lo permitió */ }
    box.replaceWith(installTip());
  } }) : null;
  box.hidden = false;
  box.className = 'card invite';
  box.append(...[h('h2', { text: 'Instalala como app' }),
    h('p', { text: 'Abre en su propia ventana, con su ícono, y funciona sin conexión. Sin tiendas ni descargas pesadas.' }),
    ios && !install ? h('p', { class: 'small', text: 'En Safari: tocá Compartir (el cuadrado con la flecha) y después «Agregar a inicio».' })
      : !install ? h('p', { class: 'small', text: 'En el menú del navegador (⋮), elegí «Instalar app» o «Agregar a la pantalla principal».' }) : null,
    h('div', { class: 'inline' }, install, h('a', { class: 'btn btn-chip', href: INSTALL_GUIDE, target: '_blank', rel: 'noopener', text: 'Cómo instalarla' }), later)].filter(Boolean));
  return box;
}
function accountInvite() {
  const auth = window.HP_AUTH;
  const box = h('div', { 'data-invite': '1', hidden: true });
  if (!auth || auth.user() || sync.col || Date.now() - (lsGet(LS_INVITE) || 0) < INVITE_PAUSE) return box;
  const learned = stats().learned;
  const msg = h('p', { class: 'small', role: 'status', text: auth.error() });
  const skip = h('button', { type: 'button', class: 'btn btn-quiet', text: learned ? 'Ahora no' : 'Seguir sin cuenta',
    onclick: () => { lsSet(LS_INVITE, Date.now()); box.replaceWith(accountInvite()); } });
  box.hidden = false;
  box.className = 'card invite';
  box.append(h('h2', { text: learned ? 'Guardá tu progreso' : 'Creá tu cuenta' }),
    h('p', { text: learned
      ? 'Tenés ' + fmt(learned) + plural(learned, ' ficha aprendida', ' fichas aprendidas') + ' solo en este navegador. Entrá y se suben solas a tu cuenta: después seguís en cualquier dispositivo.'
      : 'Con una cuenta, lo que estudies se guarda solo y lo seguís en el celu o en la compu. Es gratis y lleva un toque.' }),
    ...loginControls(auth, msg, skip), msg);
  return box;
}
function loginControls(auth, msg, extra) {
  const field = (label, control) => h('label', { class: 'field' }, label, control);
  const busy = (b, on) => { b.disabled = on; };
  const out = [];
  if (auth.google) {
    const g = h('button', { type: 'button', class: 'btn btn-primary', text: 'Entrar con Google', onclick: async () => {
      busy(g, true); msg.textContent = 'Abriendo Google…';
      try { await savePending(); await auth.google(); } catch (e) { busy(g, false); msg.textContent = 'No se pudo abrir Google. Probá de nuevo.'; }
    } });
    if (auth.googleButton) {
      // El botón oficial de Google; si no carga (bloqueado o sin red), vuelve el de siempre.
      const slot = h('div', { class: 'gsi-slot' });
      g.hidden = true;
      auth.googleButton(slot, () => { msg.textContent = 'No se pudo entrar con Google. Probá de nuevo.'; })
        .catch(() => { slot.remove(); g.hidden = false; });
      out.push(h('div', { class: 'inline' }, slot, g, extra));
    } else out.push(h('div', { class: 'inline' }, g, extra));
  } else if (extra) out.push(h('div', { class: 'inline' }, extra));
  if (auth.email) {
    const mail = h('input', { type: 'email', required: true, autocomplete: 'email', placeholder: 'tu@mail.com' });
    const code = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 10, pattern: '[0-9]{6,10}' });
    const codeField = field('Código que te llegó', code); codeField.hidden = true;
    const send = h('button', { type: 'submit', class: 'btn btn-chip', text: 'Mandarme un código' });
    const form = h('form', { class: 'account-mail', onsubmit: async e => {
      e.preventDefault();
      send.disabled = true;
      try {
        if (codeField.hidden) {
          msg.textContent = 'Mandando…';
          await auth.sendCode(mail.value.trim());
          codeField.hidden = false; code.required = true; mail.readOnly = true;
          send.textContent = 'Entrar';
          msg.textContent = 'Te mandamos un código a ' + mail.value.trim() + '. Puede tardar un minuto; mirá también en spam.';
          code.focus();
        } else {
          msg.textContent = 'Entrando…';
          await auth.verifyCode(mail.value.trim(), code.value.trim());
        }
      } catch (err) {
        msg.textContent = codeField.hidden ? 'No se pudo mandar el código. Revisá el mail o probá en un rato.' : 'El código no es válido o venció. Revisalo o pedí otro.';
      } finally { send.disabled = false; }
    } }, field(auth.google ? 'O con tu mail' : 'Con tu mail', mail), codeField, h('div', { class: 'inline' }, send));
    out.push(form);
  }
  out.push(h('p', { class: 'small muted' }, 'Al entrar aceptás la ', h('a', { href: 'privacidad.html', text: 'política de privacidad y las condiciones' }), '.'));
  return out;
}

// ============ estado de la sesión ============
const APP = $('#app');
const HERO = $('#hero');
const dlg = $('#detail');
let current = 'hoy';
let session = null;
let listCtl = null;
const listState = { band: 0, kind: 'all', st: 'all', q: '' };

function stats() {
  const now = Date.now();
  const today = dayStart(now);
  // week[n]: fichas que vencen dentro de n+1 días de estudio (mañana, pasado…)
  const st = { due: 0, nextDue: Infinity, learned: 0, byBand: new Array(D.bands.length + 1).fill(0), words: 0, chars: 0, pieces: 0, week: new Array(7).fill(0), xp: 0, today: 0 };
  for (const it of ITEMS) {
    const c = cards[it.h];
    if (!c || c[4] < 0) continue;
    st.learned++;
    st.byBand[it.band]++;
    if (it.kind === 0) st.pieces++;
    if (it.kind === 1 || it.kind === 3) st.chars++;
    if (it.kind === 2 || it.kind === 3) st.words++;
    st.xp += 10 + 5 * Math.min(c[4], 12);          // aprenderlo vale 10; cada repaso, 5 más
    if (c[3] >= today) st.today++;
    if (it.kind === 0 && !meta.pieces) continue;
    if (c[2] <= now) { st.due++; continue; }
    if (c[2] < st.nextDue) st.nextDue = c[2];
    const ahead = Math.round((dayStart(c[2]) - today) / DAY);
    if (ahead >= 1 && ahead <= 7) st.week[ahead - 1]++;
  }
  return st;
}
function nextNew(n, after = -1) {
  const out = [];
  for (let i = after + 1; i < ITEMS.length && out.length < n; i++) if (unseen(ITEMS[i])) out.push(ITEMS[i]);
  return out;
}
// Orden de repaso: primero lo más atrasado y, dentro de un mismo día, al azar. Un ítem
// no queda pegado a las piezas con las que se arma: uno le soplaría la respuesta al otro.
function dueItems() {
  const now = Date.now();
  const byDay = new Map();
  for (const it of ITEMS) {
    const c = cards[it.h];
    if (!c || c[4] < 0 || c[2] > now) continue;
    if (it.kind === 0 && !meta.pieces) continue;
    const day = dayStart(c[2]);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(it);
  }
  const out = [];
  for (const day of [...byDay.keys()].sort((a, b) => a - b)) for (const it of shuffle(byDay.get(day))) out.push(it);
  const related = (a, b) => a.deps.includes(b.i) || b.deps.includes(a.i);
  for (let i = 1; i < out.length; i++) {
    if (!related(out[i - 1], out[i])) continue;
    for (let j = i + 1; j < out.length; j++) {
      if (related(out[i - 1], out[j])) continue;
      [out[i], out[j]] = [out[j], out[i]];
      break;
    }
  }
  return out;
}

// ============ piezas de interfaz ============
function pieceChip(ch, colorIdx, display = ch, lang = 'zh-Hans') {
  const t = BY_H.get(ch);
  const hz = h('span', { class: 'chip-h c' + (colorIdx % 6), lang, text: display });
  if (!t) return h('span', { class: 'chip static', title: 'Pieza menor, sin ficha propia' }, hz);
  return h('button', { class: 'chip', type: 'button', onclick: () => openDetail(t) }, hz,
    h('span', { class: 'chip-t' },
      h('span', { class: 'chip-py', text: t.py }),
      h('span', { class: 'chip-g', text: shortGloss(t, 1) })));
}
function miniButton(it) {
  return h('button', { class: 'mini', type: 'button', lang: scriptLang(), title: it.py + ' · ' + shortGloss(it, 1), text: selectedHanzi(it), onclick: () => openDetail(it) });
}
function readingLine(it) {
  const p = h('p', { class: 'reading', text: it.py || '—' });
  if (it.x.r) p.append(h('span', { class: 'alt', text: 'también ' + it.x.r.join(', ') }));
  return p;
}
function sensesList(it, max) {
  const s = senses(it);
  const list = h('ol', { class: 'senses' }, s.list.slice(0, max).map(t => h('li', { text: t })));
  if (meta.lang === 'es' && s.lang === 'en' && list.firstChild) {
    list.firstChild.append(h('span', { class: 'lang-tag', title: 'Todavía sin traducción al español', text: 'EN' }));
  }
  return list;
}
// compact: la ficha de una sesión, que entra en una sola pantalla; lo demás queda a un toque.
function infoBlock(it, opts) {
  const full = !!opts.full;
  const compact = !!opts.compact;
  const single = [...it.h].length === 1;
  const changedForm = selectedHanzi(it) !== it.h;
  const info = h('div', { class: 'info' });
  const strokeBadge = h('span', { class: 'badge', hidden: true });
  info.append(h('div', { class: 'tags' },
    h('span', { class: 'badge', text: KIND[it.kind] }),
    it.kind === 0 ? null : h('span', { class: 'badge lv', text: levelLabel(it) }),
    h('span', { class: 'badge', text: 'n.º ' + fmt(it.i + 1) }),
    strokeBadge,
    starButton(it)));
  const reading = readingLine(it);
  const alternate = alternateHanzi(it);
  if (alternate) reading.append(alternate);
  info.append(reading, sensesList(it, full ? 12 : compact ? 3 : 5));
  const ahead = it.kind !== 0 && (it.level ? it.level > it.band : it.band < D.bands.length);
  if (ahead && USED[it.i].length && !compact) {
    info.append(h('p', { class: 'origin' }, 'Aparece en la etapa ' + D.bands[it.band - 1] + ' porque hace falta para escribir ',
      h('span', { class: 'zh', lang: 'zh-Hans', text: ITEMS[USED[it.i][0]].h }), '.'));
  }
  if (full && senses(it).lang === 'es') {
    info.append(h('p', { class: 'forms' }, h('span', {}, h('b', { text: 'En inglés: ' }), it.en.join('; '))));
  }
  if (compact) {
    // sin otras lecturas: están en «Ver todo»
  } else if (it.x.f && !full && senses(it).lang === 'es') {
    // Las otras lecturas solo tienen glosa en inglés: en la ficha en español se nombran y
    // el detalle completo las explica. Un nombre propio que suena igual no es otra lectura.
    const others = [...new Set(it.x.f.map(f => f[0]))].filter(py => py.toLowerCase() !== it.py.toLowerCase());
    if (others.length) info.append(h('p', { class: 'forms' }, h('span', {}, h('b', { text: 'Otras lecturas: ' }), others.join(', '))));
  } else if (it.x.f) {
    info.append(h('div', { class: 'forms' }, it.x.f.slice(0, full ? 6 : 2).map(f =>
      h('p', {}, h('b', { text: f[0] + '  ' }), f[1].slice(0, full ? 8 : 3).join('; ')))));
  }
  // La composición y la etimología de la ficha describen su forma simplificada.
  const original = [...it.h];
  const form = [...selectedHanzi(it)];
  const parts = single ? (changedForm ? [] : leafList(it)) : [...new Set(form)];
  if (parts.length) {
    info.append(h('div', { class: 'sub' },
      h('h3', { text: single ? 'Piezas' : 'Caracteres' }),
      h('div', { class: 'chips' }, parts.map((ch, i) => single ? pieceChip(ch, i)
        : pieceChip(original[form.indexOf(ch)] || ch, i, ch, scriptLang())))));
  }
  if (compact) return { info, strokeBadge };
  if (single && !changedForm && it.x.e) {
    const [type, , sem, pho] = it.x.e;
    const hint = hintOf(it);
    const label = { i: 'Ideograma', p: 'Pictograma', f: 'Pictofonético' }[type] || 'Origen';
    const p = h('p', { class: 'origin' }, h('b', { text: label + '. ' }));
    if (type === 'f') {
      const bits = [];
      if (sem) bits.push('Significado: ' + sem + (hint ? ' (' + hint + ')' : ''));
      if (pho) bits.push('sonido: ' + pho);
      p.append(bits.join(' · '));
    } else if (hint) {
      p.append(hint);
    }
    if (p.childNodes.length > 1) info.append(p);
  } else if (single && !changedForm && !parts.length && it.kind !== 0) {
    info.append(h('p', { class: 'origin', text: 'Se aprende entero: no se divide en piezas.' }));
  }
  const users = USED[it.i];
  if (users.length) {
    const show = users.slice(0, full ? 24 : 8).map(i => ITEMS[i]);
    info.append(h('div', { class: 'sub' },
      h('h3', { text: opts.learn ? 'Con esto vas a armar' : 'Se usa en' }),
      h('div', { class: 'uses' }, show.map(miniButton),
        users.length > show.length ? h('span', { class: 'more', text: 'y ' + fmt(users.length - show.length) + ' más' }) : null)));
  }
  const facts = [];
  if (it.x.c) facts.push(['Clasificador', it.x.c.join(' ')]);
  if (it.x.p) {
    const ps = [...new Set(it.x.p.map(p => POS[p]).filter(Boolean))].slice(0, 3);
    if (ps.length) facts.push(['Tipo', ps.join(', ')]);
  }
  if (full && it.x.q) facts.push(['Frecuencia', 'n.º ' + fmt(it.x.q)]);
  if (it.x.o && !it.level) {
    const [n, o] = it.x.o;
    if (n || o) facts.push(['Lista', n ? 'HSK 3.0 de 2021, nivel ' + (n === 7 ? '7-9' : n) : 'HSK 2.0, nivel ' + o]);
  }
  if (facts.length) info.append(h('p', { class: 'facts' }, facts.map(([k, v]) => h('span', {}, k + ': ', h('b', { text: v })))));
  return { info, strokeBadge };
}
// Animar y practicar necesitan Hanzi Writer y los trazos del carácter: si todavía
// están llegando, la acción espera en vez de no hacer nada.
function whenReady(stage, run) {
  if (stage.ready()) { run(); return; }
  stage.note.textContent = 'Cargando los trazos…';
  Promise.all([hw.wait, stage.loaded]).then(([ok]) => {
    if (!stage.el.isConnected) return;
    if (stage.ready()) { stage.note.textContent = ''; run(); }
    else stage.note.textContent = ok ? 'No hay trazos para este carácter.' : 'Sin conexión no se pueden animar los trazos.';
  });
}
function stageBar(stage, it) {
  const bar = h('div', { class: 'stage-bar' });
  const form = selectedHanzi(it);
  const missing = strokeShard(form) == null;
  if ([...form].length === 1 && (hw.state !== 'failed' || missing)) {
    bar.append(
      h('button', { class: 'btn btn-chip', type: 'button', title: 'Ver trazos', disabled: missing, onclick: () => whenReady(stage, () => stage.animate()) }, icon('play'), h('span', { class: 'lbl', text: 'Ver trazos' })),
      h('button', { class: 'btn btn-chip', type: 'button', title: 'Practicar', disabled: missing, onclick: () => whenReady(stage, () => stage.practice(true)) }, icon('pencil'), h('span', { class: 'lbl', text: 'Practicar' })));
    if (missing) stage.note.textContent = 'No hay trazos para esta forma.';
  }
  if (it.kind !== 0) bar.append(speakButton(it.h));
  return bar;
}
function itemPanel(it, opts = {}) {
  const { info, strokeBadge } = infoBlock(it, opts);
  const stage = makeStage(it, {
    onData: d => { strokeBadge.textContent = d.s.length + plural(d.s.length, ' trazo', ' trazos'); strokeBadge.hidden = false; },
  });
  (opts.inDialog ? dialogStages : liveStages).push(stage);
  stage.el.insertBefore(stageBar(stage, it), stage.note);
  if ([...it.h].length > 1) stage.note.textContent = 'Tocá un carácter para ver sus trazos.';
  return h('section', { class: 'panel split' + (opts.compact ? ' compact' : '') }, stage.el, info);
}

// ============ juego ============
// Nivel, meta del día y medallas se calculan siempre a partir de las fichas: no se
// guardan aparte, así que no hay nada que pueda desfasarse entre pestañas o con la cuenta.
// Festejos y logros van siempre en tres renglones: caracteres, pinyin y el idioma elegido en Ajustes.
const tr = (es, en) => (meta.lang === 'en' ? en : es);
// [carácter, nombre, cómo se gana, condición, pinyin, name, how to earn it]
const MEDALS = [
  ['一', 'Primer paso', 'Aprendé tu primer ítem', g => g.st.learned >= 1, 'yī', 'First step', 'Learn your first item'],
  ['十', 'Diez', '10 ítems aprendidos', g => g.st.learned >= 10, 'shí', 'Ten', '10 items learned'],
  ['百', 'Cien', '100 ítems aprendidos', g => g.st.learned >= 100, 'bǎi', 'Hundred', '100 items learned'],
  ['千', 'Mil', '1.000 ítems aprendidos', g => g.st.learned >= 1000, 'qiān', 'Thousand', '1,000 items learned'],
  ['片', 'Rompecabezas', '50 piezas aprendidas', g => g.st.pieces >= 50, 'piàn', 'Puzzle', '50 pieces learned'],
  ['部', 'Arquitecto', '200 piezas aprendidas', g => g.st.pieces >= 200, 'bù', 'Architect', '200 pieces learned'],
  ['字', 'Letrado', '100 caracteres aprendidos', g => g.st.chars >= 100, 'zì', 'Lettered', '100 characters learned'],
  ['词', 'Vocabulario', '500 palabras aprendidas', g => g.st.words >= 500, 'cí', 'Vocabulary', '500 words learned'],
  ['铁', 'Memoria de hierro', '25 fichas que ya recordás por más de un mes', g => g.solid >= 25, 'tiě', 'Iron memory', '25 cards you remember for over a month'],
  ['级', 'Nivel diez', 'Llegá al nivel 10', g => g.level >= 10, 'jí', 'Level ten', 'Reach level 10'],
  ['日', 'Meta cumplida', 'Completá la meta de un día', g => g.st.today >= g.goal, 'rì', 'Goal met', 'Complete a daily goal'],
  ['火', 'Encendido', '3 días seguidos', g => g.run >= 3, 'huǒ', 'On fire', '3 days in a row'],
  ['周', 'Semana entera', '7 días seguidos', g => g.run >= 7, 'zhōu', 'Full week', '7 days in a row'],
  ['月', 'Mes entero', '30 días seguidos', g => g.run >= 30, 'yuè', 'Full month', '30 days in a row'],
  ['恒', 'Constancia', '100 días seguidos', g => g.run >= 100, 'héng', 'Perseverance', '100 days in a row'],
  ['成', 'Primera frase', 'Podés leer una frase entera de Frases', g => g.phrases >= 1, 'chéng', 'First phrase', 'You can read a whole phrase in Frases'],
  ['语', 'Refranero', 'Podés leer 10 frases de Frases', g => g.phrases >= 10, 'yǔ', 'Proverb reader', 'You can read 10 phrases in Frases'],
  ['星', 'Coleccionista', 'Marcá 10 favoritos', g => g.favs >= 10, 'xīng', 'Collector', 'Mark 10 favorites'],
  ['初', 'HSK 1', 'Completá la etapa HSK 1', g => g.st.byBand[1] >= D.counts[1], 'chū', 'HSK 1', 'Complete the HSK 1 stage'],
  ['中', 'HSK 2', 'Completá la etapa HSK 2', g => g.st.byBand[2] >= D.counts[2], 'zhōng', 'HSK 2', 'Complete the HSK 2 stage'],
  ['高', 'HSK 3', 'Completá la etapa HSK 3', g => g.st.byBand[3] >= D.counts[3], 'gāo', 'HSK 3', 'Complete the HSK 3 stage'],
  ['四', 'HSK 4', 'Completá la etapa HSK 4', g => g.st.byBand[4] >= D.counts[4], 'sì', 'HSK 4', 'Complete the HSK 4 stage'],
];
const medalName = m => tr(m[1], m[5]);
const medalHow = m => tr(m[2], m[6]);
// Fichas firmes: la memoria las sostiene más de un mes (estabilidad de FSRS, en días).
const solidCards = () => Object.values(cards).filter(c => c[4] >= 0 && c[0] >= 30).length;
const levelFloor = n => 60 * n * (n - 1) / 2;       // XP con que se llega al nivel n: 0, 60, 180, 360…
function gameState(st = stats()) {
  let level = 1;
  while (levelFloor(level + 1) <= st.xp) level++;
  const sk = streakInfo();
  const g = { st, run: sk.run, freezes: sk.freezes, usedYesterday: sk.used.includes(dayKey(Date.now() - DAY)), goal: meta.newPerDay * 2, level, into: st.xp - levelFloor(level), span: levelFloor(level + 1) - levelFloor(level) };
  g.solid = solidCards();
  g.phrases = (window.HP_FRASES || []).filter(f => !fraseMissing(f).length).length;
  g.favs = favItems().length;
  g.medals = MEDALS.map(m => m[3](g));
  g.pets = petsState(st.xp);
  g.pet = g.pets.on;
  return g;
}
// Lo último que la persona ya vio: sirve para festejar solo lo que cambió.
let shown = null;
function celebrate(g) {
  const news = { level: 0, medals: [], evolved: null, unlocked: null };
  const open = g.pets.list.filter(p => p.open).length;
  if (shown) {
    if (g.level > shown.level) news.level = g.level;
    if (g.pet.def.id === shown.pet && g.pet.stage > shown.stage) news.evolved = g.pet.def.stages[g.pet.stage];
    if (open > shown.open) news.unlocked = g.pets.list[open - 1].def;
    g.medals.forEach((on, i) => { if (on && !shown.medals[i]) news.medals.push(MEDALS[i]); });
  }
  shown = { level: g.level, medals: g.medals.slice(), pet: g.pet.def.id, stage: g.pet.stage, open };
  return news;
}
const CN_DIGIT = '零一二三四五六七八九';
function cnNum(n) {
  if (n < 10) return CN_DIGIT[n];
  if (n < 20) return '十' + (n % 10 ? CN_DIGIT[n % 10] : '');
  if (n < 100) return CN_DIGIT[Math.floor(n / 10)] + '十' + (n % 10 ? CN_DIGIT[n % 10] : '');
  return String(n);
}
const PY_DIGIT = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
function pyNum(n) {
  if (n < 10) return PY_DIGIT[n];
  if (n < 20) return 'shí' + (n % 10 ? PY_DIGIT[n % 10] : '');
  if (n < 100) return PY_DIGIT[Math.floor(n / 10)] + 'shí' + (n % 10 ? PY_DIGIT[n % 10] : '');
  return String(n);
}
function medalEl(m, on, i = 0) {
  return h('li', { class: 'medal' + (on ? ' on' : ''), title: medalHow(m), style: '--i:' + i },
    h('span', { class: 'medal-h', lang: 'zh-Hans', text: m[0] }),
    h('span', { class: 'medal-py', text: m[4] }),
    h('span', { class: 'medal-t', text: medalName(m) }),
    h('span', { class: 'sr-only', text: on ? ' (ganada)' : ' (falta: ' + medalHow(m) + ')' }));
}
// ============ compañeros: cuatro comidas chinas que crecen con lo que estudiás ============
// Empezás con 小饺. Cuando un compañero llega a su última forma, se suma el siguiente.
// Cada uno crece solo con la XP que ganás mientras está con vos: meta.pet guarda con quién
// estudiás (on), desde cuánta XP (since) y lo que juntó cada uno antes (xp). El resto sale de las fichas.
const PET_LEVELS = [1, 3, 6, 10, 15];
const PETS = [
  { id: 'jiao', zh: '小饺', py: 'Xiǎo Jiǎo', food: 'dumpling', foodEn: 'dumpling', stages: [
    [1, '面团', 'miàntuán', 'Masa', 'Una bolita de masa con ganas de aprender.', 'Dough'],
    [3, '小饺子', 'xiǎo jiǎozi', 'Chiquito', 'Ya tiene sus primeros pliegues.', 'Little one'],
    [6, '饺子', 'jiǎozi', 'Dumpling', 'Cinco pliegues: un dumpling hecho y derecho.', 'Dumpling'],
    [10, '蒸饺', 'zhēngjiǎo', 'Al vapor', 'Recién salido de la vaporera.', 'Steamed'],
    [15, '锅贴', 'guōtiē', 'Dorado', 'Dorado a la plancha: crocante abajo, tierno arriba.', 'Pan-fried']] },
  { id: 'bao', zh: '小包', py: 'Xiǎo Bāo', food: 'bao', foodEn: 'bao', stages: [
    [1, '面团', 'miàntuán', 'Masa', 'Un bollito de masa que todavía no levó.', 'Dough'],
    [3, '小包子', 'xiǎo bāozi', 'Bollito', 'Ya se le ve el remolino de pliegues.', 'Little bun'],
    [6, '包子', 'bāozi', 'Bao', 'Esponjoso y relleno, como en un desayuno en Pekín.', 'Bao'],
    [10, '蒸包', 'zhēngbāo', 'Al vapor', 'Recién salido de la vaporera de bambú.', 'Steamed'],
    [15, '生煎包', 'shēngjiānbāo', 'Dorado', 'Dorado abajo, con sésamo y cebolla de verdeo, como en Shanghái.', 'Pan-fried']] },
  { id: 'yuan', zh: '圆圆', py: 'Yuányuan', food: 'tangyuan', foodEn: 'tangyuan', stages: [
    [1, '糯米团', 'nuòmǐtuán', 'Arroz', 'Una bolita de arroz glutinoso.', 'Rice dough'],
    [3, '小汤圆', 'xiǎo tāngyuán', 'Bolita', 'Redondita y suave.', 'Little ball'],
    [6, '汤圆', 'tāngyuán', 'Tangyuan', 'En su bol de caldo dulce.', 'Tangyuan'],
    [10, '热汤圆', 'rè tāngyuán', 'Calentito', 'Humeante: se come en familia.', 'Warm'],
    [15, '元宵', 'yuánxiāo', 'Farolito', 'Rosado y con farol, como en la Fiesta de los Faroles.', 'Lantern Festival']] },
  { id: 'bing', zh: '饼饼', py: 'Bǐngbing', food: 'pastel de luna', foodEn: 'mooncake', stages: [
    [1, '面团', 'miàntuán', 'Masa', 'Masa dulce, todavía sin hornear.', 'Dough'],
    [3, '小月饼', 'xiǎo yuèbǐng', 'Pastelito', 'Redondo como la luna llena.', 'Little cake'],
    [6, '月饼', 'yuèbǐng', 'Pastel de luna', 'Con su flor en relieve, listo para el Festival del Medio Otoño.', 'Mooncake'],
    [10, '福月饼', 'fú yuèbǐng', 'Con sello', 'Lleva estampado 福, «buena suerte».', 'Stamped'],
    [15, '金月饼', 'jīn yuèbǐng', 'Dorado', 'Dorado como la luna de otoño.', 'Golden']] },
];
// Un nombre chino como se aprende a leer: primero los caracteres, abajo el pinyin y, si hace falta, el significado.
const zhWord = (zh, py, es, cls = '') => h('span', { class: 'zw ' + cls }, h('b', { lang: 'zh-Hans', text: zh }), h('span', { class: 'zw-py', text: py }), es ? h('span', { class: 'zw-es', text: es }) : null);
const PET = id => PETS.find(p => p.id === id) || PETS[0];
const stageName = st => tr(st[3], st[5]);
const petFood = def => tr(def.food, def.foodEn);
const MASCOT_SAYS = {
  sleepy: [['我们学习吧！', 'Wǒmen xuéxí ba!', '¡Estudiemos!', 'Let’s study!'], ['好困……', 'Hǎo kùn…', 'Qué sueño…', 'So sleepy…'], ['今天还没学习。', 'Jīntiān hái méi xuéxí.', 'Hoy todavía no estudiamos.', 'We haven’t studied yet today.']],
  happy: [['加油！', 'Jiāyóu!', '¡Dale, vos podés!', 'Come on, you can do it!'], ['很好！', 'Hěn hǎo!', '¡Muy bien!', 'Very good!'], ['再来一个！', 'Zài lái yí ge!', '¡Otro más!', 'One more!']],
  proud: [['太棒了！', 'Tài bàng le!', '¡Genial!', 'Awesome!'], ['你真厉害！', 'Nǐ zhēn lìhai!', '¡Sos un crack!', 'You’re amazing!'], ['今天的目标完成了！', 'Jīntiān de mùbiāo wánchéng le!', '¡Meta de hoy cumplida!', 'Today’s goal is done!']],
};
const mascotStage = level => PET_LEVELS.reduce((n, lv, i) => (level >= lv ? i : n), 0);
const levelOf = xp => { let n = 1; while (levelFloor(n + 1) <= xp) n++; return n; };
function petXp(id, xp) {
  const p = meta.pet;
  return (p.xp[id] || 0) + (p.on === id ? Math.max(0, xp - p.since) : 0);
}
function petsState(xp) {
  const list = PETS.map(def => { const x = petXp(def.id, xp); const level = levelOf(x); return { def, xp: x, level, stage: mascotStage(level) }; });
  list.forEach((p, i) => { p.open = i === 0 || p.xp > 0 || list[i - 1].stage === PET_LEVELS.length - 1; });
  return { list, on: list.find(p => p.def.id === meta.pet.on && p.open) || list[0] };
}
function choosePet(id) {
  const p = meta.pet;
  if (p.on === id) return;
  const xp = stats().xp;
  p.xp = Object.assign({}, p.xp, { [p.on]: petXp(p.on, xp) });
  p.on = id;
  p.since = xp;
  p.at = Date.now();
  touchShared();
}
function mascotMood(g) {
  if (g.st.today >= g.goal) return 'proud';
  return g.st.today > 0 || meta.days.includes(dayKey()) ? 'happy' : 'sleepy';
}
// ---- dibujos: viewBox 120×108, el piso en y≈98 ----
const DOUGH = '<path class="m-body" d="M24 76C24 50 40 36 60 36S96 50 96 76C96 92 80 98 60 98S24 92 24 76Z"/>';
const STEAM = '<g class="m-steam"><path d="M42 24q-4-5 0-10t0-10"/><path d="M60 20q-4-5 0-10t0-10"/><path d="M78 24q-4-5 0-10t0-10"/></g>';
const CRISP = '<path class="m-crisp" d="M15 86C26 95 94 95 105 86C102 94 86 98 60 98S18 94 15 86Z"/>';
const shine = (x, y, rx = 6, ry = 3, rot = -30) => '<ellipse class="m-shine" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + rot + ' ' + x + ' ' + y + ')"/>';
// Cada compañero devuelve, para cada forma: back (detrás), body, front (delante de la cara) y dy (cuánto baja la cara).
const PET_ART = {
  jiao(s) {
    if (!s) return { body: DOUGH + shine(33, 68) };
    const crest = s === 1
      ? '<path class="m-body" d="M26 54Q30 36 46 38Q54 24 68 36Q84 34 94 54Q60 44 26 54Z"/>'
      : '<path class="m-body" d="M20 58Q22 42 34 42Q38 30 48 33Q54 22 62 31Q70 24 76 34Q86 32 88 44Q98 44 100 58Q60 46 20 58Z"/>';
    return { back: s >= 3 ? STEAM : '', body: '<path class="m-body" d="M12 78C12 52 34 30 60 30S108 52 108 78C108 92 88 98 60 98S12 92 12 78Z"/>' + crest + (s === 4 ? CRISP : '') + shine(33, 68) };
  },
  bao(s) {
    if (!s) return { body: DOUGH + shine(33, 68) };
    if (s === 1) {
      return { body: '<path class="m-body" d="M20 80C20 56 38 40 60 40S100 56 100 80C100 93 82 98 60 98S20 93 20 80Z"/>'
        + '<g class="m-pleat"><path d="M57 43q-11 3-17 13"/><path d="M63 43q11 3 17 13"/></g><path class="m-body" d="M54 44Q60 33 66 44Z"/>' + shine(32, 70) };
    }
    const seeds = s === 4
      ? '<g class="m-seed"><ellipse cx="40" cy="48" rx="2" ry="1.2" transform="rotate(-35 40 48)"/><ellipse cx="80" cy="48" rx="2" ry="1.2" transform="rotate(35 80 48)"/><ellipse cx="51" cy="54" rx="2" ry="1.2" transform="rotate(-15 51 54)"/><ellipse cx="69" cy="54" rx="2" ry="1.2" transform="rotate(15 69 54)"/></g>'
        + '<g class="m-green"><circle cx="46" cy="42" r="2"/><circle cx="75" cy="42" r="2"/><circle cx="60" cy="48" r="1.8"/></g>'
      : '';
    return { back: s >= 3 ? STEAM : '', body: '<path class="m-body" d="M12 80C12 50 34 30 60 30S108 50 108 80C108 93 86 98 60 98S12 93 12 80Z"/>' + (s === 4 ? CRISP : '')
      + '<g class="m-pleat"><path d="M56 34q-16 2-26 16"/><path d="M58 35q-8 6-12 18"/><path d="M62 35q8 6 12 18"/><path d="M64 34q16 2 26 16"/></g>'
      + '<path class="m-body" d="M53 35Q60 21 67 35Z"/>' + seeds + shine(28, 68) };
  },
  yuan(s) {
    if (!s) return { body: '<circle class="m-body" cx="60" cy="74" r="24"/>' + shine(47, 62, 5, 2.6) };
    if (s === 1) return { body: '<circle class="m-body" cx="60" cy="70" r="28"/>' + shine(45, 57) };
    const lantern = s === 4 ? '<g class="m-lantern"><path class="m-string" d="M15 16v10M15 46v9"/><rect x="7" y="26" width="16" height="20" rx="7"/><path class="m-string" d="M9 36h12"/></g>' : '';
    return { dy: -6, back: (s >= 3 ? STEAM : '') + lantern, body: '<circle class="m-body" cx="60" cy="62" r="28"/>' + shine(45, 49),
      front: '<ellipse class="m-soup" cx="60" cy="82" rx="44" ry="3.5"/><path class="m-bowl" d="M14 82H106C104 96 86 101 60 101S16 96 14 82Z"/><path class="m-band" d="M22 91H98"/>' };
  },
  bing(s) {
    if (!s) return { body: DOUGH + shine(33, 68) };
    if (s === 1) {
      return { dy: 8, body: '<path class="m-body" d="M24 60V86Q24 97 60 97Q96 97 96 86V60Z"/><ellipse class="m-body m-top" cx="60" cy="60" rx="36" ry="10"/>' + shine(30, 82, 2.6, 6, 0) };
    }
    const spark = s === 4 ? '<g class="m-spark"><path d="M16 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M32 12l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z"/></g>' : '';
    return { dy: 8, back: spark, body: '<path class="m-body" d="M14 58V84Q14 98 60 98Q106 98 106 84V58Z"/><ellipse class="m-body m-top" cx="60" cy="58" rx="46" ry="14"/>'
      + '<ellipse class="m-pattern" cx="60" cy="58" rx="33" ry="9.5"/>'
      + (s >= 3 ? '<text class="m-stamp" x="60" y="62" text-anchor="middle" transform="matrix(1 0 0 .5 0 31.25)">福</text>' : '') + shine(22, 80, 2.8, 7, 0) };
  },
};
function mascotFace(stage, mood, dy) {
  const y = n => n + dy;
  const blush = stage >= 1 ? '<ellipse class="m-blush" cx="38" cy="' + y(80) + '" rx="6.5" ry="3.6"/><ellipse class="m-blush" cx="82" cy="' + y(80) + '" rx="6.5" ry="3.6"/>' : '';
  const eyes = mood === 'sleepy'
    ? '<g class="m-line-face"><path d="M42 ' + y(71) + 'q5 4 10 0"/><path d="M68 ' + y(71) + 'q5 4 10 0"/></g>'
    : mood === 'proud'
      ? '<g class="m-line-face"><path d="M42 ' + y(73) + 'q5-7 10 0"/><path d="M68 ' + y(73) + 'q5-7 10 0"/></g>'
      : '<g class="m-eyes" style="transform-origin:60px ' + y(70) + 'px"><ellipse class="m-eye" cx="47" cy="' + y(70) + '" rx="3.8" ry="4.8"/><ellipse class="m-eye" cx="73" cy="' + y(70) + '" rx="3.8" ry="4.8"/>'
        + '<circle class="m-glint" cx="48.4" cy="' + y(68.2) + '" r="1.3"/><circle class="m-glint" cx="74.4" cy="' + y(68.2) + '" r="1.3"/></g>';
  const mouth = mood === 'sleepy' ? '<ellipse class="m-mouth" cx="60" cy="' + y(81) + '" rx="2.2" ry="1.8"/>'
    : mood === 'proud' ? '<path class="m-mouth" d="M53 ' + y(78) + 'q7 10 14 0z"/>'
      : '<path class="m-line-face" d="M55 ' + y(79) + 'q5 5 10 0"/>';
  return blush + eyes + mouth;
}
function mascotSvg(pet, stage, mood) {
  const art = PET_ART[pet](stage);
  const zzz = mood === 'sleepy' ? '<g class="m-zzz"><text x="96" y="40">z</text><text x="104" y="28">z</text></g>' : '';
  return '<svg viewBox="0 0 120 108" aria-hidden="true" focusable="false">'
    + '<ellipse class="m-shadow" cx="60" cy="101" rx="36" ry="4.5"/>'
    + '<g class="m-figure">' + (art.back || '') + art.body + mascotFace(stage, mood, art.dy || 0) + (art.front || '') + '</g>' + zzz + '</svg>';
}
// opts: { pet, stage, mood, size, still, locked } — still: sin globito (para las listas de Perfil)
function mascotEl(g, opts = {}) {
  const pet = PET(opts.pet || (g ? g.pet.def.id : 'jiao'));
  const stage = opts.stage ?? g.pets.list.find(p => p.def === pet).stage;
  const mood = opts.mood || mascotMood(g);
  const [, zh, , name] = pet.stages[stage];
  const art = h('span', { class: 'mascot-art' });
  art.innerHTML = mascotSvg(pet.id, stage, mood);
  const cls = 'mascot m-' + mood + ' p-' + pet.id + ' s' + stage + (opts.locked ? ' locked' : '');
  const style = opts.size ? '--m-size:' + opts.size + 'px' : null;
  if (opts.still) return h('span', { class: cls, style, 'data-stage': stage, 'data-pet': pet.id }, art);
  const say = h('span', { class: 'm-say', role: 'status' });
  const lines = mood === 'happy' ? [['我是' + pet.zh + '！', 'Wǒ shì ' + pet.py + '!', '¡Soy ' + pet.zh + '!', 'I’m ' + pet.zh + '!'], ...MASCOT_SAYS.happy] : MASCOT_SAYS[mood];
  let n = 0;
  let timer = 0;
  const btn = h('button', { type: 'button', class: cls, style, 'data-stage': stage, 'data-pet': pet.id, 'data-mood': mood,
    'aria-label': pet.zh + ', tu ' + pet.food + ' (' + name + ' ' + zh + '). Tocalo para que te hable.',
    onclick: () => {
      const [hz, py, es, en] = lines[n++ % lines.length];
      say.replaceChildren(h('b', { lang: 'zh-Hans', text: hz }), h('span', { text: py }), h('span', { text: tr(es, en) }));
      btn.classList.remove('jump');
      void btn.offsetWidth;                    // reinicia el salto si lo tocan seguido
      btn.classList.add('jump', 'talking');
      if (audio.voice || audio.tts) speak(hz);
      clearTimeout(timer);
      timer = setTimeout(() => btn.classList.remove('talking'), 3600);
    } }, art, say);
  return btn;
}
function mascotCard(g) {
  const { def, stage, level, xp } = g.pet;
  const next = def.stages[stage + 1];
  const [, zh, py, name, note] = def.stages[stage];
  const after = g.pets.list[PETS.indexOf(def) + 1];
  const grow = next
    ? 'En el nivel ' + next[0] + ' pasa a ' + next[1] + ' (' + next[3].toLowerCase() + '): le faltan ' + fmt(levelFloor(next[0]) - xp) + ' XP.'
    : 'Llegó a su mejor forma. ¡Felicitaciones!' + (after ? ' Ya podés estudiar con ' + after.def.zh + '.' : '');
  return h('section', { class: 'card mascot-card' },
    h('h2', { text: 'Tu compañero' }),
    h('div', { class: 'mascot-now' }, mascotEl(g, { size: 120 }),
      h('div', {},
        h('p', { class: 'mascot-name' }, zhWord(def.zh, def.py, null, 'big'), h('span', { class: 'mascot-sep', 'aria-hidden': 'true', text: '·' }), zhWord(zh, py, stageName(def.stages[stage]))),
        h('p', { text: note }),
        h('p', { class: 'small' }, h('b', { text: 'Nivel ' + level + '. ' }), grow),
        h('p', { class: 'muted small', text: 'Si hoy no estudiaste, tiene sueño. Cuando cumplís la meta, se pone orgulloso.' }))),
    h('ol', { class: 'mascot-steps', 'aria-label': 'Formas de ' + def.zh }, def.stages.map(([lv, szh, spy], i) =>
      h('li', { class: i <= stage ? 'got' : '' }, mascotEl(g, { pet: def.id, stage: i, mood: 'happy', size: 52, still: true, locked: i > stage }),
        zhWord(szh, spy, stageName(def.stages[i])), h('span', { class: 'muted', text: 'Nivel ' + lv })))),
    h('h3', { class: 'pets-title', text: 'Compañeros' }),
    h('p', { class: 'muted small', text: 'Solo crece el que está con vos. Cuando uno llega a su última forma, se suma otro.' }),
    h('ul', { class: 'pets' }, g.pets.list.map((p, i) => {
      const on = p === g.pet;
      const prev = PETS[i - 1];
      const hint = p.open ? 'Nivel ' + p.level : 'Llevá a ' + prev.zh + ' a su última forma';
      return h('li', {}, h('button', { type: 'button', class: 'pet' + (on ? ' on' : ''), 'aria-pressed': String(on), disabled: !p.open,
        'aria-label': p.open ? p.def.zh + ' ' + p.def.py + ', ' + p.def.food + ', nivel ' + p.level + (on ? ' (con vos)' : '') : 'Bloqueado: ' + hint,
        onclick: () => { choosePet(p.def.id); render(); } },
        mascotEl(g, { pet: p.def.id, stage: p.open ? p.stage : 2, mood: 'happy', size: 52, still: true, locked: !p.open }),
        p.open ? zhWord(p.def.zh, p.def.py, petFood(p.def)) : h('b', { class: 'zw', text: '？' }),
        h('span', { class: 'muted', text: hint })));
    })));
}
function playerCard(g) {
  const pct = Math.min(100, 100 * g.st.today / g.goal);
  const R = 26;
  const C = 2 * Math.PI * R;
  const ring = svgEl('svg', { viewBox: '0 0 64 64', class: 'ring', 'aria-hidden': 'true' });
  ring.append(svgEl('circle', { cx: 32, cy: 32, r: R, class: 'ring-bg' }),
    svgEl('circle', { cx: 32, cy: 32, r: R, class: 'ring-fg', 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': (C * (1 - pct / 100)).toFixed(1), transform: 'rotate(-90 32 32)' }));
  return h('section', { class: 'player' },
    h('div', { class: 'player-goal' }, mascotEl(g), ring,
      h('p', {}, h('b', { text: fmt(Math.min(g.st.today, g.goal)) + ' / ' + g.goal }), pct >= 100 ? zhWord('目标完成了！', 'Mùbiāo wánchéng le!', tr('¡Meta de hoy cumplida!', 'Today’s goal is done!'), 'goal-done') : h('span', { text: 'fichas de la meta de hoy' }))),
    h('div', { class: 'player-level' },
      h('p', { class: 'player-line' }, h('b', { text: 'Nivel ' + g.level }),
        h('span', { class: 'seal', lang: 'zh-Hans', 'aria-hidden': 'true', title: 'Nivel ' + g.level + ' en chino', text: cnNum(g.level) + '级' }),
        h('span', { class: 'muted small', text: fmt(g.into) + ' / ' + fmt(g.span) + ' XP' }),
        g.run ? h('span', { class: 'flame', title: 'Días seguidos' }, h('span', { lang: 'zh-Hans', 'aria-hidden': 'true', text: '火' }), fmt(g.run) + plural(g.run, ' día', ' días')) : null,
        g.run || g.freezes ? h('span', { class: 'shield', title: 'Días de descanso: cada 3 días seguidos ganás uno (hasta 3). Si un día no estudiás, se usa uno y la racha sigue.' },
          h('span', { lang: 'zh-Hans', 'aria-hidden': 'true', text: '护' }), g.freezes + '/' + FREEZE_MAX,
          h('span', { class: 'sr-only', text: plural(g.freezes, ' día de descanso', ' días de descanso') })) : null),
      h('a', { class: 'rules-link', href: '#reglas', text: '¿Cómo funcionan el nivel, la racha y los descansos?' }),
      g.usedYesterday ? h('p', { class: 'rest-note', text: 'Ayer no estudiaste: se usó un día de descanso y tu racha sigue.' }) : null,
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Avance hacia el nivel ' + (g.level + 1), 'aria-valuemin': '0', 'aria-valuemax': String(g.span), 'aria-valuenow': String(g.into) },
        h('span', { class: 'bar-fill', style: 'width:' + (100 * g.into / g.span).toFixed(1) + '%' }))));
}

function metricTiles(metrics) {
  return h('div', { class: 'tiles' }, metrics.map(([label, value]) =>
    h('div', { class: 'tile' }, h('b', { text: fmt(value) }), h('span', { text: label }))));
}

function communityCard(st) {
  const body = h('div', { class: 'community-body' });
  const panel = h('section', { class: 'card community' }, h('h2', { text: 'Comunidad y ranking' }), body);
  const api = window.HP_RANKING;
  if (!api) {
    body.append(h('p', { text: 'El ranking todavía no está conectado. Tus estadísticas de arriba ya funcionan en este navegador.' }));
    return panel;
  }

  const status = h('p', { class: 'muted small', role: 'status', text: 'Cargando el ranking…' });
  const results = h('div', { class: 'community-body' });
  body.append(results, status);
  async function refresh(message = '') {
    try {
      const { players, xp, learned, top, mine } = await api.read();
      const rows = top.map(row => h('tr', {}, h('td', { text: fmt(row.position) }),
        h('td', { text: row.alias }), h('td', { text: fmt(row.xp) })));
      const table = rows.length ? h('table', { class: 'ranking' },
        h('caption', { class: 'sr-only', text: 'Primeros 20 puestos por XP' }),
        h('thead', {}, h('tr', {}, ['Puesto', 'Alias', 'XP'].map(text => h('th', { scope: 'col', text })))),
        h('tbody', {}, rows)) : h('p', { text: 'Todavía no hay puntajes publicados.' });
      const alias = h('input', { type: 'text', required: true, minlength: 2, maxlength: 24, autocomplete: 'off',
        pattern: '[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _\\-]+', value: mine?.alias || '' });
      const publish = h('button', { type: 'submit', class: 'btn btn-primary', disabled: !st.learned,
        text: mine ? 'Actualizar mis XP' : 'Publicar mis XP' });
      const remove = h('button', { type: 'button', class: 'btn btn-quiet', hidden: !mine, text: 'Salir del ranking' });
      const act = async (run, done) => {
        publish.disabled = remove.disabled = true;
        status.textContent = 'Guardando…';
        try { await run(); await refresh(done); }
        catch (e) { status.textContent = 'No se pudo guardar. Probá de nuevo.'; }
        finally { publish.disabled = !st.learned; remove.disabled = false; }
      };
      const form = h('form', { class: 'community-body', onsubmit: e => {
        e.preventDefault();
        const name = alias.value.trim();
        if (name.length < 2 || !/[\p{L}\p{N}]/u.test(name)) {
          status.textContent = 'Usá un alias de 2 a 24 caracteres con alguna letra o número.';
          alias.focus();
          return;
        }
        act(() => api.publish(name, st.xp, st.learned), 'Tu puntaje quedó publicado.');
      } }, h('label', { class: 'field' }, 'Alias público', alias), h('div', { class: 'inline' }, publish, remove));
      remove.addEventListener('click', () => act(() => api.remove(), 'Tu puntaje salió del ranking.'));
      // Con cuentas activas, publicar pide entrar: así cada puntaje es de una persona.
      const auth = window.HP_AUTH;
      const join = auth && !auth.user() ? h('div', { class: 'community-body' },
        h('p', { text: 'Para publicar tu puntaje, entrá con tu cuenta.' }), ...loginControls(auth, status)) : form;
      results.replaceChildren(metricTiles([['participantes', players], ['XP publicados', xp], ['fichas aprendidas', learned]]),
        table, mine ? h('p', { text: 'Tu puesto: ' + fmt(mine.position) + ' · ' + fmt(mine.xp) + ' XP publicados.' }) : null,
        h('p', { text: 'Participar es opcional. Se publican tu alias y tus XP. Tu total de fichas solo se usa para la estadística general. El ranking es amistoso y usa puntajes informados por cada navegador.' }),
        st.learned ? null : h('p', { text: 'Aprendé una ficha para poder publicar tu puntaje.' }), join);
      status.textContent = message;
    } catch (e) {
      status.textContent = (message ? message + ' ' : '') + 'No se pudo cargar la comunidad.';
      const retry = h('button', { type: 'button', class: 'btn btn-chip', text: 'Reintentar',
        onclick: () => { retry.remove(); status.textContent = 'Cargando…'; refresh(); } });
      results.replaceChildren(retry);
    }
  }
  refresh();
  return panel;
}

// Calendario de racha: 火 (fuego) si estudiaste, 冰 (hielo) si te cubrió un día de descanso.
let calOffset = 0;         // meses hacia atrás desde el actual
function streakCalendar() {
  const info = streakInfo();
  const studied = new Set(meta.days);
  const iced = new Set(info.iced);
  const todayKey = dayKey();
  const first = [...studied].sort()[0];
  const [ty, tm] = todayKey.split('-').map(Number);
  const base = new Date(ty, tm - 1 - calOffset, 1, 12);
  const y = base.getFullYear();
  const m = base.getMonth();
  const count = new Date(y, m + 1, 0).getDate();
  const rest = new Set(info.rest);
  const SAY = { fire: 'estudiaste', ice: 'día de descanso usado', rest: 'fin de semana libre', miss: 'sin estudio' };
  const GLYPH = { fire: ['火', '🔥'], ice: ['冰', '❄️'], rest: ['休', '💤'] };
  const tally = { fire: 0, ice: 0, rest: 0 };
  const cells = Array.from({ length: (base.getDay() + 6) % 7 }, () => h('li', { class: 'cal-pad', 'aria-hidden': 'true' }));
  for (let d = 1; d <= count; d++) {
    const key = y + '-' + pad2(m + 1) + '-' + pad2(d);
    const kind = studied.has(key) ? 'fire' : iced.has(key) ? 'ice' : rest.has(key) ? 'rest' : key > todayKey ? 'future' : first && key > first && key < todayKey ? 'miss' : '';
    if (kind in tally) tally[kind]++;
    cells.push(h('li', { class: 'cal-day ' + kind + (key === todayKey ? ' today' : ''), style: '--i:' + d, title: SAY[kind] ? d + ': ' + SAY[kind] : null },
      h('span', { class: 'cal-n', text: d }),
      GLYPH[kind] ? h('span', { class: 'cal-pic', 'aria-hidden': 'true', text: GLYPH[kind][1] }) : null,
      h('span', { class: 'cal-g', lang: 'zh-Hans', 'aria-hidden': 'true', text: GLYPH[kind] ? GLYPH[kind][0] : '' }),
      SAY[kind] ? h('span', { class: 'sr-only', text: ': ' + SAY[kind] }) : null));
  }
  const move = by => { calOffset = Math.max(0, calOffset + by); box.replaceWith(streakCalendar()); };
  const title = base.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase());
  const box = h('section', { class: 'card calendar' },
    h('div', { class: 'cal-head' },
      h('h2', { text: 'Calendario de racha' }),
      h('div', { class: 'inline' },
        h('button', { type: 'button', class: 'btn btn-chip', 'aria-label': 'Mes anterior', text: '‹', onclick: () => move(1) }),
        h('b', { class: 'cal-month', 'aria-live': 'polite', text: title }),
        h('button', { type: 'button', class: 'btn btn-chip', 'aria-label': 'Mes siguiente', text: '›', disabled: !calOffset, onclick: () => move(-1) }))),
    h('ol', { class: 'cal-grid cal-week', 'aria-hidden': 'true' }, ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(text => h('li', { text }))),
    h('ol', { class: 'cal-grid', 'aria-label': 'Días de ' + title }, cells),
    h('p', { class: 'small cal-legend' },
      h('span', { title: 'días de estudio' }, h('span', { class: 'cal-key fire', lang: 'zh-Hans', text: '火' }), ' ' + tally.fire + plural(tally.fire, ' estudiado', ' estudiados')),
      h('span', { title: 'descansos usados' }, h('span', { class: 'cal-key ice', lang: 'zh-Hans', text: '冰' }), ' ' + tally.ice + plural(tally.ice, ' usado', ' usados')),
      h('span', { title: 'fines de semana libres' }, h('span', { class: 'cal-key rest', lang: 'zh-Hans', text: '休' }), ' ' + tally.rest + plural(tally.rest, ' libre', ' libres')),
      h('span', { title: 'descansos guardados para usar' }, h('span', { class: 'cal-key shield', lang: 'zh-Hans', text: '护' }), ' ' + info.freezes + '/' + FREEZE_MAX + ' por usar')));
  return box;
}

function viewPerfil() {
  const st = stats();
  const g = gameState(st);
  return [h('header', { class: 'rules-head' }, h('h1', { text: 'Tu perfil' }),
    h('p', { text: 'Mirá cuánto aprendiste y cómo venís estudiando.' })),
    playerCard(g),
    h('div', { class: 'profile-grid' },
      mascotCard(g),
      h('section', { class: 'card' }, h('h2', { text: 'Tu progreso' }), metricTiles([
        ['XP totales', st.xp], ['fichas aprendidas', st.learned], ['palabras', st.words], ['caracteres', st.chars],
        ['piezas', st.pieces], ['medallas actuales', g.medals.filter(Boolean).length],
      ])),
      streakCalendar(),
      communityCard(st))];
}

function exampleLines(examples) {
  return h('div', { class: 'example-list' }, examples.map(([hz, py, es, use], i) =>
    h('div', { class: 'example-line' },
      h('span', { class: 'muted small', text: (i === 0 ? 'Simple' : 'Más avanzado') + (use ? ' · ' + use : '') }),
      h('span', { class: 'zh', lang: 'zh-Hans', text: hz }),
      h('span', { text: py }), h('span', { text: es }), speakButton(hz))));
}

// Tabla de pinyin: cada sílaba que existe, con la inicial (cómo empieza) arriba y la final
// (cómo termina) a la izquierda. Tocar una sílaba la hace sonar y muestra sus cuatro tonos.
const PY_INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'];
const PY_FINALS = [
  ['a', 'o', 'e', '-i', 'er', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong'],
  ['i', 'ia', 'iao', 'ie', 'iu', 'ian', 'in', 'iang', 'ing', 'iong'],
  ['u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng'],
  ['v', 've', 'van', 'vn'],
];
// Sin inicial, las finales con i, u y ü se escriben con y o w.
const PY_ZERO = { yi: 'i', ya: 'ia', yao: 'iao', ye: 'ie', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong',
  wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng',
  yu: 'v', yue: 've', yuan: 'van', yun: 'vn' };
function splitSyllable(key) {
  if (/^[yw]/.test(key)) return PY_ZERO[key] ? ['', PY_ZERO[key]] : null;
  const ini = ['zh', 'ch', 'sh'].find(x => key.startsWith(x)) || PY_INITIALS.find(x => key.startsWith(x)) || '';
  let fin = key.slice(ini.length);
  if (/^[jqx]$/.test(ini) && fin.startsWith('u')) fin = 'v' + fin.slice(1);    // ju se lee jü
  if (fin === 'i' && /^(zh|ch|sh|r|z|c|s)$/.test(ini)) fin = '-i';             // la i de zi, zhi no suena como i
  return [ini, fin];
}
const TONE_MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
// La tilde va en la a o la e; en «ou», en la o; si no, en la última vocal.
function withTone(syl, t) {
  let i = syl.indexOf('a');
  if (i < 0) i = syl.indexOf('e');
  if (i < 0 && syl.includes('ou')) i = syl.indexOf('o');
  if (i < 0) for (let k = syl.length - 1; k >= 0; k--) if ('iouü'.includes(syl[k])) { i = k; break; }
  return i < 0 ? syl : syl.slice(0, i) + TONE_MARKS[syl[i]][t - 1] + syl.slice(i + 1);
}
function syllableBrowser() {
  if (!syllables.length) return null;
  const display = key => key.replaceAll('v', 'ü');
  const grid = new Map();                          // 'inicial|final' -> clave del audio
  for (const key of syllables) {
    const parts = splitSyllable(key);
    if (parts) grid.set(parts.join('|'), key);
  }
  const status = h('p', { class: 'small muted', role: 'status' });
  const now = h('div', { class: 'py-now', 'aria-live': 'polite' });
  const cellsByKey = new Map();
  let current = '';
  const NAMES = ['Parejo', 'Sube', 'Bajo', 'Cae'];
  function select(key, play) {
    if (cellsByKey.has(current)) cellsByKey.get(current).classList.remove('on');
    current = key;
    cellsByKey.get(key)?.classList.add('on');
    now.replaceChildren(h('b', { class: 'py-big', text: display(key) }),
      h('div', { class: 'inline' }, [1, 2, 3, 4].map(t =>
        h('button', { type: 'button', class: 'btn btn-chip py-tone', 'aria-label': display(key) + ', tono ' + t,
          onclick: () => playSyllable(key, t, status) },
          h('b', { text: withTone(display(key), t) }), h('span', { text: t + ' · ' + NAMES[t - 1] })))));
    if (play) playSyllable(key, 1, status);
  }
  const head = h('tr', {}, h('th', { scope: 'col', class: 'py-corner', text: 'final ╲ inicial' }),
    ['', ...PY_INITIALS].map(ini => h('th', { scope: 'col', text: ini || '—', title: ini ? null : 'Sin inicial' })));
  const body = PY_FINALS.map(group => h('tbody', {}, group.map(fin =>
    h('tr', {}, h('th', { scope: 'row', text: fin === '-i' ? '-i' : display(fin) }),
      ['', ...PY_INITIALS].map(ini => {
        const key = grid.get(ini + '|' + fin);
        if (!key) return h('td', {});
        const b = h('button', { type: 'button', class: 'py-cell', text: display(key), onclick: () => select(key, true) });
        cellsByKey.set(key, b);
        return h('td', {}, b);
      })))));
  select(syllables.includes('ma') ? 'ma' : syllables[0], false);
  return h('section', { class: 'card py-card' }, h('h2', { text: 'Escuchá cada sílaba' }),
    h('p', { text: 'Todas las sílabas del chino en una tabla: arriba cómo empiezan (la inicial) y a la izquierda cómo terminan (la final). Tocá una para escucharla y compará sus cuatro tonos. Para el tono neutro, escuchá las palabras completas en los ejemplos.' }),
    now, status,
    h('div', { class: 'py-wrap', tabindex: '0', role: 'region', 'aria-label': 'Tabla de sílabas en pinyin' },
      h('table', { class: 'py-chart' }, h('caption', { class: 'sr-only', text: 'Sílabas del chino por inicial y final' }), h('thead', {}, head), body)),
    h('p', { class: 'small muted', text: '— = sin inicial: ahí la i, la u y la ü se escriben con y o w (yi, wu, yu). Después de j, q y x, la ü se escribe u (ju = jü).' }),
    h('p', { class: 'small' }, 'Grabaciones de Chen Wang · ',
      h('a', { href: 'https://github.com/hugolpz/audio-cmn', text: 'audio-cmn (CC BY-SA)' })));
}

function viewGramatica() {
  const lessons = data => data.map(([title, note, , examples]) =>
    h('details', { class: 'card' }, h('summary', { text: title }), h('p', { text: note }), exampleLines(examples)));
  return [h('header', { class: 'rules-head' },
    h('h1', { text: 'Gramática y sonidos' }),
    h('p', { text: 'Compará usos con oraciones en chino, pinyin y español. El audio de las oraciones usa la voz de mandarín disponible en tu dispositivo.' })),
    h('div', { class: 'grammar' },
      h('h2', { text: 'Gramática en contexto' }), lessons(window.HP_GRAMMAR || []),
      h('h2', { text: 'Pronunciación y tonos' }), syllableBrowser(), lessons(window.HP_SOUNDS || []),
      h('p', { class: 'small muted' }, 'Referencia de pronunciación: ',
        h('a', { href: 'https://corpus.eduhk.hk/mandarin_pronunciation/?page_id=33', text: 'The Education University of Hong Kong' })))];
}

function detailExamples(it) {
  const examples = (window.HP_GRAMMAR || []).filter(([, , keys]) => keys.includes(it.h));
  const own = (window.HP_EJEMPLOS || {})[it.h];
  if (own) examples.unshift([, , , own]);
  const pronunciations = [it.py, ...(it.x.r || []), ...(it.x.f || []).map(f => f[0])];
  const sounds = [...new Set(pronunciations.flatMap(py => py.split(/[\s'’·-]+/)))].flatMap(py => {
    const sound = syllableOf(py);
    return sound ? [[py, sound]] : [];
  });
  if (!examples.length && !sounds.length) return null;
  const status = h('p', { role: 'status', class: 'small muted' });
  return h('section', { class: 'card' },
    sounds.length ? h('h2', { text: 'Sonidos del pinyin' }) : null,
    sounds.length ? h('div', { class: 'inline' }, sounds.map(([py, { key, tone }]) =>
      h('button', { type: 'button', class: 'btn btn-chip', 'aria-label': 'Escuchar ' + py,
        onclick: () => playSyllable(key, tone, status) }, icon('sound'), py))) : null,
    status,
    examples.length ? h('h2', { text: 'Ejemplos de uso' }) : null,
    examples.map(([, , , lines]) => exampleLines(lines)));
}

// ============ vista: Frases (chengyu, refranes y deseos) ============
const FRASE_TIPO = { c: 'Chengyu', r: 'Refrán', d: 'Deseo' };
let fraseFilter = 'all';
const fraseChars = f => [...new Set([...f.h].filter(ch => BY_H.has(ch)))];
const fraseMissing = f => fraseChars(f).filter(ch => unseen(BY_H.get(ch)));
function fraseCard(f, brief) {
  const missing = fraseMissing(f).length;
  return h('article', { class: 'card frase' + (missing ? '' : ' open') },
    h('div', { class: 'frase-top' },
      h('span', { class: 'badge', text: FRASE_TIPO[f.t] }),
      missing
        ? h('span', { class: 'muted small', text: 'Te ' + plural(missing, 'falta ', 'faltan ') + missing + plural(missing, ' carácter', ' caracteres') })
        : h('span', { class: 'frase-ok small' }, h('span', { class: 'seal', lang: 'zh-Hans', 'aria-hidden': 'true', text: '会' }), ' Ya la podés leer')),
    h('p', { class: 'frase-h', lang: 'zh-Hans' }, [...f.h].map(ch => BY_H.has(ch)
      ? h('button', { type: 'button', class: 'frase-ch' + (unseen(BY_H.get(ch)) ? ' new' : ''), text: ch, onclick: () => openDetail(BY_H.get(ch)) })
      : h('span', { text: ch }))),
    h('p', { class: 'frase-py', text: f.py }),
    h('p', { class: 'frase-es', text: f.es }),
    h('p', { class: 'muted small', text: 'Literal: ' + f.lit }),
    !brief && f.nota ? h('p', { class: 'small', text: f.nota }) : null,
    h('div', { class: 'inline' }, speakButton(f.h), brief ? h('a', { class: 'btn btn-chip', href: '#frases', text: 'Ver todas las frases' }) : null));
}
// Recorre todas las frases en un orden mezclado que no cambia: ninguna se repite hasta haber
// pasado por todas. No depende de lo aprendido, así aprender una ficha no corre el turno.
let fraseOrder = null;
function fraseDelDia() {
  const all = window.HP_FRASES || [];
  if (!all.length) return null;
  if (!fraseOrder || fraseOrder.length !== all.length) {
    fraseOrder = all.map((_, i) => i);
    let seed = 20261214;
    const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
    for (let i = fraseOrder.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fraseOrder[i], fraseOrder[j]] = [fraseOrder[j], fraseOrder[i]]; }
  }
  const day = Math.round(dayStart(Date.now()) / DAY);
  const card = fraseCard(all[fraseOrder[day % all.length]], true);
  card.classList.add('frase-hoy');
  card.prepend(h('h2', { text: 'Frase del día' }));
  return card;
}
function viewFrases() {
  const all = window.HP_FRASES || [];
  const ready = all.filter(f => !fraseMissing(f).length).length;
  const FILTERS = [['all', 'Todas'], ['c', 'Chengyu'], ['r', 'Refranes'], ['d', 'Deseos'], ['open', 'Ya las puedo leer']];
  const shown = all.filter(f => fraseFilter === 'all' || (fraseFilter === 'open' ? !fraseMissing(f).length : f.t === fraseFilter))
    .map(f => [fraseMissing(f).length, f]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
  return [h('header', { class: 'rules-head' },
    h('h1', { text: 'Frases y refranes' }),
    h('p', { text: 'Chengyu (成语, frases hechas de cuatro caracteres), refranes y deseos. Tocá un carácter para ver su ficha: los que todavía no aprendiste aparecen marcados.' }),
    h('p', { text: 'Ya podés leer ' + ready + ' de ' + all.length + '.' })),
    h('div', { class: 'inline', role: 'group', 'aria-label': 'Filtrar frases' }, FILTERS.map(([key, text]) =>
      h('button', { type: 'button', class: 'btn btn-chip' + (fraseFilter === key ? ' on' : ''), 'aria-pressed': String(fraseFilter === key), text,
        onclick: () => { fraseFilter = key; render(true); } }))),
    shown.length ? h('div', { class: 'frases' }, shown.map(f => fraseCard(f)))
      : h('p', { class: 'muted', text: 'Todavía no hay frases para este filtro. Seguí aprendiendo caracteres y se van a ir abriendo.' })];
}

function confetti() {
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < 18; i++) {
    const left = (4 + Math.random() * 92).toFixed(1);
    const delay = (Math.random() * 0.5).toFixed(2);
    const time = (1.6 + Math.random()).toFixed(2);
    box.append(h('i', { style: 'left:' + left + '%;background:var(--p' + (i % 6) + ');animation-delay:' + delay + 's;animation-duration:' + time + 's' }));
  }
  return box;
}

// ============ vista: Hoy ============
// Cuánto repaso viene en los próximos siete días. Son siete números: se leen mejor
// como una tabla chica que como un gráfico.
function weekAhead(week) {
  if (!week.some(n => n > 0)) return null;
  const first = new Date(dayStart(Date.now()) + DAY).getDay();
  return h('table', { class: 'week' },
    h('caption', { text: 'Próximos 7 días' }),
    h('tbody', {},
      h('tr', {}, week.map((_, n) => h('th', { scope: 'col', text: WEEKDAY[(first + n) % 7] }))),
      h('tr', {}, week.map(n => h('td', { class: n ? '' : 'zero', text: fmt(n) })))));
}
function extraReviews() {
  const nf = favItems().length;
  const nh = hardItems().length;
  if (!nf && !nh) return null;
  return h('div', { class: 'extra-reviews' },
    nf ? h('a', { class: 'btn btn-chip', href: '#repasar-favoritos' }, icon('star', 'ico-star'), 'Favoritos ', h('b', { text: fmt(nf) })) : null,
    nh ? h('a', { class: 'btn btn-chip', href: '#repasar-dificiles' }, 'Difíciles ', h('b', { text: fmt(nh) })) : null);
}
function viewHoy() {
  rollDay();
  const st = stats();
  const left = Math.max(0, meta.newPerDay - meta.newToday);
  const upcoming = nextNew(6);
  const n = Math.min(BATCH, upcoming.length, left || BATCH);

  const review = h('section', { class: 'action' },
    h('h2', { text: 'Repasar' }),
    h('p', { class: 'big-num' }, fmt(st.due), h('span', { class: 'unit', text: plural(st.due, 'pendiente', 'pendientes') })),
    st.due
      ? h('a', { class: 'btn btn-primary', href: '#repasar', text: 'Repasar ahora' })
      : h('p', { class: 'muted small', text: st.nextDue < Infinity ? 'Próximo repaso ' + relDue(st.nextDue) + '.' : 'Lo que aprendas vuelve acá justo antes de que se te olvide.' }),
    weekAhead(st.week),
    extraReviews());

  const learn = h('section', { class: 'action' },
    h('h2', { text: 'Aprender' }),
    h('p', { class: 'big-num' }, fmt(meta.newToday), h('span', { class: 'unit', text: 'de ' + meta.newPerDay + ' nuevos hoy' })),
    upcoming.length
      ? h('a', { class: 'btn ' + (left ? 'btn-primary' : 'btn-ghost'), href: '#aprender', text: left ? 'Aprender ' + n + plural(n, ' nuevo', ' nuevos') : 'Aprender ' + n + ' más' })
      : h('p', { class: 'muted small', text: 'Ya viste toda la lista.' }),
    upcoming.length ? h('p', { class: 'next-up' }, 'Siguen:', upcoming.map(miniButton)) : null);

  const g = gameState(st);
  celebrate(g);
  const run = g.run;
  const won = g.medals.filter(Boolean).length;
  const medals = h('section', { class: 'path' },
    h('h2', {}, 'Medallas ', h('span', { class: 'muted small', text: won + ' de ' + MEDALS.length })),
    h('ul', { class: 'medals' }, MEDALS.map((m, i) => medalEl(m, g.medals[i], i))));
  const path = h('section', { class: 'path' },
    h('h2', { text: 'Tu camino' }),
    h('div', { class: 'tiles' },
      h('div', { class: 'tile' }, h('b', { text: fmt(st.words) }), h('span', { text: 'palabras HSK' })),
      h('div', { class: 'tile' }, h('b', { text: fmt(st.chars) }), h('span', { text: 'caracteres' })),
      h('div', { class: 'tile' }, h('b', { text: fmt(st.pieces) }), h('span', { text: 'piezas' })),
      h('div', { class: 'tile' }, h('b', { text: fmt(run) }), h('span', { text: plural(run, 'día seguido', 'días seguidos') }))),
    h('ol', { class: 'bands' }, D.bands.map((name, b) => {
      const total = D.counts[b + 1];
      const got = st.byBand[b + 1];
      return h('li', {}, h('a', { class: 'band', href: '#lista', onclick: () => { listState.band = b + 1; listState.q = ''; } },
        h('span', { class: 'band-name', text: name }),
        h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: 'width:' + (total ? (100 * got / total).toFixed(1) : 0) + '%' })),
        h('span', { class: 'band-num', text: fmt(got) + ' / ' + fmt(total) })));
    })),
    h('p', { class: 'foot-note', text: 'Cada etapa incluye las palabras de ese nivel y las piezas y caracteres que hacen falta para escribirlas.' }));

  const note = h('p', { class: 'foot-note', 'data-sync': '1', text: SYNC_TEXT[sync.state] });
  const invite = accountInvite();
  return [invite, invite.hidden ? installTip() : null, st.learned ? playerCard(g) : HERO,
    h('div', { class: 'dash' }, h('div', { class: 'dash-main' }, h('div', { class: 'actions' }, review, learn), st.learned ? fraseDelDia() : null, st.learned ? gamesCard(st.learned) : null, st.learned ? medals : null), path),
    note];
}

// ============ favoritos ============
// meta.favs: hanzi -> [1 marcado / 0 desmarcado, fecha del cambio]; se combina por fecha.
const isFav = hz => !!(meta.favs && meta.favs[hz] && meta.favs[hz][0] === 1);
function toggleFav(hz) {
  if (!meta.favs) meta.favs = {};
  meta.favs[hz] = [isFav(hz) ? 0 : 1, Date.now()];
  touchShared();
  return isFav(hz);
}
function starButton(it) {
  const b = h('button', { class: 'star' + (isFav(it.h) ? ' on' : ''), type: 'button', 'aria-pressed': isFav(it.h) ? 'true' : 'false', title: 'Favorito (tecla F)', 'aria-label': 'Favorito' }, icon('star'));
  b.addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleFav(it.h);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.remove('pop');
    void b.offsetWidth;                            // reinicia la animación
    if (on) b.classList.add('pop');
  });
  return b;
}
// Repasos especiales: no esperan a que las fichas venzan.
function learnedItems() { return ITEMS.filter(it => { const c = cards[it.h]; return c && c[4] >= 0; }); }
function favItems() { return learnedItems().filter(it => isFav(it.h)); }
function hardItems() {
  return learnedItems()
    .filter(it => { const c = cards[it.h]; return c[5] >= 1 || c[1] >= 7; })
    .sort((a, b) => cards[b.h][5] - cards[a.h][5] || cards[b.h][1] - cards[a.h][1])
    .slice(0, 30);
}

// Tarjeta simple o completa: se cambia en medio del estudio, sin perder la ficha.
function simpleToggle() {
  return h('button', { class: 'btn btn-quiet simple-toggle' + (meta.simple ? ' on' : ''), type: 'button', 'aria-pressed': meta.simple ? 'true' : 'false',
    title: meta.simple ? 'Mostrar la tarjeta completa' : 'Mostrar solo lo esencial',
    onclick: () => { meta.simple = !meta.simple; touchMeta(); render(true); } }, 'Simple');
}

// ============ deslizar tarjetas ============
// Arrastrar la ficha hacia un costado elige la acción de ese lado; un sello muestra
// cuál va a ser antes de soltar. Los botones siguen ahí: deslizar es un atajo.
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function swipeable(card, sides) {
  const stamp = h('div', { class: 'swipe-stamp', 'aria-hidden': 'true' });
  card.classList.add('swipe');
  card.append(stamp);
  let id = null, x0 = 0, y0 = 0, dx = 0, drag = false, dragged = 0;
  const reset = () => { card.style.transform = ''; card.classList.remove('dragging'); stamp.className = 'swipe-stamp'; stamp.style.opacity = ''; };
  card.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button, a, input, select, textarea, .hw')) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false;
  });
  card.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!drag) {
      if (Math.abs(my) > 14 && Math.abs(my) > Math.abs(mx)) { id = null; return; }   // es un scroll
      if (Math.abs(mx) < 14) return;
      drag = true;
      try { card.setPointerCapture(id); } catch (err) { /* sin captura */ }
      card.classList.add('dragging');
    }
    dx = mx;
    card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 28).toFixed(2) + 'deg)';
    const side = dx > 0 ? sides.right : sides.left;
    stamp.textContent = side ? side.text : '';
    stamp.className = 'swipe-stamp ' + (dx > 0 ? 'r ' : 'l ') + (side ? side.cls : '');
    stamp.style.opacity = Math.min(1, Math.abs(dx) / 90).toFixed(2);
  });
  card.addEventListener('pointerup', e => {
    if (e.pointerId !== id) return;
    id = null;
    if (!drag) return;
    drag = false;
    dragged = Date.now();
    const side = dx > 0 ? sides.right : sides.left;
    if (!side || Math.abs(dx) < Math.min(110, card.clientWidth * 0.28)) { reset(); return; }
    card.classList.remove('dragging');
    card.classList.add('flying');
    card.style.transform = 'translateX(' + (dx > 0 ? '' : '-') + '120vw) rotate(' + (dx > 0 ? 18 : -18) + 'deg)';
    setTimeout(side.run, reducedMotion() ? 0 : 170);
  });
  card.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; drag = false; reset(); } });
  // tras arrastrar no se dispara el clic de la tarjeta
  card.addEventListener('click', e => { if (Date.now() - dragged < 350) { e.stopPropagation(); e.preventDefault(); dragged = 0; } }, true);
  return card;
}

// ============ barra de avance de una sesión ============
// Aprender, repasar y los juegos redibujan la pantalla en cada ficha. La barra no arranca
// de cero cada vez: sale de donde había quedado (s.barPct) y solo se mueve el relleno.
function sessionBar(s, done, total, label) {
  const fill = h('span', { class: 'bar-fill' });
  const bar = h('div', { class: 'bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(total) }, fill);
  bar.set = n => {
    const pct = total ? Math.min(100, 100 * n / total) : 0;
    const from = s.barPct;
    s.barPct = pct;
    bar.setAttribute('aria-valuenow', String(n));
    if (from === undefined) { fill.style.width = pct.toFixed(1) + '%'; return; }   // la primera vez crece desde cero
    fill.classList.add('kept');
    if (!fill.style.width) fill.style.width = from.toFixed(1) + '%';
    requestAnimationFrame(() => { void fill.offsetWidth; fill.style.width = pct.toFixed(1) + '%'; });
  };
  bar.set(done);
  return bar;
}

// ============ vista: Aprender ============
function startLearn() {
  rollDay();
  const left = Math.max(0, meta.newPerDay - meta.newToday);
  const batch = nextNew(Math.min(BATCH, left || BATCH));
  session = batch.length ? { type: 'learn', batch, idx: 0, learned: [], skipped: 0, hist: [], xp0: stats().xp } : null;
}
function learnStep(known) {
  const s = session;
  if (!s || s.type !== 'learn') return;
  const it = s.batch[s.idx];
  const now = Date.now();
  // lo necesario para volver a esta ficha y deshacer lo que se eligió
  const already = !unseen(it);              // llegó aprendida mientras tanto: se deja como está
  s.hist.push({ idx: s.idx, h: it.h, rec: cards[it.h] ? cards[it.h].slice() : null, known, already, batchLen: s.batch.length, skipped: s.skipped, newToday: meta.newToday });
  if (already) {
    /* nada que guardar */
  } else if (known) {
    setCard(it.h, knownRec(now));
    if (s.skipped < 30) {                       // lo ya sabido no cuenta: entra otro en su lugar
      const extra = nextNew(1, s.batch[s.batch.length - 1].i)[0];
      if (extra) { s.batch.push(extra); s.skipped++; }
    }
  } else {
    setCard(it.h, [0, 0, now, now, 0, 0]);
    meta.newToday++;
    touchCounters();
    s.learned.push(it);
  }
  markStudied();
  s.idx++;
  if (s.idx < s.batch.length) { render(); return; }
  if (s.learned.length) {
    session = newReview(s.learned, true, '', s.xp0);
    if (current === 'repasar') render(); else location.hash = 'repasar';
  } else {
    location.hash = 'hoy';
  }
}
// Vuelve a la ficha anterior del aprendizaje y deshace lo que se eligió con ella.
function learnBack() {
  const s = session;
  if (!s || s.type !== 'learn' || !s.hist || !s.hist.length) return;
  const u = s.hist.pop();
  if (!u.already) setCard(u.h, u.rec || [0, 0, 0, Date.now(), -1, 0]);   // sin ficha previa: vuelve a «sin aprender»
  if (!u.known && !u.already) { s.learned.pop(); meta.newToday = u.newToday; touchCounters(); }
  s.batch.length = u.batchLen;
  s.skipped = u.skipped;
  s.idx = u.idx;
  s.spoken = -1;
  render();
}
function viewLearn() {
  const s = session;
  const it = s.batch[s.idx];
  if (meta.autoAudio && it.kind !== 0 && s.spoken !== s.idx) {
    s.spoken = s.idx;                              // una vez por ficha, aunque se redibuje
    const idx = s.idx;
    setTimeout(() => { if (session === s && s.idx === idx) speak(it.h); }, 250);
  }
  const head = h('div', { class: 'study-top' }, h('div', { class: 'session-head' },
    h('a', { class: 'btn btn-quiet', href: '#hoy' }, icon('back'), 'Salir'),
    h('span', { class: 'step', title: 'Ficha nueva ' + (s.idx + 1) + ' de ' + s.batch.length, text: (s.idx + 1) + ' de ' + s.batch.length }),
    simpleToggle(),
    s.hist && s.hist.length ? h('button', { class: 'btn btn-quiet undo', type: 'button', title: 'Volver a la ficha anterior (tecla Z)', onclick: learnBack },
      icon('undo'), h('span', { class: 'undo-label', text: 'Volver' })) : null),
    sessionBar(s, s.idx, s.batch.length, 'Avance de las fichas nuevas'));
  const foot = h('div', { class: 'session-foot' },
    h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => learnStep(true), text: 'Ya lo sabía' }),
    h('button', { class: 'btn btn-primary', type: 'button', onclick: () => learnStep(false) },
      s.idx + 1 < s.batch.length ? 'Siguiente' : 'Repasar lo nuevo', keyHint('Enter')));
  const card = swipeable(itemPanel(it, { learn: true, compact: meta.simple }), {
    right: { text: 'Siguiente', cls: 'g3', run: () => learnStep(false) },
    left: { text: 'Ya lo sabía', cls: 'g4', run: () => learnStep(true) },
  });
  return [head, card, foot];
}

// ============ vista: Repasar ============
function newReview(items, fresh, label, xp0) {
  return { type: 'review', queue: items.slice(0, 100), more: Math.max(0, items.length - 100), fresh, label: label || '', done: 0, again: 0, revealed: false, mistakes: null, undo: null, combo: 0, best: 0, xp0: xp0 ?? stats().xp };
}
function startReview() {
  const due = dueItems();
  session = due.length ? newReview(due, false) : null;
}
// Mientras Hanzi Writer carga ya se cuenta como «escribir»: si no, la ficha se mostraría un
// instante como repaso común, con el carácter a la vista. Solo si no carga se vuelve al común.
function canWrite(it) {
  return meta.write && hw.state !== 'failed' && !(session && session.noWrite === it) && (it.kind === 1 || it.kind === 3)
    && strokeShard(selectedHanzi(it)) != null;
}
function reveal(mistakes, hints = 0) {
  const s = session;
  if (!s || s.type !== 'review' || s.revealed) return;
  s.revealed = true;
  s.mistakes = typeof mistakes === 'number' ? mistakes : null;
  s.hints = s.mistakes == null ? 0 : hints;
  if (meta.autoAudio && s.queue[0].kind !== 0) speak(s.queue[0].h);
  render();
}
function gradeCurrent(G) {
  const s = session;
  if (!s || s.type !== 'review' || !s.revealed) return;
  const it = s.queue[0];
  const now = Date.now();
  const rec = cards[it.h] || [0, 0, now, now, 0, 0];
  // lo necesario para deshacer esta nota si fue un dedazo
  s.undo = { it, rec: rec.slice(), queue: s.queue.slice(), done: s.done, again: s.again, mistakes: s.mistakes, hints: s.hints, combo: s.combo, best: s.best };
  s.queue.shift();
  setCard(it.h, schedule(rec, G, now));
  markStudied();
  if (G === 1) { s.again++; s.combo = 0; s.queue.splice(Math.min(3, s.queue.length), 0, it); }
  else { s.done++; s.combo++; s.best = Math.max(s.best, s.combo); }
  s.revealed = false;
  s.mistakes = null;
  s.hints = 0;
  if (!s.queue.length) session = { type: 'summary', done: s.done, again: s.again, fresh: s.fresh, prev: s, best: s.best, xp: stats().xp - s.xp0 };
  render();
}
// Vuelve a la ficha recién calificada, con la respuesta a la vista, para elegir otra nota.
function undoGrade() {
  const s = session && session.type === 'summary' ? session.prev : session;
  if (!s || s.type !== 'review' || !s.undo) return;
  const u = s.undo;
  s.undo = null;
  setCard(u.it.h, u.rec);
  s.queue = u.queue;
  s.done = u.done;
  s.again = u.again;
  s.combo = u.combo;
  s.best = u.best;
  s.mistakes = u.mistakes;
  s.hints = u.hints || 0;
  s.revealed = true;
  session = s;
  celebrate(gameState());                    // lo ya festejado se recalcula sin esa nota
  render();
}
function viewReview() {
  const s = session;
  const it = s.queue[0];
  const now = Date.now();
  const rec = cards[it.h] || [0, 0, now, now, 0, 0];
  const total = s.done + s.queue.length;
  const head = h('div', { class: 'session-top' },
    h('div', { class: 'session-head' },
      h('a', { class: 'btn btn-quiet', href: '#hoy' }, icon('back'), 'Salir'),
      h('span', { class: 'step', text: (s.fresh ? 'Repaso de lo nuevo · ' : s.label ? s.label + ' · ' : '') + 'quedan ' + s.queue.length }),
      simpleToggle(),
      s.combo >= 3 ? h('span', { class: 'combo', title: '连对 lián duì: ' + tr('aciertos seguidos', 'correct in a row'), text: '×' + s.combo }) : null,
      s.undo ? h('button', { class: 'btn btn-quiet undo', type: 'button', title: 'Volver a la ficha anterior para cambiar la nota (tecla Z)', onclick: undoGrade },
        icon('undo'), h('span', { class: 'undo-label', text: 'Volver' })) : null),
    sessionBar(s, s.done, total, 'Avance del repaso'));

  if (!s.revealed) {
    if (canWrite(it)) {
      const stage = makeStage(it, { neutral: true, blank: true });
      liveStages.push(stage);
      stage.note.textContent = 'Cargando los trazos…';
      Promise.all([hw.wait, stage.loaded]).then(([ok]) => {
        if (session !== s || s.queue[0] !== it || s.revealed) return;
        if (!ok) { render(true); return; }             // sin Hanzi Writer: repaso común
        requestAnimationFrame(() => {
          if (stage.quiz(false, (n, helped) => reveal(n, helped))) { stage.note.textContent = 'Escribilo de memoria.'; return; }
          s.noWrite = it;                               // sin trazos (por ejemplo, sin conexión): esta ficha va como repaso común
          render(true);
        });
      });
      s.hint = () => stage.hint();
      const front = h('section', { class: 'panel' }, h('div', { class: 'front' }, readingLine(it), sensesList(it, 4), stage.el));
      const foot = h('div', { class: 'session-foot' },
        hintButton(() => stage.hint()),
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => reveal(99), text: 'No me acuerdo' }));
      return [head, front, foot];
    }
    const stage = makeStage(it, { neutral: true });
    liveStages.push(stage);
    const front = h('section', { class: 'panel tap', onclick: e => { if (!e.target.closest('button, a')) reveal(); } }, h('div', { class: 'front' }, stage.el,
      h('p', { class: 'prompt', text: '¿Cómo se lee y qué significa? Tocá para ver' }),
      h('p', { class: 'swipe-hint', text: 'Después deslizá la ficha: → Bien · ← Otra vez' })));
    const foot = h('div', { class: 'session-foot' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => reveal() }, 'Mostrar respuesta', keyHint('Espacio')));
    return [head, front, foot];
  }

  let suggest = 0;
  let verdict = null;
  if (s.mistakes != null) {
    // Cada ayuda pesa como un error: si hizo falta ver un trazo, no se lo sabía del todo.
    const helped = s.hints || 0;
    const slips = s.mistakes + helped;
    suggest = slips === 0 ? 3 : slips <= 2 ? 2 : 1;
    const parts = [s.mistakes ? s.mistakes + plural(s.mistakes, ' error', ' errores') : '', helped ? helped + plural(helped, ' ayuda', ' ayudas') : ''].filter(Boolean);
    verdict = h('p', { class: 'prompt', text: s.mistakes >= 99 ? 'Miralo de nuevo y probá los trazos.' : parts.length ? 'Lo escribiste con ' + parts.join(' y ') + '.' : 'Lo escribiste sin errores.' });
  }
  const labels = ['', 'Otra vez', 'Difícil', 'Bien', 'Fácil'];
  const grades = h('div', { class: 'grades' }, [1, 2, 3, 4].map(G =>
    h('button', { class: 'grade g' + G + (G === suggest ? ' suggest' : ''), type: 'button', onclick: () => gradeCurrent(G) },
      h('b', { text: labels[G] }),
      h('span', { text: shortInterval(schedule(rec, G, now)[2], now) }),
      keyHint(String(G)))));
  const card = swipeable(itemPanel(it, { compact: meta.simple }), {
    right: { text: 'Bien', cls: 'g3', run: () => gradeCurrent(3) },
    left: { text: 'Otra vez', cls: 'g1', run: () => gradeCurrent(1) },
  });
  return [head, card, verdict, grades];
}
function viewSummary() {
  const s = session;
  const st = stats();
  const left = Math.max(0, meta.newPerDay - meta.newToday);
  const canLearn = nextNew(1).length > 0;
  const g = gameState(st);
  const run = g.run;
  const news = celebrate(g);
  const perfect = !s.again && s.done >= 5;
  // el titular, en chino y pinyin arriba y traducido abajo
  const cheer = news.level ? [cnNum(news.level) + '级！', pyNum(news.level) + ' jí!', tr('¡Nivel ' + news.level + '!', 'Level ' + news.level + '!')]
    : s.fresh ? ['学会了！', 'Xuéhuì le!', tr('Ya son tuyos', 'They’re yours now')]
      : perfect ? ['全对！', 'Quán duì!', tr('¡Sesión perfecta!', 'Perfect session!')]
        : ['完成了！', 'Wánchéng le!', tr('Sesión terminada', 'Session complete')];
  return [h('section', { class: 'panel summary' },
    news.level || news.medals.length || perfect || news.evolved ? confetti() : null,
    h('div', { class: 'summary-top' + (news.evolved ? ' evolved' : '') }, mascotEl(g, { mood: 'proud', size: news.evolved ? 84 : 76 }),
      h('span', { class: 'stamp', lang: 'zh-Hans', 'aria-hidden': 'true', title: news.level || perfect ? '棒 bàng: ' + tr('¡genial!', 'great!') : '好 hǎo: ' + tr('bien', 'good'), text: news.level || perfect ? '棒' : '好' }),
      zhWord(cheer[0], cheer[1], null, 'cheer')),
    h('h1', { text: cheer[2] }),
    h('p', { class: 'xp-gain' }, h('b', { text: '+' + fmt(Math.max(0, s.xp || 0)) + ' XP' }),
      s.best >= 3 ? h('span', { title: '连对 lián duì: ' + tr('aciertos seguidos', 'correct in a row') }, ' · ', h('span', { lang: 'zh-Hans', text: '连对' }), ' lián duì ×' + s.best + ' · ' + tr('mejor racha', 'best streak')) : null),
    news.evolved ? h('p', { class: 'evolve-note' }, zhWord('长大了！', 'Zhǎngdà le!', tr('¡Tu ' + g.pet.def.food + ' creció!', 'Your ' + g.pet.def.foodEn + ' grew!')), h('span', { 'aria-hidden': 'true', text: '→' }), zhWord(news.evolved[1], news.evolved[2], stageName(news.evolved))) : null,
    news.unlocked ? h('p', { class: 'evolve-note pet-new' }, mascotEl(g, { pet: news.unlocked.id, stage: 0, mood: 'happy', size: 44, still: true }),
      zhWord('新朋友！', 'Xīn péngyou!', tr('¡Nuevo compañero!', 'New friend!')), zhWord(news.unlocked.zh, news.unlocked.py, tr('un ' + news.unlocked.food, 'a ' + news.unlocked.foodEn)), h('a', { href: '#perfil', text: 'Elegilo en Perfil' })) : null,
    news.medals.length ? h('ul', { class: 'medals new' }, news.medals.map(m => medalEl(m, true))) : null,
    h('div', { class: 'tiles' },
      h('div', { class: 'tile' }, h('b', { text: fmt(s.done) }), h('span', { text: plural(s.done, 'ficha repasada', 'fichas repasadas') })),
      h('div', { class: 'tile' }, h('b', { text: fmt(s.again) }), h('span', { text: plural(s.again, 'repetición', 'repeticiones') })),
      h('div', { class: 'tile' }, h('b', { text: fmt(st.learned) }), h('span', { text: plural(st.learned, 'ítem aprendido', 'ítems aprendidos') })),
      h('div', { class: 'tile' }, h('b', { text: fmt(run) }), h('span', { text: plural(run, 'día seguido', 'días seguidos') }))),
    h('p', { class: 'muted', text: st.due ? 'Quedan ' + fmt(st.due) + ' para repasar.' : st.nextDue < Infinity ? 'Próximo repaso ' + relDue(st.nextDue) + '.' : '' }),
    h('div', { class: 'session-foot' },
      st.due ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => { startReview(); render(); }, text: 'Seguir repasando' }) : null,
      canLearn ? h('a', { class: 'btn ' + (st.due || !left ? 'btn-ghost' : 'btn-primary'), href: '#aprender', text: left ? 'Aprender más' : 'Aprender ' + BATCH + ' más' }) : null,
      h('a', { class: 'btn btn-ghost', href: '#hoy', text: 'Volver a Hoy' })),
    s.prev && s.prev.undo
      ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: undoGrade }, icon('undo'), 'Deshacer la última nota')
      : null)];
}

// ============ minijuegos: práctica libre con lo que ya aprendiste ============
// No tocan las fichas ni los repasos, así que no dan XP ni cuentan para la racha: son otra
// manera de mirar lo aprendido. Solo se guarda el mejor resultado de cada uno, en este dispositivo.
const LS_GAMES = 'hp1.games';
const GAME_PAIRS = 6;          // parejas por tablero
const GAME_ROUNDS = 5;         // caracteres por partida de Armar
const GAME_TRAY = 6;           // piezas a la vista en Armar
const GAMES = {
  parejas: { zh: '配对', py: 'pèiduì', es: 'Parejas', en: 'Pairs', how: 'Uní cada carácter con su significado.' },
  armar: { zh: '拼字', py: 'pīnzì', es: 'Armar', en: 'Build', how: 'Elegí las piezas que forman el carácter.' },
};
const isSingle = it => [...it.h].length === 1;
function gameBest(id) {
  const all = lsGet(LS_GAMES);
  const b = isObject(all) ? all[id] : null;
  return isObject(b) && Number.isSafeInteger(b.misses) && b.misses >= 0 && Number.isSafeInteger(b.ms) && b.ms >= 0 ? b : null;
}
function saveBest(id, best) {
  const all = lsGet(LS_GAMES);
  lsSet(LS_GAMES, Object.assign(isObject(all) ? all : {}, { [id]: best }));
}
const secs = ms => Math.max(1, Math.round(ms / 1000));
const bestText = b => (b.misses ? b.misses + plural(b.misses, ' error', ' errores') : 'sin errores') + ' · ' + secs(b.ms) + ' s';
// Parejas: fichas aprendidas, cada una con un significado distinto para que no haya dos respuestas válidas.
function pairPool() {
  const seen = new Set();
  return shuffle(learnedItems()).filter(it => {
    const g = shortGloss(it, 1);
    if (!g || seen.has(g)) return false;
    seen.add(g);
    return true;
  });
}
// Armar: caracteres aprendidos que se escriben con 2 a 4 piezas, todas de la lista.
function buildPool() {
  return learnedItems().filter(it => {
    if ((it.kind !== 1 && it.kind !== 3) || !isSingle(it)) return false;
    const leaves = leafList(it);
    return leaves.length >= 2 && leaves.length <= 4 && leaves.every(ch => BY_H.has(ch));
  });
}
function armarRound(s) {
  const it = s.items[s.idx];
  const leaves = leafList(it);
  const free = o => isSingle(o) && o !== it && !leaves.includes(o.h);
  const others = shuffle(learnedItems().filter(free));
  // con pocas fichas aprendidas, las piezas de relleno salen del principio de la lista
  for (const o of ITEMS) { if (others.length >= GAME_TRAY) break; if (free(o) && !others.includes(o)) others.push(o); }
  s.leaves = leaves;
  s.tray = shuffle([...leaves, ...others.slice(0, Math.max(2, GAME_TRAY - leaves.length)).map(o => o.h)]);
  s.picked = new Set();
  s.revealed = false;
}
function startGame(id) {
  if (id === 'parejas') {
    const items = pairPool().slice(0, GAME_PAIRS);
    if (items.length < GAME_PAIRS) return null;
    return { type: 'game', game: id, items, right: shuffle(items.slice()), done: new Set(), pick: null, misses: 0, t0: 0, end: null };
  }
  if (id === 'armar') {
    const items = shuffle(buildPool()).slice(0, GAME_ROUNDS);
    if (items.length < GAME_ROUNDS) return null;
    const s = { type: 'game', game: id, items, idx: 0, misses: 0, t0: 0, end: null };
    armarRound(s);
    return s;
  }
  return null;
}
function gameOver(s) {
  const ms = s.t0 ? Date.now() - s.t0 : 0;
  const best = gameBest(s.game);
  const record = !best || s.misses < best.misses || (s.misses === best.misses && ms < best.ms);
  if (record) saveBest(s.game, { misses: s.misses, ms });
  s.end = { ms, misses: s.misses, record: record && !!best };
  render();
}
function gameNext() {
  const s = session;
  if (!s || s.type !== 'game' || s.game !== 'armar' || !s.revealed || s.end) return;
  if (s.idx + 1 < s.items.length) { s.idx++; armarRound(s); render(); } else gameOver(s);
}
const missText = n => (n ? n + plural(n, ' error', ' errores') : 'Sin errores');
function nope(el) {              // «no»: la ficha tiembla un instante
  el.classList.remove('no');
  void el.offsetWidth;
  el.classList.add('no');
}
function gameHead(s, right, bar) {
  const def = GAMES[s.game];
  return h('div', { class: 'study-top' }, h('div', { class: 'session-head game-head' },
    h('a', { class: 'btn btn-quiet', href: '#hoy' }, icon('back'), 'Salir'),
    zhWord(def.zh, def.py, tr(def.es, def.en), 'game-name'),
    right), bar);
}
function viewParejas(s) {
  const status = h('span', { class: 'step', role: 'status', text: missText(s.misses) });
  const tiles = { l: new Map(), r: new Map() };
  const bar = sessionBar(s, s.done.size, s.items.length, 'Parejas encontradas');
  const paint = () => {
    bar.set(s.done.size);
    for (const side of ['l', 'r']) {
      for (const [it, el] of tiles[side]) {
        const done = s.done.has(it.h);
        el.classList.toggle('on', !!s.pick && s.pick.side === side && s.pick.it === it);
        el.classList.toggle('done', done);
        el.disabled = done;
      }
    }
  };
  const tap = (side, it) => {
    if (s.done.has(it.h) || s.end) return;
    if (!s.t0) s.t0 = Date.now();
    const pick = s.pick;
    if (!pick || pick.side === side) { s.pick = pick && pick.it === it ? null : { side, it }; paint(); return; }
    s.pick = null;
    if (pick.it === it) {
      s.done.add(it.h);
      if (meta.autoAudio) speak(it.h);
      paint();
      if (s.done.size === s.items.length) setTimeout(() => { if (session === s) gameOver(s); }, reducedMotion() ? 0 : 600);
    } else {
      s.misses++;
      status.textContent = missText(s.misses);
      paint();
      nope(tiles[side].get(it));
      nope(tiles[pick.side].get(pick.it));
    }
  };
  const tile = (side, it) => {
    const el = h('button', { type: 'button', class: 'match-tile ' + (side === 'l' ? 'zh' : 'tx'), 'data-h': it.h, onclick: () => tap(side, it) },
      side === 'l'
        ? [h('b', { lang: scriptLang(), text: selectedHanzi(it) }), h('span', { class: 'zw-py', text: it.py })]
        : h('span', { text: shortGloss(it, 1) }));
    tiles[side].set(it, el);
    return el;
  };
  const board = h('div', { class: 'match' }, s.items.map((it, i) => [tile('l', it), tile('r', s.right[i])]));
  paint();
  return [gameHead(s, status, bar), h('section', { class: 'panel game' }, h('p', { class: 'muted small game-how', text: GAMES.parejas.how }), board)];
}
function viewArmar(s) {
  const it = s.items[s.idx];
  const n = s.items.length;
  const status = h('span', { class: 'step', role: 'status' });
  const cell = h('div', { class: 'cell' });
  const sum = h('p', { class: 'build-sum', lang: 'zh-Hans', 'aria-live': 'polite' });
  const hint = h('p', { class: 'muted small build-hint' });
  const next = h('button', { class: 'btn btn-primary', type: 'button', onclick: gameNext }, s.idx + 1 < n ? 'Siguiente' : 'Terminar', keyHint('Enter'));
  const tiles = new Map();
  const bar = sessionBar(s, s.idx + (s.revealed ? 1 : 0), n, 'Caracteres armados');
  const paint = () => {
    bar.set(s.idx + (s.revealed ? 1 : 0));
    status.textContent = (s.idx + 1) + ' de ' + n + (s.misses ? ' · ' + missText(s.misses) : '');
    for (const [ch, el] of tiles) {
      const on = s.picked.has(ch);
      el.classList.toggle('on', on);
      el.style.color = on ? pieceVar(s.leaves.indexOf(ch)) : '';
      el.disabled = on || s.revealed;
    }
    // la cuenta se arma a medida que aparecen las piezas: 女 + 子 = 好
    sum.replaceChildren(...s.leaves.flatMap((ch, i) => [i ? ' + ' : '', s.picked.has(ch) ? h('b', { style: 'color:' + pieceVar(i), text: ch }) : '？']),
      s.revealed ? ' = ' : '', s.revealed ? h('b', { text: it.h }) : '');
    next.disabled = !s.revealed;
    hint.textContent = s.revealed ? s.leaves.map(ch => ch + ' ' + shortGloss(BY_H.get(ch), 1)).join(' · ') : '';
    if (!s.revealed) { cell.replaceChildren(h('span', { class: 'cell-text', text: '？' })); return; }
    cell.replaceChildren(h('span', { class: 'cell-text', lang: 'zh-Hans', text: it.h }));
    strokesFor(it.h).then(d => {
      if (!d || session !== s || s.items[s.idx] !== it) return;
      cell.replaceChildren(glyphSvg(d, i => (d.g[i] >= 0 && d.g[i] < s.leaves.length ? pieceVar(d.g[i]) : 'var(--ink)')));
    });
  };
  const tap = ch => {
    if (s.revealed || s.picked.has(ch)) return;
    if (!s.t0) s.t0 = Date.now();
    if (s.leaves.includes(ch)) {
      s.picked.add(ch);
      if (s.picked.size === s.leaves.length) { s.revealed = true; if (meta.autoAudio) speak(it.h); }
      paint();
      if (s.revealed) next.focus({ preventScroll: true });
    } else {
      s.misses++;
      paint();
      nope(tiles.get(ch));
    }
  };
  const tray = h('div', { class: 'build-tray' }, s.tray.map(ch => {
    const piece = BY_H.get(ch);
    const el = h('button', { type: 'button', class: 'build-tile', lang: 'zh-Hans', 'data-ch': ch, title: piece ? shortGloss(piece, 1) : null, text: ch, onclick: () => tap(ch) });
    tiles.set(ch, el);
    return el;
  }));
  paint();
  return [gameHead(s, status, bar),
    h('section', { class: 'panel game build' },
      h('div', { class: 'build-ask' }, h('p', { class: 'reading', text: it.py }), h('p', { class: 'build-gloss', text: shortGloss(it, 2) })),
      h('div', { class: 'cells one' }, cell), sum, tray, hint),
    h('div', { class: 'session-foot' }, next)];
}
function viewGameEnd(s) {
  const g = gameState();
  const clean = !s.end.misses;
  const cheer = clean ? ['全对！', 'Quán duì!', tr('¡Sin errores!', 'No mistakes!')] : ['完成了！', 'Wánchéng le!', tr('¡Juego terminado!', 'Game complete!')];
  const best = gameBest(s.game);
  const again = () => { session = startGame(s.game); if (session) render(); else location.hash = 'hoy'; };
  return [h('section', { class: 'panel summary' },
    clean || s.end.record ? confetti() : null,
    h('div', { class: 'summary-top' }, mascotEl(g, { mood: 'proud', size: 76 }),
      h('span', { class: 'stamp', lang: 'zh-Hans', 'aria-hidden': 'true', title: clean ? '棒 bàng: ' + tr('¡genial!', 'great!') : '好 hǎo: ' + tr('bien', 'good'), text: clean ? '棒' : '好' }),
      zhWord(cheer[0], cheer[1], null, 'cheer')),
    h('h1', { text: cheer[2] }),
    s.end.record ? h('p', { class: 'evolve-note' }, zhWord('新纪录！', 'Xīn jìlù!', tr('¡Nuevo récord!', 'New record!'))) : null,
    h('div', { class: 'tiles' },
      h('div', { class: 'tile' }, h('b', { text: fmt(secs(s.end.ms)) }), h('span', { text: plural(secs(s.end.ms), 'segundo', 'segundos') })),
      h('div', { class: 'tile' }, h('b', { text: fmt(s.end.misses) }), h('span', { text: plural(s.end.misses, 'error', 'errores') }))),
    best ? h('p', { class: 'muted', text: 'Tu mejor partida: ' + bestText(best) + '.' }) : null,
    h('p', { class: 'muted small', text: 'Los juegos son práctica libre: no cambian tus repasos ni tu racha.' }),
    h('div', { class: 'session-foot' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: again, text: 'Jugar otra vez' }),
      h('a', { class: 'btn btn-ghost', href: '#hoy', text: 'Volver a Hoy' })))];
}
function viewGame() {
  const s = session;
  return s.end ? viewGameEnd(s) : s.game === 'parejas' ? viewParejas(s) : viewArmar(s);
}
// La tarjeta de Hoy: cada juego se abre cuando ya hay con qué jugar.
function gamesCard(learned) {
  const buildable = buildPool().length;
  const tile = (id, ready, need) => {
    const def = GAMES[id];
    const best = gameBest(id);
    const body = [zhWord(def.zh, def.py, tr(def.es, def.en)), h('span', { class: 'game-info' }, h('span', { class: 'game-how', text: def.how }),
      h('span', { class: 'muted small', text: ready ? (best ? 'Mejor: ' + bestText(best) : 'Todavía sin jugar') : need }))];
    return ready ? h('a', { class: 'game-tile', href: '#jugar-' + id }, body) : h('div', { class: 'game-tile off' }, body);
  };
  return h('section', { class: 'path games' },
    h('h2', { text: 'Jugar' }),
    h('p', { class: 'muted small', text: 'Práctica libre con lo que ya aprendiste. No cambia tus repasos ni tu racha.' }),
    h('div', { class: 'game-tiles' },
      tile('parejas', learned >= GAME_PAIRS, 'Aprendé ' + GAME_PAIRS + ' fichas para jugar.'),
      tile('armar', buildable >= GAME_ROUNDS, 'Aprendé ' + GAME_ROUNDS + ' caracteres con piezas para jugar.')));
}

// ============ vista: Lista ============
function stateOf(it) {
  const c = cards[it.h];
  if (!c || c[4] < 0) return ['', 'Sin aprender'];
  return c[4] === 0 ? ['learning', 'Recién visto'] : ['known', 'Aprendido'];
}
function rowFor(it) {
  const [cls, label] = stateOf(it);
  return h('li', {}, h('button', { class: 'row', type: 'button', 'data-i': it.i, onclick: () => openDetail(it) },
    h('span', { class: 'row-pos', text: fmt(it.i + 1) }),
    h('span', { class: 'row-writing' }, h('span', { class: 'row-h', lang: scriptLang(), text: selectedHanzi(it) }), alternateHanzi(it)),
    h('span', { class: 'row-main' }, h('span', { class: 'row-py' }, it.py, isFav(it.h) ? h('span', { class: 'row-star', 'aria-label': 'favorito', text: ' ★' }) : null), h('span', { class: 'row-gloss', text: shortGloss(it, 3) })),
    h('span', { class: 'badge' + (it.level ? ' lv' : ''), text: it.level ? D.bands[it.level - 1] : it.kind === 0 ? 'Pieza' : 'Extra' }),
    h('span', { class: 'dot ' + cls, title: label })));
}
function viewLista() {
  const opt = (value, text) => h('option', { value, text });
  const bandSel = h('select', { id: 'f-band' }, opt('0', 'Todas'), D.bands.map((b, i) => opt(String(i + 1), b)));
  const kindSel = h('select', { id: 'f-kind' }, opt('all', 'Todo'), opt('p', 'Piezas'), opt('c', 'Caracteres'), opt('w', 'Palabras'));
  const stSel = h('select', { id: 'f-state' }, opt('all', 'Todo'), opt('new', 'Sin aprender'), opt('seen', 'Aprendido'), opt('fav', 'Favoritos'));
  const search = h('input', { id: 'f-q', type: 'search', placeholder: '好, hao, hao3, bueno…', autocomplete: 'off', spellcheck: 'false' });
  bandSel.value = String(listState.band);
  kindSel.value = listState.kind;
  stSel.value = listState.st;
  search.value = listState.q;

  const rows = h('ol', { class: 'rows' });
  const count = h('p', { class: 'muted small', role: 'status' });
  const empty = h('p', { class: 'empty', hidden: true, text: 'Nada coincide con esa búsqueda. Probá con el carácter, el pinyin (sin tonos o con número: hao3) o el significado.' });
  const sentinel = h('div', { 'aria-hidden': 'true' });
  let matches = [];
  let shown = 0;

  function more() {
    const frag = document.createDocumentFragment();
    const end = Math.min(matches.length, shown + 80);
    for (; shown < end; shown++) frag.append(rowFor(ITEMS[matches[shown]]));
    rows.append(frag);
  }
  function refresh() {
    listState.q = search.value;
    const query = searchQuery(listState.q);
    const q = query.q;
    const tiers = [[], [], [], [], []];
    matches = [];
    for (const it of ITEMS) {
      if (listState.band && it.band !== listState.band) continue;
      if (listState.kind === 'p' && it.kind !== 0) continue;
      if (listState.kind === 'c' && it.kind !== 1 && it.kind !== 3) continue;
      if (listState.kind === 'w' && it.kind !== 2 && it.kind !== 3) continue;
      if (listState.st === 'fav') { if (!isFav(it.h)) continue; }
      else if (listState.st !== 'all' && (listState.st === 'new') !== unseen(it)) continue;
      if (q) {
        const tier = searchTier(it, query);
        if (tier >= 0) tiers[tier].push(it.i);
      } else {
        matches.push(it.i);
      }
    }
    if (q) matches = [].concat(...tiers);
    rows.replaceChildren();
    shown = 0;
    more();
    rows.hidden = !matches.length;
    empty.hidden = !!matches.length;
    count.textContent = fmt(matches.length) + plural(matches.length, ' ítem', ' ítems') + (q ? ', primero las coincidencias más directas' : ', en el orden en que se aprenden');
  }
  let timer = 0;
  bandSel.addEventListener('change', () => { listState.band = +bandSel.value; refresh(); });
  kindSel.addEventListener('change', () => { listState.kind = kindSel.value; refresh(); });
  const favBtn = h('button', { class: 'btn btn-chip fav-filter', type: 'button', title: 'Mostrar solo favoritos' }, icon('star'), 'Favoritos');
  const syncFav = () => { const on = listState.st === 'fav'; favBtn.classList.toggle('on', on); favBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  favBtn.addEventListener('click', () => { listState.st = listState.st === 'fav' ? 'all' : 'fav'; stSel.value = listState.st; syncFav(); refresh(); });
  syncFav();
  stSel.addEventListener('change', () => { listState.st = stSel.value; syncFav(); refresh(); });
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { listState.q = search.value; refresh(); }, 140); });

  const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting) && shown < matches.length) more(); }, { rootMargin: '700px' });
  io.observe(sentinel);
  const syncDots = () => {
    if (listState.st !== 'all') { refresh(); return; }
    rows.querySelectorAll('.row').forEach(row => {
      const [cls, label] = stateOf(ITEMS[+row.dataset.i]);
      const dot = row.lastChild;
      dot.className = 'dot ' + cls;
      dot.title = label;
      const it = ITEMS[+row.dataset.i];
      const py = $('.row-py', row);
      py.replaceChildren(it.py);
      if (isFav(it.h)) py.append(h('span', { class: 'row-star', 'aria-label': 'favorito', text: ' ★' }));
    });
  };
  listCtl = { io, refresh, syncDots, dispose: () => { clearTimeout(timer); io.disconnect(); } };
  refresh();

  const field = (label, control, cls) => h('label', { class: 'field' + (cls ? ' ' + cls : '') }, label, control);
  return [
    h('div', { class: 'inline' }, h('a', { class: 'btn btn-chip', href: '#gramatica', text: 'Gramática y sonidos' }),
      window.HP_FRASES ? h('a', { class: 'btn btn-chip', href: '#frases', text: 'Frases y refranes' }) : null),
    h('div', { class: 'filters' }, field('Etapa', bandSel), field('Tipo', kindSel), field('Estado', stSel), field('Buscar', search, 'search')),
    h('div', { class: 'list-bar' }, count, favBtn), rows, empty, sentinel,
  ];
}

// ============ vista: Ajustes ============
function viewAjustes() {
  const opt = (value, text) => h('option', { value: String(value), text });
  const esCount = Object.keys(ES).length;

  const lang = h('select', { id: 'set-lang' }, opt('es', 'Español, con inglés donde falte'), opt('en', 'Inglés'));
  lang.value = meta.lang;
  lang.addEventListener('change', () => { meta.lang = lang.value; touchMeta(); });

  const script = h('select', { id: 'set-script' }, opt('simplified', 'Simplificado'), opt('traditional', 'Tradicional'));
  script.value = meta.script;
  script.addEventListener('change', () => { meta.script = script.value; touchMeta(); });

  const perDay = h('select', { id: 'set-new' }, [5, 10, 15, 20, 30, 50].map(n => opt(n, n + ' por día')));
  perDay.value = String(meta.newPerDay);
  perDay.addEventListener('change', () => { meta.newPerDay = +perDay.value; touchMeta(); });

  // voz
  const voiceSel = h('select', { id: 'set-voice' });
  const fillVoices = () => {
    const list = zhVoices();
    voiceSel.replaceChildren(
      ...(recorded.size ? [opt(HUMAN_VOICE, 'Grabada · Yue Tan, una persona (con internet)')] : []),
      ...(list.length ? list.map(v => opt(v.name, v.name.replace(/^(Microsoft|Google) /, '') + (v.localService ? '' : ' (en línea)'))) : [opt('', audio.tts ? 'Voz de la plataforma' : 'No hay voces en chino en este dispositivo')]));
    voiceSel.disabled = voiceSel.options.length < 2;
    voiceSel.value = audio.human ? HUMAN_VOICE : audio.voice ? audio.voice.name : '';
  };
  fillVoices();
  audio.onVoices = fillVoices;
  const rateSel = h('select', { id: 'set-rate' }, RATES.map(([r, label]) => opt(r, label)));
  rateSel.value = String(voicePref().rate);
  const saveVoice = () => {
    audio.human = voiceSel.value === HUMAN_VOICE;
    audio.voice = zhVoices().find(v => v.name === voiceSel.value) || audio.voice;
    audio.rate = +rateSel.value;
    refreshAudioFlag();
    try { localStorage.setItem(LS_VOICE, JSON.stringify({ name: voiceSel.value, rate: audio.rate })); } catch (e) { /* queda para esta visita */ }
  };
  voiceSel.addEventListener('change', saveVoice);
  rateSel.addEventListener('change', saveVoice);
  const tryVoice = h('button', { class: 'btn btn-chip', type: 'button', onclick: () => speak(audio.human ? '学习' : '你好，我是' + PET(meta.pet.on).zh + '。我们一起学习吧！') }, icon('sound'), h('span', { text: 'Probar' }));

  const check = (id, key, label) => {
    const box = h('input', { id, type: 'checkbox' });
    box.checked = !!meta[key];
    box.addEventListener('change', () => { meta[key] = box.checked; touchMeta(); });
    return h('label', { class: 'check' }, box, h('span', { text: label }));
  };

  // punto de partida
  const start = h('select', { id: 'set-start' }, opt(0, 'Elegí un nivel'), D.bands.slice(0, 6).map((b, i) => opt(i + 1, 'Ya sé todo hasta ' + b)));
  const startMsg = h('div', { class: 'inline' });
  start.addEventListener('change', () => {
    const lvl = +start.value;
    startMsg.replaceChildren();
    if (!lvl) return;
    const n = ITEMS.filter(it => it.band <= lvl && unseen(it)).length;
    if (!n) { startMsg.append(h('span', { class: 'muted small', text: 'Esas etapas ya están completas.' })); return; }
    startMsg.append(
      h('span', { class: 'small', text: (n === 1 ? 'Se marca 1 ítem como sabido y vuelve' : 'Se marcan ' + fmt(n) + ' ítems como sabidos y vuelven') + ' a repaso de a poco.' }),
      h('button', { class: 'btn btn-chip', type: 'button', text: 'Marcar ' + fmt(n), onclick: () => {
        const now = Date.now();
        let k = 0;
        for (const it of ITEMS) {
          if (it.band <= lvl && unseen(it)) { setCard(it.h, [60, 5, dayStart(now) + (21 + (k % 70)) * DAY, now, 1, 0]); k++; }
        }
        saveNow();
        startMsg.replaceChildren(h('span', { class: 'status', text: 'Listo: ' + fmt(k) + plural(k, ' ítem marcado.', ' ítems marcados.') }));
        start.value = '0';
      } }));
  });

  // copia de seguridad
  const io = h('textarea', { id: 'set-io', rows: '3', placeholder: 'Pegá acá una copia para importarla', spellcheck: 'false' });
  const ioMsg = h('span', { class: 'small muted' });
  const exportBtn = h('button', { class: 'btn btn-chip', type: 'button', text: 'Copiar mi progreso', onclick: () => {
    const text = JSON.stringify({ app: 'hanzi-por-piezas', v: 1, cards, meta });
    io.value = text;
    const fallback = () => { io.focus(); io.select(); ioMsg.textContent = 'Quedó en el cuadro: copialo desde ahí.'; };
    try { navigator.clipboard.writeText(text).then(() => { ioMsg.textContent = 'Copiado al portapapeles.'; }, fallback); } catch (e) { fallback(); }
  } });
  // Importar combina: queda lo más nuevo de cada ficha, y se suman los días estudiados.
  const importText = text => {
    let data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    if (!isObject(data) || data.app !== 'hanzi-por-piezas' || data.v !== 1 || !isObject(data.cards)) { ioMsg.textContent = 'Eso no parece una copia compatible de Hanzi por piezas.'; return; }
    let n = 0;
    for (const k in data.cards) {
      const r = data.cards[k];
      if (!validRec(r) || !BY_H.has(k)) continue;
      if (!cards[k] || editedAt(r) > editedAt(cards[k])) { setCard(k, r); n++; }
    }
    // Una copia restaura fichas explícitamente; no ejecuta el reinicio del dispositivo de origen.
    if (isObject(data.meta)) { mergeMeta({ ...data.meta, resetAt: meta.resetAt }); touchShared(); }
    const saved = saveNow();
    lang.value = meta.lang; script.value = meta.script; perDay.value = String(meta.newPerDay);
    for (const [id, key] of [['set-pieces', 'pieces'], ['set-write', 'write'], ['set-simple', 'simple'], ['set-audio', 'autoAudio']]) $('#' + id).checked = meta[key];
    ioMsg.textContent = (n ? (n === 1 ? 'Se importó 1 ficha.' : 'Se importaron ' + fmt(n) + ' fichas.') : 'No había fichas más nuevas; se combinaron los ajustes y favoritos.')
      + (saved ? '' : ' No se pudo guardar: descargá una copia antes de cerrar.');
  };
  const importBtn = h('button', { class: 'btn btn-chip', type: 'button', text: 'Importar lo pegado', onclick: () => importText(io.value) });
  const backupJson = () => JSON.stringify({ app: 'hanzi-por-piezas', v: 1, saved: new Date().toISOString(), cards, meta });
  const downloadBtn = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => {
    const url = URL.createObjectURL(new Blob([backupJson()], { type: 'application/json' }));
    const a = h('a', { href: url, download: 'hanzi-por-piezas-' + dayKey() + '.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    ioMsg.textContent = 'Listo: quedó en tus descargas.';
  } }, 'Descargar copia');
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  fileIn.addEventListener('change', () => {
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    f.text().then(importText, () => { ioMsg.textContent = 'No se pudo leer el archivo.'; });
    fileIn.value = '';
  });
  const uploadBtn = h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => fileIn.click() }, 'Cargar copia');

  // reinicio
  const resetBox = dangerButton('Reiniciar progreso', {
    title: '¿Reiniciar todo tu progreso?',
    text: 'Se borran todas tus fichas, tu racha, tus medallas y tus compañeros, en este navegador' + (sync.col ? ' y en tu cuenta' : '') + '. No se puede deshacer.',
    extra: () => h('p', { class: 'small' }, 'Si querés guardarlo, ',
      h('button', { class: 'linkish', type: 'button', text: 'descargá una copia', onclick: () => downloadBtn.click() }), ' antes.'),
    yes: 'Sí, borrar todo', busy: 'Borrando…',
    run: async () => {
      cards = {};
      meta.resetAt = Date.now();
      meta.newToday = 0;
      meta.days = [];
      meta.pet = defaultMeta().pet;
      session = null;
      saveNow();
      await resetRemote();
      touchMeta();
      render();
    },
  });

  // sin conexión
  const offMsg = h('span', { class: 'small muted', role: 'status' });
  const offBtn = h('button', { class: 'btn btn-chip', type: 'button', text: 'Guardar todos los trazos', onclick: async () => {
    if (!navigator.serviceWorker.controller) { offMsg.textContent = 'Recargá la página una vez y probá de nuevo.'; return; }
    const urls = allShardUrls();
    let done = 0;
    let failed = 0;
    offBtn.disabled = true;
    const next = async () => {
      while (urls.length) {
        const url = urls.pop();
        try { const r = await fetch(url); if (!r.ok) failed++; } catch (e) { failed++; }
        offMsg.textContent = 'Guardando trazos: ' + (++done) + ' archivos…';
      }
    };
    await Promise.all([next(), next(), next(), next()]);
    offBtn.disabled = false;
    offMsg.textContent = failed ? 'Faltaron ' + failed + plural(failed, ' archivo', ' archivos') + '. Revisá la conexión y probá de nuevo.' : 'Listo: ya están todos los trazos para estudiar sin conexión.';
  } });

  const field = (label, control) => h('label', { class: 'field' }, label, control);
  const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener', text });
  return [settingsLayout(
    h('section', { class: 'card' },
      h('h2', { text: 'Estudio' }),
      field('Idioma de los significados', lang),
      h('p', { text: 'Hay traducción al español para ' + fmt(esCount) + ' de ' + fmt(ITEMS.length) + ' ítems. Los que faltan se muestran en inglés, marcados con EN.' }),
      field('Forma de escritura', script),
      field('Ítems nuevos', perDay),
      check('set-pieces', 'pieces', 'Repasar también las piezas'),
      check('set-write', 'write', 'Repasar los caracteres escribiéndolos de memoria'),
      check('set-simple', 'simple', 'Tarjetas simples: mientras estudiás, solo lo esencial (carácter, lectura, significado y piezas)'),
      check('set-audio', 'autoAudio', 'Pronunciar solo cada ficha: al aprenderla y al ver la respuesta'),
      h('div', { class: 'voice-row' }, field('Voz', voiceSel), field('Velocidad', rateSel), tryVoice),
      h('p', { class: 'small muted' }, '«Grabada» usa grabaciones de una persona (Yue Tan, audio-cmn, CC BY-SA) para ' + fmt(recorded.size) + ' palabras y caracteres; las demás y las oraciones van con la voz del dispositivo. Las otras voces las trae tu navegador; en Edge hay voces naturales (Xiaoxiao, Yunxi…). Para sumar voces de mandarín en Windows, Mac, iPhone o Android: ',
        link('https://github.com/mauroemartinez/hanzi-por-piezas/blob/main/docs/voces.md', 'cómo instalarlas'), '. La elegida se guarda solo en este dispositivo.')),
    h('section', { class: 'card' },
      h('h2', { text: 'Punto de partida' }),
      h('p', { text: 'Si ya estudiaste chino, salteá las etapas que conocés. Lo salteado igual vuelve a repaso, repartido en las próximas semanas.' }),
      field('Nivel que ya sabés', start), startMsg),
    h('section', { class: 'card' },
      h('h2', { text: 'Guardar tu progreso' }),
      h('p', { class: 'status', 'data-sync': '1', text: SYNC_TEXT[sync.state] }),
      accountBox(),
      h('p', { text: 'Se guarda solo, cada vez que estudiás. Para pasarlo a otro dispositivo o navegador, descargá una copia y cargala allá: se combina con lo que haya, sin borrar nada.' }),
      h('div', { class: 'inline' }, downloadBtn, uploadBtn, fileIn),
      h('details', { class: 'more-io' }, h('summary', { text: 'Copiar y pegar como texto' }),
        h('div', { class: 'inline' }, exportBtn, importBtn),
        field('Copia de seguridad', io)),
      h('p', { class: 'small muted', role: 'status' }, ioMsg),
      resetBox),
    offline.ok ? h('section', { class: 'card', id: 'offline-card' },
      h('h2', { text: 'Sin conexión' }),
      h('p', { text: 'La app queda guardada en este dispositivo: podés abrirla y estudiar sin internet. Los trazos se guardan a medida que los ves; si querés tenerlos todos de una (unos ' + (meta.script === 'traditional' ? 13 : 8) + ' MB), guardalos ahora.' }),
      h('div', { class: 'inline' }, offBtn, offMsg),
      h('p', { class: 'small muted', text: 'También podés instalarla como una app: en el menú del navegador, «Instalar» o «Agregar a pantalla de inicio». Sin conexión no suenan las sílabas grabadas ni se sincroniza la cuenta.' })) : null,
    h('section', { class: 'card' },
      h('h2', { text: 'Ayudanos a mejorar' }),
      h('p', { text: 'Si encontrás una traducción, un trazo o algo que no funciona, contanos. Desde cada ficha podés incluir sus datos en el reporte.' }),
      reportLink()),
    h('section', { class: 'card' },
      h('h2', { text: 'Datos y licencias' }),
      h('ul', { class: 'credits' },
        h('li', {}, 'Vocabulario y niveles HSK 3.0 (temario 2026): ', link('https://github.com/drkameleon/complete-hsk-vocabulary', 'complete-hsk-vocabulary'), ', licencia MIT.'),
        h('li', {}, 'Definiciones en inglés: ', link('https://cc-cedict.org/', 'CC-CEDICT'), ', CC BY-SA 4.0.'),
        h('li', {}, 'Piezas, etimología y trazos: ', link('https://github.com/skishore/makemeahanzi', 'Make Me a Hanzi'), ' (LGPL para el diccionario; Arphic Public License para los trazos).'),
        h('li', {}, 'Animación y práctica de trazos: ', link('https://hanziwriter.org/', 'Hanzi Writer'), ', licencia MIT.'),
        h('li', {}, 'Repaso espaciado: algoritmo ', link('https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm', 'FSRS-4.5'), '.'),
        h('li', {}, 'Orden por piezas y código: ', link('https://github.com/mauroemartinez', 'github.com/mauroemartinez'), '. Lista generada el ' + D.built + '.'))))];
}

// ============ vista: Reglas ============
// Todo lo que hace la app, explicado. Los números salen de las mismas constantes del juego.
function viewReglas() {
  const card = ([zh, py, es, en], ...kids) => h('details', { class: 'card rule', name: 'reglas' },
    h('summary', {}, zhWord(zh, py, tr(es, en), 'rule-name')), h('div', { class: 'rule-body' }, ...kids));
  const p = text => h('p', { text });
  const list = items => h('ul', { class: 'rule-list' }, items.map(x => h('li', {}, ...(Array.isArray(x) ? x : [x]))));
  const b = text => h('b', { text });
  const k = text => h('kbd', { class: 'kbd-inline', text });
  const lv = [2, 3, 5, 10].map(n => 'nivel ' + n + ': ' + fmt(levelFloor(n)) + ' XP');
  return [h('div', { class: 'rules-head' },
      h('h1', { text: 'Reglas' }),
      p('Cómo funciona todo: el orden de estudio, los repasos, el juego y cómo se guarda tu progreso.'),
      h('a', { href: '#gramatica', text: 'Gramática, pinyin y cambios de tono' })),
    h('div', { class: 'rules' },
      card(['方法', 'fāngfǎ', 'El método', 'Method'],
        p('Ninguna palabra aparece antes que sus caracteres, y ningún carácter antes que las piezas con las que se escribe. Dentro de cada nivel HSK, lo más frecuente va primero.'),
        list([
          [b('Piezas: '), 'componentes que se repiten en varios caracteres (亻, 氵, 口…). Cada pieza tiene un color, y ese color se ve en el carácter que la usa.'],
          [b('Caracteres y palabras: '), 'llegan en cuanto tenés todo lo necesario para armarlos.'],
          [b('Etapas: '), 'HSK 1 a 7-9, más «Extra» con palabras de listas anteriores. Un carácter puede aparecer antes que su nivel si una palabra temprana lo necesita.'],
        ])),
      card(['学习', 'xuéxí', 'Aprender', 'Learning'],
        list([
          'Se aprende de a 5 fichas. Cada ficha nueva se pronuncia sola (las piezas no tienen sonido propio).',
          [b('Siguiente: '), 'la ficha pasa a tus repasos. Cuenta para el límite de nuevos por día (se cambia en Ajustes).'],
          [b('Ya lo sabía: '), 'la ficha se marca como sabida y vuelve más adelante; no cuenta como nueva y entra otra en su lugar.'],
          [b('Volver: '), 'regresa a la ficha anterior y deshace lo que elegiste.'],
          'Al terminar el lote, hay un primer repaso de lo nuevo.',
        ])),
      card(['简体和繁体', 'jiǎntǐ hé fántǐ', 'Simplificado y tradicional', 'Simplified and traditional'],
        p('En Ajustes, elegí la forma de escritura que querés ver primero. Si una ficha tiene dos formas, vas a ver la otra al lado de la lectura o debajo del hanzi en Lista. Podés buscar por cualquiera de las dos.'),
        p('Los trazos y la práctica siguen la forma elegida. En los caracteres que cambian, las piezas de color y la pista de origen se ven en la forma simplificada. Si faltan los trazos, vas a ver el carácter como texto y vas a repasarlo por reconocimiento. El progreso y los favoritos son los mismos en las dos formas.')),
      card(['复习', 'fùxí', 'Repasar', 'Review'],
        p('El repaso espaciado (algoritmo FSRS-4.5) calcula cuándo estás por olvidar cada ficha y te la muestra justo antes. Primero salen las más atrasadas; dentro del mismo día, mezcladas, y nunca pegadas a las piezas con las que se arman.'),
        list([
          [b('Otra vez: '), 'no te acordabas. Vuelve en unos minutos, dentro de la misma sesión, y la ficha suma un fallo.'],
          [b('Difícil: '), 'te acordaste con esfuerzo. Vuelve antes de lo normal.'],
          [b('Bien: '), 'te acordaste. El intervalo crece.'],
          [b('Fácil: '), 'salió sin pensar. El intervalo crece más.'],
          'Cada botón muestra cuándo vuelve la ficha si lo elegís.',
          [b('Volver: '), 'deshace la última nota, también desde el resumen final.'],
          [b('Escribir de memoria: '), 'si lo activás en Ajustes, los caracteres se repasan dibujándolos. Según tus errores, se sugiere una nota. Si te trabás, «Ver próximo trazo» muestra un instante el trazo que sigue (lo escribís igual); cada ayuda cuenta como un error.'],
        ])),
      card(['手势和按键', 'shǒushì hé ànjiàn', 'Gestos y teclas', 'Gestures and keys'],
        list([
          'Deslizá la ficha: en el repaso, a la derecha es Bien y a la izquierda Otra vez; al aprender, derecha es Siguiente e izquierda Ya lo sabía.',
          'Tocá el frente de la ficha para ver la respuesta.',
          [k('Espacio'), ' muestra la respuesta · ', k('1'), ' a ', k('4'), ' califican · ', k('Enter'), ' sigue al aprender · ', k('Z'), ' vuelve · ', k('F'), ' marca favorito · ', k('H'), ' muestra el próximo trazo al escribir'],
          [b('Simple: '), 'el botón de arriba reduce la ficha a lo esencial; tocalo de nuevo para verla completa.'],
        ])),
      card(['经验和等级', 'jīngyàn hé děngjí', 'XP y niveles', 'XP and levels'],
        list([
          'Cada ficha aprendida da 10 XP, y cada repaso suma 5 XP más (hasta 12 repasos por ficha).',
          'Tu XP sale de tus fichas: no se pierde ni se puede inflar.',
          'Cada nivel pide 60 XP más que el anterior: ' + lv.join(' · ') + '.',
        ])),
      card(['每日目标', 'měirì mùbiāo', 'Meta del día', 'Daily goal'],
        list([
          'Cuenta las fichas que tocaste hoy: aprendidas o repasadas.',
          'La meta es el doble de tus nuevos por día (con 15 nuevos, son 30 fichas).',
          'El día de estudio cambia a las 4 de la mañana: si estudiás a la 1, cuenta para el día anterior.',
        ])),
      card(['连续学习', 'liánxù xuéxí', 'Racha y días de descanso', 'Streak and rest days'],
        list([
          [b('Racha 火: '), 'días seguidos en los que estudiaste algo. Hoy todavía no la corta: tenés hasta las 4 de la mañana.'],
          [b('Días de descanso 护: '), 'por cada ' + FREEZE_EVERY + ' días seguidos de estudio ganás 1, y podés juntar hasta ' + FREEZE_MAX + '.'],
          'Si un día no estudiás, se gasta un día de descanso solo y la racha sigue. Ese día no suma, pero tampoco la corta.',
          'Si no te quedan días de descanso, la racha vuelve a cero, y también los descansos.',
          [b('Fines de semana libres 休: '), 'un sábado o domingo sin estudiar no corta la racha ni gasta descanso (tampoco suma). Si estudiás, cuenta como cualquier día.'],
          'En Perfil hay un calendario del mes: 火 marca los días que estudiaste, 冰 los que cubrió un día de descanso y 休 los fines de semana libres.',
          'Cuando se usa uno, «Hoy» te avisa.',
        ])),
      card(['伙伴', 'huǒbàn', 'Tus compañeros', 'Your companions'],
        list([
          [b('Empezás con ' + PETS[0].zh + ' ' + PETS[0].py + ', un dumpling: '), 'crece con lo que estudiás. ' + PETS[0].stages.map(([lv, zh, py, name]) => zh + ' ' + py + ' (' + name.toLowerCase() + ', nivel ' + lv + ')').join(', ') + '.'],
          [b('Cuando llega a su última forma, se suma otro: '), PETS.slice(1).map(p => p.zh + ' ' + p.py + ' (' + p.food + ')').join(', después ') + '. Cada uno tiene sus cinco formas.'],
          'En Perfil elegís con quién estudiar. Solo crece el que está con vos y cada uno guarda su nivel.',
          [b('Cambia de humor: '), 'tiene sueño si hoy no estudiaste, está contento cuando ya estudiaste y se pone orgulloso cuando cumplís la meta del día.'],
          'Tocalo y te dice una frase en chino, con pinyin y traducción.',
        ])),
      card(['奖章', 'jiǎngzhāng', 'Medallas', 'Medals'],
        h('ul', { class: 'medals rule-medals' }, MEDALS.map(m => h('li', { class: 'medal on' },
          h('span', { class: 'medal-h', lang: 'zh-Hans', text: m[0] }),
          h('span', { class: 'medal-py', text: m[4] }),
          h('span', { class: 'medal-t' }, h('b', { text: medalName(m) }), h('br'), medalHow(m))))),
        p('Se ganan solas: dependen de tu progreso. Las de racha, favoritos, meta del día y memoria de hierro siguen lo que tenés hoy; las demás no se pierden.')),
      card(['游戏', 'yóuxì', 'Juegos', 'Games'],
        list([
          [b('配对 Parejas: '), 'uní ' + GAME_PAIRS + ' caracteres o palabras con su significado. Al acertar, aparece el pinyin.'],
          [b('拼字 Armar: '), 'ves la lectura y el significado, y elegís las piezas que forman el carácter. Son ' + GAME_ROUNDS + ' por partida.'],
          'Se juega con lo que ya aprendiste. Son práctica libre: no dan XP, no cambian tus repasos y no cuentan para la racha.',
          'Se guarda tu mejor partida de cada juego (menos errores y, si empatan, menos tiempo), solo en este dispositivo.',
        ])),
      card(['收藏', 'shōucáng', 'Favoritos y repasos especiales', 'Favorites and special reviews'],
        list([
          'La estrella ☆ de cada ficha la marca como favorita.',
          [b('Repasar favoritos: '), 'en «Hoy», repasa solo tus favoritos ya aprendidos, cuando quieras.'],
          [b('Repasar difíciles: '), 'las fichas que más fallaste o que más te cuestan, hasta 30.'],
          'En Lista, el filtro «Favoritos» las muestra todas.',
        ])),
      card(['搜索', 'sōusuǒ', 'Buscar', 'Search'],
        list([
          'Por carácter (好), por significado en español o inglés (bueno) o por pinyin.',
          'Pinyin sin tonos (hao) o con el tono en número (hao3, zai4jian4). La v reemplaza a la ü (nv = nǚ).',
        ])),
      card(['进度', 'jìndù', 'Tu progreso', 'Your progress'],
        list([
          'Se guarda solo en este navegador cada vez que estudiás, y se puede tener la página abierta en varias pestañas.',
          'Para pasarlo a otro dispositivo: Ajustes → Descargar copia, y allá Cargar copia. Se combina con lo que haya: queda lo más nuevo de cada ficha.',
          'Si borrás los datos del navegador, se pierde: conviene descargar una copia de vez en cuando.',
        ])))];
}

// ============ detalle ============
const dlgStack = [];
function reportLink(it) {
  const subject = 'Hanzi por piezas · ' + (it ? it.h + ' · ' + it.py : 'Reportar un error');
  const body = (it ? 'Ficha: ' + it.h + '\nPinyin: ' + it.py + '\nSignificado: ' + shortGloss(it, 4) + '\n' : '')
    + '\n¿Qué pasó?\n\n¿Qué debería pasar?\n\n';
  return h('a', { class: 'btn btn-quiet report-link', href: 'mailto:mauro@globalaize.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body), text: 'Reportar un error' });
}
// Ajustes en dos columnas fijas, con la misma separación entre todas las tarjetas. La última de
// cada columna se estira para que las dos terminen a la misma altura y la tarjeta de abajo
// quede a la distancia de siempre. En el celu es una sola columna, en el orden de siempre.
function settingsLayout(...cards) {
  const [estudio, partida, guardar, ...rest] = cards.filter(Boolean);
  const datos = rest.pop();
  return h('div', { class: 'settings settings-cols' },
    h('div', { class: 'settings-col' }, estudio, partida),
    h('div', { class: 'settings-col' }, guardar, ...rest),
    datos);
}
function detailContent(it) {
  const c = cards[it.h];
  const seen = c && c[4] >= 0;
  const text = !seen ? 'Todavía no lo aprendiste.' : c[4] === 0 ? 'Recién visto: falta el primer repaso.' : 'Próximo repaso ' + relDue(c[2]) + '.';
  const action = h('div', { class: 'inline' });
  const redraw = () => showDetail(it);
  if (!seen) {
    action.append(h('button', { class: 'btn btn-chip', type: 'button', text: 'Ya lo sé', onclick: () => { setCard(it.h, knownRec(Date.now())); redraw(); } }));
  } else {
    const forget = h('button', { class: 'btn btn-chip', type: 'button', text: 'Olvidar', onclick: () => {
      if (forget.dataset.armed) { setCard(it.h, [0, 0, 0, Date.now(), -1, 0]); redraw(); return; }
      forget.dataset.armed = '1';
      forget.classList.add('btn-danger');
      forget.textContent = 'Confirmar: volver a aprenderlo';
    } });
    action.append(forget);
  }
  return [itemPanel(it, { full: true, inDialog: true }), h('div', { class: 'state-line' }, h('span', { text: text }), action), detailExamples(it), reportLink(it)].filter(Boolean);
}
function showDetail(it) {
  dialogStages.forEach(s => s.stop());
  dialogStages.length = 0;
  dlg._item = it;
  $('#detail-title').replaceChildren(h('span', { lang: scriptLang(), text: selectedHanzi(it) }), ' · ' + KIND[it.kind]);
  $('#detail-back').hidden = !dlgStack.length;
  const body = $('#detail-body');
  body.replaceChildren(...detailContent(it));
  body.scrollTop = 0;
}
function openDetail(it) {
  if (!it) return;
  if (dlg.open) { if (dlg._item && dlg._item !== it) dlgStack.push(dlg._item); }
  else dlgStack.length = 0;
  showDetail(it);
  if (!dlg.open) dlg.showModal();
}
$('#detail-close').addEventListener('click', () => dlg.close());
$('#detail-back').addEventListener('click', () => { const prev = dlgStack.pop(); if (prev) showDetail(prev); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => {
  dialogStages.forEach(s => s.stop());
  dialogStages.length = 0;
  $('#detail-body').replaceChildren();
  if (session) return;
  if (current === 'lista' && listCtl) listCtl.syncDots(); else if (current === 'hoy' || current === 'frases') render(true);
});

// ============ ruteo y arranque ============
function render(keepScroll) {
  liveStages.forEach(s => s.stop());
  liveStages.length = 0;
  if (listCtl) { listCtl.dispose(); listCtl = null; }
  const tab = current === 'gramatica' || current === 'frases' ? 'lista' : ['lista', 'ajustes', 'reglas', 'perfil'].includes(current) ? current : 'hoy';
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  // la vista decide el ancho y, en el celu, si se ve la barra de pestañas
  document.body.dataset.view = tab !== 'hoy' ? tab : session ? 'estudio' : 'hoy';
  let nodes;
  if (current === 'lista') nodes = viewLista();
  else if (current === 'ajustes') nodes = viewAjustes();
  else if (current === 'reglas') nodes = viewReglas();
  else if (current === 'perfil') nodes = viewPerfil();
  else if (current === 'gramatica') nodes = viewGramatica();
  else if (current === 'frases') nodes = viewFrases();
  else if (session && session.type === 'learn') nodes = viewLearn();
  else if (session && session.type === 'review') nodes = viewReview();
  else if (session && session.type === 'summary') nodes = viewSummary();
  else if (session && session.type === 'game') nodes = viewGame();
  else nodes = viewHoy();
  APP.replaceChildren(...nodes.filter(Boolean));
  if (!keepScroll) window.scrollTo(0, 0);
}
function route() {
  syllablePlayer?.pause();
  const name = (location.hash || '#hoy').slice(1) || 'hoy';
  if (dlg.open) dlg.close();
  if (name === 'aprender') {
    if (!session || session.type !== 'learn') startLearn();
  } else if (name === 'repasar') {
    if (!session || (session.type !== 'review' && session.type !== 'summary')) startReview();
  } else if (name === 'repasar-favoritos' || name === 'repasar-dificiles') {
    if (!session || (session.type !== 'review' && session.type !== 'summary')) {
      const fav = name === 'repasar-favoritos';
      const items = fav ? shuffle(favItems()) : hardItems();
      session = items.length ? newReview(items, false, fav ? 'Favoritos' : 'Difíciles') : null;
    }
  } else if (name.startsWith('jugar-')) {
    const id = name.slice(6);
    if (!session || session.type !== 'game' || session.game !== id) session = startGame(id);
  } else {
    session = null;
  }
  if ((name === 'aprender' || name.startsWith('repasar') || name.startsWith('jugar-')) && !session) { location.replace('#hoy'); return; }
  current = name.startsWith('repasar') ? 'repasar' : name.startsWith('jugar-') ? 'jugar' : ['lista', 'ajustes', 'reglas', 'perfil', 'gramatica', 'frases', 'aprender'].includes(name) ? name : 'hoy';
  render();
}
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || dlg.open || !session) return;
  const tag = e.target && e.target.tagName;
  if (tag && /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
  if (e.key === 'z' || e.key === 'Z') {              // deshacer la última nota, con o sin Ctrl
    const s = session.type === 'summary' ? session.prev : session;
    if (s && s.type === 'review' && s.undo) { e.preventDefault(); undoGrade(); }
    else if (session.type === 'learn') { e.preventDefault(); learnBack(); }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.repeat) return;
  if (tag && /^(BUTTON|A)$/.test(tag) && (e.key === 'Enter' || e.key === ' ')) return;   // Enter y espacio son del botón enfocado
  if (session.type === 'game') { if (e.key === 'Enter' && session.revealed) { e.preventDefault(); gameNext(); } return; }
  if ((e.key === 'f' || e.key === 'F') && (session.type === 'learn' || (session.type === 'review' && session.revealed))) {
    const star = document.querySelector('main .star');
    if (star) { e.preventDefault(); star.click(); }
    return;
  }
  if (session.type === 'learn' && e.key === 'Enter') { e.preventDefault(); learnStep(false); }
  else if (session.type === 'review' && !session.revealed && (e.key === ' ' || e.key === 'Enter') && !canWrite(session.queue[0])) { e.preventDefault(); reveal(); }
  else if (session.type === 'review' && !session.revealed && (e.key === 'h' || e.key === 'H') && canWrite(session.queue[0]) && session.hint) { e.preventDefault(); session.hint(); }
  else if (session.type === 'review' && session.revealed && e.key >= '1' && e.key <= '4') { e.preventDefault(); gradeCurrent(+e.key); }
});
window.addEventListener('pagehide', savePending);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { savePending(); sync.hiddenAt = Date.now(); if (sync.col) flush(); return; }
  adoptStored();
  if (sync.col && (!sync.ready || (sync.hiddenAt && Date.now() - sync.hiddenAt > 300000))) { sync.retries = 0; pull(); }
});
window.addEventListener('online', () => { if (sync.col) { sync.retries = 0; pull(); } });
let adoptTimer = 0;
window.addEventListener('storage', e => {
  if (e.key !== LS_CARDS && e.key !== LS_META) return;
  clearTimeout(adoptTimer);                        // la otra pestaña escribe fichas y ajustes seguidos
  adoptTimer = setTimeout(adoptStored, 150);
});

function upgradeHero() {
  const text = HERO.querySelector('.hero-text');
  if (text && !HERO.querySelector('.hero-mascot')) {
    text.append(h('div', { class: 'hero-mascot' }, mascotEl(null, { stage: 0, mood: 'happy', size: 64 }),
      h('p', {}, h('b', { lang: 'zh-Hans', text: '你好！' }), ' nǐ hǎo · Soy ', h('b', { lang: 'zh-Hans', text: PETS[0].zh }), ' ' + PETS[0].py + ', una bolita de masa. Si estudiás conmigo, me voy convirtiendo en dumpling.')));
  }
  HERO.querySelectorAll('.cell[data-ch]').forEach(cell => {
    const ch = cell.dataset.ch;
    strokesFor(ch).then(d => {
      if (!d) return;
      const it = BY_H.get(ch);
      const leaves = it ? leafList(it) : [];
      const color = cell.dataset.pieces
        ? i => (d.g[i] >= 0 && d.g[i] < leaves.length ? pieceVar(d.g[i]) : 'var(--ink)')
        : () => pieceVar(+cell.dataset.color);
      cell.replaceChildren(glyphSvg(d, color));
    });
  });
}
// Copia para estudiar sin conexión (sw.js). Solo en la página publicada, que es la que trae el manifest.
const offline = { ok: false };
function initOffline() {
  try {
    if (!('serviceWorker' in navigator) || !document.querySelector('link[rel="manifest"]')) return;
    navigator.serviceWorker.register('sw.js').then(() => { offline.ok = true; }, () => {});
  } catch (e) { /* sin copia sin conexión */ }
}
async function boot() {
  const esWait = loadGlobal('es.js', 'HP_ES').catch(() => null);
  try {
    D = await loadGlobal('data.js', 'HP_DATA');
  } catch (e) {
    $('#boot-msg').textContent = 'No se pudo cargar la lista. Revisá la conexión y recargá la página.';
    return;
  }
  // es.js trae { g: glosas, e: pistas de etimología }; hasta la v1 era solo el mapa de glosas.
  const es = await esWait;
  if (es && es.g && typeof es.g === 'object') { ES = es.g; ES_E = es.e || {}; }
  else if (es) ES = es;
  decode();
  loadLocal();
  rollDay();
  initAudio();
  initOffline();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* sin API */ }
  upgradeHero();
  window.HP = { items: ITEMS, cards: () => cards, meta: () => meta, session: () => session, schedule, attachSync, sync, render };
  celebrate(gameState());
  window.addEventListener('hashchange', route);
  route();
  initRemote();
  initAccount();
}
boot();
})();
