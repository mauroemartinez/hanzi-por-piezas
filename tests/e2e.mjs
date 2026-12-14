// Pruebas de punta a punta: usa la página como una persona, en un navegador sin ventana.
//   node tests/e2e.mjs
import { start, stop, openPage, BASE, sleep } from './browser.mjs';

const DAY = 86400000;
let fails = 0;
let total = 0;
const ok = (cond, msg, extra) => {
  total++;
  if (!cond) fails++;
  console.log((cond ? '  ok  ' : 'FALLA ') + msg + (!cond && extra !== undefined ? '  → ' + JSON.stringify(extra) : ''));
};
const until = async (fn, want, ms = 6000) => {
  const t0 = Date.now();
  for (;;) { const v = await fn(); if (v === want || Date.now() - t0 > ms) return v; await sleep(100); }
};
const consoleErrors = [];
const desktop = () => openPage({ width: 1100, height: 900, mobile: false, dpr: 1 });
// La racha depende del día de la semana (los fines de semana son libres): estas pruebas
// corren siempre «el viernes 11 de diciembre de 2026 al mediodía», con el reloj andando.
const onFriday = p => p.send('Page.addScriptToEvaluateOnNewDocument', { source:
  `{ const off = new Date(2026, 11, 11, 12).getTime() - Date.now(); const real = Date.now.bind(Date); Date.now = () => real() + off; }` });

// ===================================================================== búsqueda
async function busqueda() {
  console.log('\n# Arranque y búsqueda');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  ok(await p.eval(`document.querySelectorAll('script[src*="hanzi-writer"]').length`) === 1, 'Hanzi Writer se pide una sola vez, desde app.js');
  await p.waitFor(`typeof window.HanziWriter === 'function'`, 15000);
  ok(true, 'Hanzi Writer carga sin frenar el arranque');
  ok(await p.eval(`!document.querySelector('.week')`), 'sin progreso no hay franja de próximos días');

  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('#f-q')`);
  const search = async q => {
    await p.eval(`(() => { const i = document.querySelector('#f-q'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(320);
    return p.eval(`({ n: document.querySelectorAll('.rows .row').length, top: [...document.querySelectorAll('.rows .row')].slice(0, 6).map(r => r.querySelector('.row-h').textContent + ' ' + r.querySelector('.row-py').textContent) })`);
  };
  let r = await search('hao3');
  ok(r.top[0] === '好 hǎo' && r.top.every(t => /hǎo/.test(t)), 'hao3 → 好 hǎo, solo con tercer tono', r.top);
  r = await search('hao4');
  ok(r.top[0] === '号 hào', 'hao4 → 号 hào', r.top);
  r = await search('zai4jian4');
  ok(r.top[0] && r.top[0].startsWith('再见'), 'zai4jian4 → 再见', r.top);
  r = await search('zai4j');
  ok(r.top.some(t => t.startsWith('再见')), 'zai4j (a medio escribir) ya sugiere 再见', r.top);
  r = await search('xie4xie5');
  ok(r.top[0] && r.top[0].startsWith('谢谢'), 'xie4xie5 → 谢谢 (sílaba neutra)', r.top);
  r = await search('xie4xie4');
  ok(!r.top.some(t => t.startsWith('谢谢')), 'xie4xie4 no trae 谢谢', r.top);
  r = await search('ma5');
  ok(r.top[0] === '吗 ma', 'ma5 → 吗', r.top);
  r = await search('nv');
  ok(r.top[0] === '女 nǚ', 'nv → 女 nǚ', r.top);
  r = await search('hao');
  ok(r.top[0] === '好 hǎo' && r.n > 20, 'hao sin tono sigue funcionando', r.top);
  r = await search('bueno');
  ok(r.top.some(t => t.startsWith('好')), 'bueno → 好, por el significado en español', r.top);
  r = await search('好');
  ok(r.top[0] === '好 hǎo', '好 → por el carácter', r.top);
  r = await search('zzzz9');
  ok(r.n === 0, 'sin resultados no muestra filas', r.n);
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== repaso
async function repaso() {
  console.log('\n# Hoy, repaso y deshacer');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  const hanzi = await p.eval(`HP.items.slice(0, 60).map(it => it.h)`);
  await p.storage(`(() => {
    const now = Date.now();
    const d0 = (() => { const d = new Date(now - 4 * 3600000); d.setHours(0, 0, 0, 0); return d.getTime() + 4 * 3600000; })();
    const hz = ${JSON.stringify(hanzi)};
    const cards = {};
    for (let i = 0; i < 30; i++) cards[hz[i]] = [5, 5, d0, now - 3 * ${DAY}, 2, 0];              // vencen hoy
    for (let i = 30; i < 40; i++) cards[hz[i]] = [5, 5, d0 - ${DAY}, now - 4 * ${DAY}, 2, 0];    // vencieron ayer
    let k = 40;
    [3, 0, 5, 0, 0, 1, 2].forEach((n, day) => { for (let j = 0; j < n; j++) cards[hz[k++]] = [8, 5, d0 + (day + 1) * ${DAY}, now - ${DAY}, 3, 0]; });
    cards[hz[k++]] = [30, 5, d0 + 20 * ${DAY}, now, 3, 0];                                       // fuera de la semana
    localStorage.setItem('hp1.cards', JSON.stringify(cards));
  })()`);

  const week = await p.eval(`(() => { const t = document.querySelector('.week'); return t ? { head: [...t.querySelectorAll('th')].map(e => e.textContent), nums: [...t.querySelectorAll('td')].map(e => e.textContent) } : null; })()`);
  ok(week && week.nums.join(',') === '3,0,5,0,0,1,2', 'franja: repasos de cada uno de los próximos 7 días', week);
  const WD = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const tomorrow = new Date(Date.now() - 4 * 3600000 + DAY).getDay();
  ok(week && week.head[0] === WD[tomorrow], 'franja: empieza mañana', week && week.head);
  ok(await p.eval(`document.querySelector('.big-num').textContent`) === '40pendientes', 'Hoy: 40 pendientes');
  // juego: 52 fichas (40 con 2 repasos, 12 con 3) = 40×20 + 12×25 = 1.100 XP → nivel 6
  ok(await p.eval(`document.querySelector('.player-line b').textContent`) === 'Nivel 6', 'juego: el nivel sale de las fichas', await p.eval(`document.querySelector('.player-line').textContent`));
  ok(await p.eval(`document.querySelectorAll('.medals .medal.on').length`) === 2, 'juego: medallas ganadas (primer paso y diez)', await p.eval(`[...document.querySelectorAll('.medal.on .medal-t')].map(e => e.textContent)`));

  await p.eval(`location.hash = '#repasar'`);
  await p.waitFor(`document.querySelector('.session-top')`);
  const seen = [];
  for (let i = 0; i < 100; i++) {
    const st = await p.eval(`document.querySelector('.summary') ? 'summary' : document.querySelector('.grades') ? 'back' : 'front'`);
    if (st === 'summary') break;
    if (st === 'front') { await p.key(' '); await p.waitFor(`document.querySelector('.grades')`); }
    seen.push(+await p.eval(`[...document.querySelectorAll('.panel .badge')].find(b => b.textContent.startsWith('n.º')).textContent.replace(/\\D/g, '')`));
    await p.key('3');
    await sleep(15);
  }
  ok(seen.length === 40, 'repaso con teclado (espacio y 3): pasan las 40 fichas', seen.length);
  // las 10 atrasadas van primero; separar un ítem de sus piezas puede correr alguna un par de lugares
  const overdue = seen.slice(0, 13).filter(n => n >= 31 && n <= 40).length;
  ok(overdue === 10, 'repaso: primero las más atrasadas', seen.slice(0, 13));
  ok(!seen.slice(10).every((n, i, a) => i === 0 || a[i - 1] < n), 'repaso: dentro del día, mezclado');
  const deps = await p.eval(`HP.items.slice(0, 40).map(it => it.deps)`);
  let glued = 0;
  for (let i = 1; i < seen.length; i++) { const a = seen[i - 1] - 1, b = seen[i] - 1; if (deps[a].includes(b) || deps[b].includes(a)) glued++; }
  ok(glued <= 1, 'repaso: un ítem no queda pegado a sus piezas', glued);
  ok(await p.eval(`!!document.querySelector('.summary')`), 'termina en el resumen');
  ok(await p.eval(`document.querySelector('.summary h1').textContent`) === '¡Nivel 7!', 'juego: el resumen festeja el nivel nuevo', await p.eval(`document.querySelector('.summary h1').textContent`));
  ok(await p.eval(`document.querySelector('.xp-gain').textContent`) === '+200 XP · 连对 lián duì ×40 · mejor racha', 'juego: XP ganada y mejor racha', await p.eval(`document.querySelector('.xp-gain').textContent`));
  ok(await p.eval(`[...document.querySelectorAll('.medals.new .medal-t')].map(e => e.textContent).join()`) === 'Meta cumplida', 'juego: medalla nueva por la meta del día', await p.eval(`[...document.querySelectorAll('.medals.new .medal-t')].map(e => e.textContent)`));

  const lastH = await p.eval(`HP.items[${seen[seen.length - 1] - 1}].h`);
  await p.clickText('Deshacer la última nota');
  await p.waitFor(`document.querySelector('.grades')`);
  ok(JSON.parse(await p.eval(`JSON.stringify(HP.cards()[${JSON.stringify(lastH)}])`))[4] === 2, 'deshacer desde el resumen devuelve la ficha a su estado anterior');
  ok(await p.eval(`document.querySelector('.step').textContent`) === 'quedan 1', 'la ficha vuelve a la cola con la respuesta a la vista');
  await p.key('1');
  await sleep(80);
  ok(await p.eval(`!!document.querySelector('.undo')`), 'tras calificar aparece el botón Deshacer');
  await p.key('z');
  await p.waitFor(`document.querySelector('.grades')`);
  ok(JSON.parse(await p.eval(`JSON.stringify(HP.cards()[${JSON.stringify(lastH)}])`))[4] === 2, 'la tecla Z deshace');
  const bar = await p.eval(`document.querySelector('.session-top [role=progressbar]').getAttribute('aria-valuenow') + '/' + document.querySelector('.session-top [role=progressbar]').getAttribute('aria-valuemax')`);
  ok(bar === '39/40', 'barra de avance: 39 de 40', bar);
  await p.key('1');
  await p.key(' ');
  await p.key('4');
  await sleep(80);
  ok(await p.eval(`document.querySelectorAll('.summary .tile').length`) === 4, 'resumen con 4 datos, incluida la racha');
  ok(await p.eval(`document.querySelector('.xp-gain').textContent.includes('×39')`), 'deshacer un acierto también deshace el récord de la sesión');

  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('.rows .row')`);
  await p.click('.rows .row', 7);                                     // 我
  await p.waitFor(`document.querySelector('#detail[open] .glyph-svg')`);
  const origin = await p.eval(`[...document.querySelectorAll('#detail .origin')].map(e => e.textContent).join(' ')`);
  ok(origin.includes('Una mano 扌 que sostiene un arma 戈'), 'la pista de etimología sale en español', origin);
  await p.clickText('Ver trazos', '#detail button');
  await p.waitFor(`document.querySelector('#detail .hw svg')`, 5000);
  ok(true, 'Ver trazos arranca la animación');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== racha
async function racha() {
  console.log('\n# Racha y días de descanso');
  const p = await desktop();
  await onFriday(p);
  await p.goto(BASE);
  const first = await p.eval(`HP.items[0].h`);
  // offsets: días hacia atrás en que se estudió (0 = hoy)
  const check = async (offsets, want, name) => {
    await p.storage(`(() => {
      const now = Date.now();
      const key = n => { const d = new Date(now - 4 * 3600000 - n * ${DAY}); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      localStorage.setItem('hp1.cards', JSON.stringify({ ${JSON.stringify(first)}: [9, 5, now + 9 * ${DAY}, now - 9 * ${DAY}, 3, 0] }));
      localStorage.setItem('hp1.meta', JSON.stringify({ v: 1, lang: 'es', newPerDay: 15, autoAudio: false, pieces: true, write: false, day: '', newToday: 0, days: ${JSON.stringify(offsets)}.map(key), resetAt: 0, updated: 1 }));
    })()`);
    const got = await p.eval(`({ run: (document.querySelector('.flame') || {}).textContent || '', shield: ((document.querySelector('.shield') || {}).textContent || '').replace(/[^0-9/]/g, ''), note: !!document.querySelector('.rest-note') })`);
    const run = +(got.run.match(/\d+/) || [0])[0];
    ok(run === want.run && got.shield === want.shield && got.note === want.note, name, { got, want });
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  await check([...range(5, 10), 3, 1], { run: 8, shield: '0/3', note: false }, 'dos días salteados se cubren con descansos ganados');
  await check(range(2, 6), { run: 5, shield: '0/3', note: true }, 'ayer sin estudiar: se gasta un descanso y avisa');
  await check(range(1, 12), { run: 12, shield: '3/3', note: false }, 'los descansos se juntan hasta 3');
  // hoy es viernes: 1 = jueves, 5 = domingo, 6 = sábado, 7 = viernes pasado…
  await check([...range(8, 12), ...range(1, 3)], { run: 3, shield: '1/3', note: false }, 'sin descansos suficientes la racha se corta y vuelve a empezar');
  await check([...range(7, 11), ...range(1, 4)], { run: 9, shield: '3/3', note: false }, 'un fin de semana sin estudiar no corta la racha ni gasta descansos');
  await check([...range(5, 9), ...range(1, 3)], { run: 8, shield: '1/3', note: false }, 'estudiar el fin de semana suma a la racha');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== favoritos y audio
async function favoritos() {
  console.log('\n# Favoritos, repasos especiales y audio');
  const p = await desktop();
  await p.goto(BASE);
  const hz = await p.eval(`HP.items.slice(0, 10).map(it => it.h)`);
  await p.storage(`(() => {
    const now = Date.now(); const cards = {};
    ${JSON.stringify(hz)}.forEach((h, i) => { cards[h] = [9, i < 2 ? 8 : 5, now + 5 * ${DAY}, now - ${DAY}, 3, i < 2 ? 2 : 0]; });
    localStorage.setItem('hp1.cards', JSON.stringify(cards));
  })()`);
  ok(await p.eval(`HP.meta().autoAudio === true && HP.meta().v === 2`), 'el audio automático viene activado');

  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('.rows .row')`);
  await p.click('.rows .row', 4);
  await p.waitFor(`document.querySelector('#detail[open] .star')`);
  const h4 = await p.eval(`HP.items[4].h`);
  await p.click('#detail .star');
  ok(await p.eval(`document.querySelector('#detail .star').classList.contains('on') && document.querySelector('#detail .star').getAttribute('aria-pressed') === 'true'`), 'la estrella se activa en el detalle');
  await p.clickText('Cerrar', '#detail button');
  await sleep(600);
  await p.goto(BASE + 'styles.css', 'none');
  await p.goto(BASE + '#lista');
  ok(await p.eval(`HP.meta().favs[${JSON.stringify(h4)}][0] === 1`), 'el favorito queda guardado al recargar');
  await p.click('.fav-filter');
  await sleep(200);
  ok(await p.eval(`document.querySelectorAll('.rows .row').length === 1 && !!document.querySelector('.row-star')`), 'la lista filtra favoritos y los marca con ★');
  await p.eval(`(() => { const s = document.querySelector('#f-state'); s.value = 'all'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);

  await p.eval(`location.hash = '#hoy'`);
  await sleep(300);
  const extra = await p.eval(`[...document.querySelectorAll('.extra-reviews a')].map(a => a.textContent.trim())`);
  ok(extra.join('|') === 'Favoritos 1|Difíciles 2', 'Hoy ofrece repasar favoritos y difíciles', extra);
  await p.clickText('Favoritos', '.extra-reviews a');
  await p.waitFor(`document.querySelector('.session-top')`);
  ok(await p.eval(`document.querySelector('.step').textContent`) === 'Favoritos · quedan 1', 'repaso de favoritos con solo esa ficha');
  await p.key(' ');
  await p.waitFor(`document.querySelector('.grades')`);
  await p.key('f');
  ok(await p.eval(`!HP.meta().favs[${JSON.stringify(h4)}][0]`), 'la tecla F quita el favorito durante el repaso');
  await p.eval(`location.hash = '#hoy'`);
  await sleep(200);

  // audio: se registra lo que la página manda a pronunciar
  const voices = await p.eval(`new Promise(r => { const v = speechSynthesis.getVoices(); if (v.length) return r(v); speechSynthesis.onvoiceschanged = () => r(speechSynthesis.getVoices()); setTimeout(() => r(speechSynthesis.getVoices()), 1500); }).then(v => v.some(x => /^(zh|cmn)/i.test(x.lang) && !/HK|yue/i.test(x.lang)))`);
  if (voices) {
    await p.eval(`window.__said = []; speechSynthesis.speak = u => window.__said.push(u.text);`);
    await p.clickText('Aprender');
    await p.waitFor(`document.querySelector('.session-head')`);
    // las piezas no tienen pronunciación propia: se avanza hasta pasar por caracteres
    for (let i = 0; i < 4; i++) { await sleep(450); await p.key('Enter'); }
    await sleep(450);
    const said = await p.eval(`window.__said`);
    const shown = await p.eval(`HP.items.slice(10, 15).filter(it => it.kind !== 0).map(it => it.h)`);
    ok(said.length >= 1 && said.every(t => shown.includes(t)), 'cada ficha nueva se pronuncia sola (las piezas no)', { said, shown });
    await p.storage(`localStorage.clear()`);
    await p.eval(`window.__said = []; speechSynthesis.speak = u => window.__said.push(u.text); location.hash = '#aprender'`);
    await p.waitFor(`document.querySelector('.session-head')`);
    await p.eval(`document.querySelector('.session-foot .btn-primary').click(); document.querySelector('.session-foot .btn-primary').click(); window.__said = []`);
    await sleep(500);
    ok(await p.eval(`window.__said.length === 1 && window.__said[0] === HP.items[2].h`), 'avanzar rápido no pronuncia fichas que ya quedaron atrás');
  } else {
    console.log('  (sin voz china en este navegador: no se prueba el audio)');
  }
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== volver al aprender
async function volver() {
  console.log('\n# Volver a la ficha anterior al aprender');
  const p = await desktop();
  await p.storage(`localStorage.clear(); localStorage.setItem('hp1.meta', JSON.stringify({ v: 2, autoAudio: false }))`);
  await p.clickText('Aprender 5 nuevos');
  await p.waitFor(`document.querySelector('.session-head')`);
  ok(await p.eval(`!document.querySelector('.undo')`), 'en la primera ficha no hay «Volver»');
  const first = await p.eval(`document.querySelector('.reading').textContent`);
  await p.clickText('Ya lo sabía');
  await p.waitFor(`document.querySelector('.step').textContent.startsWith('2 de')`);
  await p.clickText('Volver');
  await p.waitFor(`document.querySelector('.step').textContent.startsWith('1 de')`);
  ok(await p.eval(`document.querySelector('.reading').textContent`) === first, 'Volver muestra la ficha anterior');
  ok(await p.eval(`HP.cards()[HP.items[0].h][4] === -1 && document.querySelector('.step').textContent === '1 de 5'`), 'y deshace «Ya lo sabía»');
  await p.key('Enter');
  await p.waitFor(`document.querySelector('.step').textContent.startsWith('2 de')`);
  ok(await p.eval(`HP.meta().newToday`) === 1, 'aprenderla cuenta 1 nuevo');
  await p.key('z');
  await p.waitFor(`document.querySelector('.step').textContent.startsWith('1 de')`);
  ok(await p.eval(`HP.meta().newToday === 0 && HP.cards()[HP.items[0].h][4] === -1`), 'la tecla Z vuelve y descuenta el nuevo');
  ok(await p.eval(`!!document.querySelector('.info .sub') && !document.querySelector('.see-all')`), 'por defecto la tarjeta va completa, sin «Ver todo»');
  await p.clickText('Simple', 'button');
  ok(await p.eval(`HP.meta().simple === true && !document.querySelector('.info .uses')`), 'el botón Simple reduce la tarjeta');
  await p.clickText('Simple', 'button');
  // deslizar la ficha hacia la derecha equivale a «Siguiente»
  await sleep(500);
  const at = await p.eval(`(() => { const r = document.querySelector('.reading').getBoundingClientRect(); return [r.x + 20, r.y + r.height / 2]; })()`);
  await p.drag(Array.from({ length: 12 }, (_, i) => [at[0] + i * 30, at[1]]));
  ok(await until(() => p.eval(`document.querySelector('.step').textContent`), '2 de 5') === '2 de 5', 'deslizar la ficha a la derecha pasa a la siguiente');
  await p.eval(`location.hash = '#reglas'`);
  await p.waitFor(`document.querySelector('.rules')`);
  const rules = await p.eval(`({ text: document.querySelector('.rules').textContent, medals: document.querySelectorAll('.rule-medals .medal').length, tab: document.querySelector('[data-nav=reglas]').getAttribute('aria-current') })`);
  ok(rules.tab === 'page' && rules.medals === 22 && /cada 3 días seguidos de estudio ganás 1, y podés juntar hasta 3/.test(rules.text), 'Reglas explica la racha, los descansos y las 13 medallas');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== una pantalla
async function pantalla() {
  console.log('\n# Estudio en una sola pantalla');
  for (const [w, hgt, trad] of [[390, 844], [360, 740], [320, 568], [1366, 768], [1280, 720], [320, 568, true], [1280, 720, true]]) {
    const p = await openPage({ width: w, height: hgt, dpr: 1, mobile: w < 720 });
    await p.storage(`localStorage.clear(); localStorage.setItem('hp1.meta', JSON.stringify({ v: 2, simple: true, autoAudio: false }))`);
    if (trad) {
      const known = await p.eval(`HP.items.slice(0, HP.items.findIndex(it => it.h === '这')).map(it => it.h)`);
      await p.storage(`localStorage.setItem('hp1.meta', JSON.stringify({...JSON.parse(localStorage.getItem('hp1.meta')), script: 'traditional'}));
        localStorage.setItem('hp1.cards', JSON.stringify(Object.fromEntries(${JSON.stringify(known)}.map(h => [h, [5, 5, Date.now() + ${DAY}, Date.now(), 1, 0]]))))`);
    }
    // con tarjetas simples, la página no scrollea y la ficha entra entera en su caja
    const fits = () => p.eval(`(() => { const doc = document.scrollingElement; const panel = document.querySelector('main > .panel'); return { page: doc.scrollHeight <= innerHeight + 1 && doc.scrollWidth <= innerWidth + 1, panel: !panel || panel.scrollHeight <= panel.clientHeight + 1 }; })()`);
    const bad = [];
    await p.clickText('Aprender 5 nuevos');
    await p.waitFor(`document.querySelector('.session-head')`);
    for (let i = 0; i < 5; i++) {
      await sleep(350);
      const f = await fits();
      if (!f.page || !f.panel) bad.push('nuevo ' + (i + 1) + ' ' + JSON.stringify(f));
      await p.key('Enter');
    }
    await p.waitFor(`document.querySelector('.session-top')`);
    for (let i = 0; i < 5; i++) {
      await sleep(300);
      let f = await fits();
      if (!f.page || !f.panel) bad.push('frente ' + (i + 1) + ' ' + JSON.stringify(f));
      await p.key(' ');
      await p.waitFor(`document.querySelector('.grades')`);
      await sleep(300);
      f = await fits();
      if (!f.page || !f.panel) bad.push('dorso ' + (i + 1) + ' ' + JSON.stringify(f));
      await p.key('3');
    }
    ok(bad.length === 0, `${w}×${hgt}${trad ? ' tradicional' : ''}: tarjetas simples: aprender y repasar sin scroll`, bad);
    ok(await p.eval(`document.querySelector('.top').getBoundingClientRect().height === 0 && document.querySelector('.nav').getBoundingClientRect().height === 0`), `${w}×${hgt}: durante el estudio no se ven cabecera ni pestañas`);
    await p.waitFor(`document.querySelector('.summary')`);
    await sleep(450);
    ok((await fits()).page, `${w}×${hgt}: resumen sin scroll de página`);
    await p.clickText('Aprender más');
    await p.waitFor(`document.querySelector('.session-head')`);
    await p.clickText('Simple', 'button');
    await sleep(450);
    ok((await fits()).page, `${w}×${hgt}: ficha completa, scroll contenido dentro de la tarjeta`);
    consoleErrors.push(...p.logs);
    await p.close();
  }
}

async function tradicional() {
  console.log('\n# Escritura simplificada y tradicional');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('#set-script')`);
  ok(await p.eval(`document.querySelector('#set-script').value === 'simplified'`), 'simplificado viene seleccionado por defecto');
  const select = value => p.eval(`{ const s = document.querySelector('#set-script'); s.value = '${value}'; s.dispatchEvent(new Event('change')); }`);
  const search = async (q, hz) => {
    await p.waitFor(`document.querySelector('#f-q')`);
    await p.eval(`{ const s = document.querySelector('#f-q'); s.value = '${q}'; s.dispatchEvent(new Event('input')); }`);
    const idx = await p.eval(`HP.items.find(i => i.h === '${hz}').i`);
    const selector = `.row[data-i="${idx}"]`;
    await p.waitFor(`document.querySelector('${selector}')`);
    return selector;
  };
  await p.goto(BASE + '#lista');
  let row = await search('爾', '尔');
  ok(await p.eval(`document.querySelector('${row} .row-h').textContent === '尔' && document.querySelector('${row} .writing-variant b').textContent === '爾'`), 'la búsqueda tradicional encuentra la ficha simplificada');
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('#set-script')`);
  await select('traditional');
  await p.goto(BASE + 'styles.css', 'none');
  await p.goto(BASE + '#lista');
  row = await search('尔', '尔');
  ok(await p.eval(`document.querySelector('${row} .row-h').textContent === '爾' && document.querySelector('${row} .writing-variant b').textContent === '尔'`), 'recarga en modo tradicional y también encuentra por simplificado');
  await p.click(row);
  await p.waitFor(`document.querySelector('#detail svg[aria-label="爾"]')`);
  ok(await p.eval(`document.querySelector('#detail-title').textContent.startsWith('爾') && document.querySelector('#detail .writing-variant').textContent === 'Simplificado 尔'`), 'el detalle dibuja el tradicional y muestra el simplificado como alternativa');
  await p.clickText('Practicar', '#detail button');
  await p.waitFor(`document.querySelector('#detail .hw svg')`);
  ok(true, 'se puede practicar el carácter con sus trazos tradicionales');
  await p.clickText('Ya lo sé', '#detail button');
  ok(await p.eval(`Object.keys(HP.cards()).join() === '尔'`), 'el progreso sigue guardado bajo el simplificado');
  await p.click('#detail-close');
  row = await search('薙', '剃');
  await p.click(row);
  ok(await p.eval(`document.querySelector('#detail .cell-text').textContent === '薙' &&
    [...document.querySelectorAll('#detail .stage-bar button[title="Ver trazos"], #detail .stage-bar button[title="Practicar"]')].filter(b => b.disabled).length === 2`), 'sin trazos, muestra texto y deshabilita las dos acciones');
  await p.click('#detail-close');
  row = await search('我們', '我们');
  await p.click(row);
  await p.waitFor(`document.querySelector('#detail .cell[aria-label="Ver 們"] svg')`);
  ok(await p.eval(`document.querySelector('#detail-title').textContent.startsWith('我們') && document.querySelector('#detail .writing-variant b').textContent === '我们'`), 'las palabras usan sus formas y glifos tradicionales');
  await p.click('#detail .cell[aria-label="Ver 們"]');
  ok(await p.eval(`document.querySelector('#detail-title').textContent.startsWith('們')`), 'tocar el carácter de una palabra abre su ficha');
  await p.click('#detail-close');
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('#set-script')`);
  await select('simplified');
  await p.goto(BASE + '#lista');
  row = await search('爾', '尔');
  await p.click(row);
  await p.waitFor(`document.querySelector('#detail svg[aria-label="尔"]')`);
  ok(await p.eval(`document.querySelector('#detail .writing-variant b').textContent === '爾' && document.querySelector('#detail .state-line').textContent.includes('Próximo repaso')`), 'volver a simplificado conserva el repaso programado');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== escritura
async function escritura() {
  console.log('\n# Escribir con el puntero');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  const CH = '十';
  const ord = await p.eval(`HP.items.find(i => i.h === ${JSON.stringify(CH)}).ord`);
  const medians = await p.eval(`fetch('strokes/' + String(Math.floor(${ord} / 32)).padStart(3, '0') + '.js').then(r => r.text()).then(t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))[${JSON.stringify(CH)}].m)`);
  // dibuja los trazos del carácter sobre el lienzo de Hanzi Writer (mismo encuadre que hwOptions)
  const draw = async (selector, from = 0, to = medians.length) => {
    const box = await p.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    const pad = Math.round(box.w * 0.08);
    const scale = (box.w - 2 * pad) / 1024;
    const pt = ([x, y]) => [box.x + pad + x * scale, box.y + box.h - pad - (y + 124) * scale];
    for (const m of medians.slice(from, to)) {
      const line = [];
      for (let i = 0; i < m.length - 1; i++) {
        const [a, b] = [pt(m[i]), pt(m[i + 1])];
        for (let t = 0; t < 1; t += 0.2) line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      line.push(pt(m[m.length - 1]));
      await p.drag(line);
      await sleep(500);
    }
  };

  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('#f-q')`);
  await p.eval(`(() => { const i = document.querySelector('#f-q'); i.value = ${JSON.stringify(CH)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(350);
  await p.click('.rows .row');
  await p.waitFor(`document.querySelector('#detail[open] .glyph-svg')`);
  await p.clickText('Practicar', '#detail button');
  await p.waitFor(`document.querySelector('#detail .hw svg')`, 8000);
  await sleep(300);
  // Cada vez que se pide ayuda, Hanzi Writer dibuja un instante el trazo que toca.
  await p.eval(`(() => { const o = HanziWriter.prototype.highlightStroke; window.__hl = [];
    HanziWriter.prototype.highlightStroke = function (n) { window.__hl.push(n); return o.apply(this, arguments); }; })()`);
  await p.clickText('Ver próximo trazo', '#detail button');
  await sleep(1400);
  await draw('#detail .hw');
  await p.waitFor(`/errores|Sin errores/.test(document.querySelector('#detail .stage-note').textContent)`, 6000);
  ok((await p.eval(`document.querySelector('#detail .stage-note').textContent`)).startsWith('Sin errores · 1 ayuda') && await p.eval(`window.__hl.join() === '0'`),
    'Practicar: la ayuda muestra el primer trazo, igual hay que escribirlo, y se cuenta');

  await p.storage(`(() => {
    const now = Date.now();
    localStorage.setItem('hp1.cards', JSON.stringify({ ${JSON.stringify(CH)}: [5, 5, now - 1000, now - 3 * ${DAY}, 2, 0] }));
    localStorage.setItem('hp1.meta', JSON.stringify({ v: 1, lang: 'es', newPerDay: 15, autoAudio: false, pieces: true, write: true, day: '', newToday: 0, days: [], resetAt: 0, updated: 1 }));
  })()`);
  // Vigila la carga entera: el frente no puede mostrar el carácter ni un instante.
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__flash = '';
    new MutationObserver(() => {
      const f = document.querySelector('main .front');
      if (f && !window.__flash && (f.querySelector('.glyph-svg, .cell-text') || f.closest('.tap'))) window.__flash = f.textContent.slice(0, 40) || 'trazo';
    }).observe(document, { childList: true, subtree: true });
  ` });
  await p.goto(BASE + 'styles.css', 'none');
  await p.goto(BASE + '#repasar');                                    // entrar directo, antes de que llegue Hanzi Writer
  await p.waitFor(`document.querySelector('.front .hw svg')`, 10000);
  ok(await p.eval(`!document.querySelector('.front .glyph-svg') && !window.__flash`), 'repaso escribiendo: el frente nunca muestra el carácter, ni mientras carga', await p.eval('window.__flash'));
  await sleep(300);
  await p.eval(`(() => { const o = HanziWriter.prototype.highlightStroke; window.__hl = [];
    HanziWriter.prototype.highlightStroke = function (n) { window.__hl.push(n); return o.apply(this, arguments); }; })()`);
  await p.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }))`);
  await sleep(1400);
  await draw('.front .hw', 0, 1);
  ok(await p.eval(`window.__hl.join() === '0' && !document.querySelector('.grades')`), 'repaso escribiendo: la ayuda (tecla H) muestra el trazo que toca y no lo hace por vos');
  await p.click('.session-foot .hint-btn');
  await sleep(1400);
  await draw('.front .hw', 1);
  await p.waitFor(`document.querySelector('.grades')`, 6000);
  ok(await p.eval(`window.__hl.join() === '0,1'`), 'la siguiente ayuda muestra el trazo que sigue');
  ok(await p.eval(`document.querySelector('main > .prompt').textContent === 'Lo escribiste con 2 ayudas.' && !!document.querySelector('.grade.g2.suggest')`),
    'escribirlo con ayudas muestra la respuesta y sugiere «Difícil»');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== pestañas y cuenta
async function pestanas() {
  console.log('\n# Dos pestañas y sincronización con la cuenta');
  const a = await desktop();
  await a.storage(`localStorage.clear()`);
  const b = await desktop();
  await b.goto(BASE);
  const count = p => p.eval(`Object.keys(HP.cards()).length`);
  const stored = p => p.eval(`Object.keys(JSON.parse(localStorage.getItem('hp1.cards') || '{}')).length`);
  // una pestaña en segundo plano corre sus relojes más lento: se espera por condiciones
  const front = p => p.send('Page.bringToFront');

  await front(a);
  await a.clickText('Aprender 5 nuevos');
  await a.waitFor(`document.querySelector('.session-head')`);
  await a.clickText('Siguiente');
  await a.waitFor(`document.querySelector('.step').textContent.startsWith('2 de')`);
  await a.clickText('Siguiente');
  await a.waitFor(`document.querySelector('.step').textContent.startsWith('3 de')`);
  ok(await until(() => stored(a), 2) === 2, 'A guarda 2 fichas');
  ok(await until(() => count(b), 2) === 2, 'B, abierta desde antes, las recibe');
  ok(await until(() => b.eval(`document.querySelector('.big-num').textContent`), '2pendientes') === '2pendientes', 'B redibuja «Hoy»');

  await front(b);
  await b.eval(`location.hash = '#lista'`);
  await b.waitFor(`document.querySelector('.rows .row')`);
  await b.click('.rows .row', 9);
  await b.waitFor(`document.querySelector('#detail[open]')`);
  await b.clickText('Ya lo sé', '#detail button');
  ok(await until(() => stored(b), 3) === 3, 'B guarda 3 fichas: las 2 de A y la suya');
  ok(await until(() => count(a), 3) === 3, 'A recibe la de B');

  const c = await desktop();
  await c.goto(BASE);
  await c.eval(`(() => { const k = Object.keys(HP.cards())[0]; delete HP.cards()[k]; })()`);
  await c.goto(BASE + 'styles.css', 'none');
  await sleep(1500);
  ok(await stored(a) === 3, 'cerrar una pestaña desactualizada no pisa lo guardado');
  await c.close();

  await a.eval(`location.hash = '#ajustes'`);
  await a.waitFor(`document.querySelector('.settings')`);
  await front(a);
  await a.clickText('Reiniciar progreso');
  await a.waitFor(`document.querySelector('.danger-ask')`);
  ok(await a.eval(`(() => { const d = document.querySelector('.danger-ask'); return /¿Reiniciar todo tu progreso\\?/.test(d.textContent) && /No se puede deshacer/.test(d.textContent)
    && getComputedStyle(d).borderTopColor === getComputedStyle(document.querySelector('.danger-title')).color && document.activeElement.textContent === 'Cancelar'; })()`),
    'reiniciar pregunta antes, con el aviso en rojo y «Cancelar» enfocado');
  await a.clickText('Cancelar', '.danger-ask button');
  ok(await a.eval(`!document.querySelector('.danger-ask')`) && await stored(a) === 3, 'cancelar no borra nada');
  await a.clickText('Reiniciar progreso');
  await a.clickText('Sí, borrar todo');
  ok(await until(() => stored(a), 0) === 0, 'reiniciar en A borra lo guardado');
  ok(await until(() => count(b), 0) === 0, 'B también queda en cero');
  await sleep(2500);
  ok(await stored(a) === 0, 'B no resucita lo borrado');
  consoleErrors.push(...b.logs);
  await b.close();

  await a.storage(`localStorage.clear()`);
  const hz = await a.eval(`HP.items.slice(0, 6).map(it => it.h)`);
  const res = await a.eval(`(async () => {
    const now = Date.now();
    const hz = ${JSON.stringify(hz)};
    const chunk = h => { let x = 2166136261; for (let i = 0; i < h.length; i++) { x ^= h.charCodeAt(i); x = Math.imul(x, 16777619); } return 'c' + ((x >>> 0) % 64).toString(16).padStart(2, '0'); };
    // acá: hz[0] más nueva que en la cuenta, hz[1] más vieja, hz[2] solo acá
    Object.assign(HP.cards(), {
      [hz[0]]: [9, 5, now + ${DAY}, now - 1000, 3, 0],
      [hz[1]]: [2, 5, now + ${DAY}, now - 9 * ${DAY}, 1, 0],
      [hz[2]]: [4, 5, now + ${DAY}, now - 2000, 2, 0],
    });
    // en la cuenta: hz[0] vieja, hz[1] nueva, hz[3] solo allá
    const docs = {};
    const put = (h, rec) => { const c = chunk(h); (docs[c] = docs[c] || { v: 1, i: {} }).i[h] = rec; };
    put(hz[0], [3, 5, now, now - 5 * ${DAY}, 2, 0]);
    put(hz[1], [20, 4, now + 9 * ${DAY}, now - 3000, 4, 0]);
    put(hz[3], [7, 6, now + 2 * ${DAY}, now - 4000, 2, 1]);
    docs.meta = { v: 1, lang: 'en', newPerDay: 30, autoAudio: true, pieces: false, write: false, day: '2000-01-01', newToday: 9, days: ['2000-01-01'], resetAt: 0, updated: now + 5000 };
    const col = {
      get: async () => ({ docs: Object.keys(docs).map(id => ({ id, data: () => JSON.parse(JSON.stringify(docs[id])) })) }),
      doc: id => ({
        set: async body => { docs[id] = JSON.parse(JSON.stringify(body)); },
        update: async body => { if (!docs[id]) { const e = new Error('no existe'); e.code = 'invalid_argument'; throw e; } for (const k in body) Object.assign(docs[id][k] = docs[id][k] || {}, body[k]); },
        delete: async () => { delete docs[id]; },
      }),
    };
    await HP.attachSync({ collection: () => col }, 'u1');
    const cards = HP.cards();
    const remote = {};
    for (const id in docs) if (id !== 'meta') Object.assign(remote, docs[id].i);
    return { state: HP.sync.state, local: hz.slice(0, 4).map(h => cards[h] && cards[h][4]), remote: hz.slice(0, 4).map(h => remote[h] && remote[h][4]), lang: HP.meta().lang };
  })()`);
  ok(res.state === 'ok', 'cuenta: la sincronización termina bien', res.state);
  ok(JSON.stringify(res.local) === '[3,4,2,2]' && JSON.stringify(res.remote) === '[3,4,2,2]', 'cuenta: acá y allá queda la versión más nueva de cada ficha', res);
  ok(res.lang === 'en', 'cuenta: ganan los ajustes más nuevos');
  consoleErrors.push(...a.logs);
  await a.close();
}

// ===================================================================== copias y entradas dañadas
async function copias() {
  console.log('\n# Copias, validación y reportes');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('.more-io')`);
  await p.click('.more-io summary');
  const importData = async data => {
    await p.eval(`document.querySelector('#set-io').value = ${JSON.stringify(JSON.stringify(data))}`);
    await p.clickText('Importar lo pegado');
  };
  const hz = await p.eval(`HP.items[0].h`);
  const now = Date.now();
  const rec = [5, 5, now + DAY, now - DAY, 2, 0];
  for (const data of [{ cards: { [hz]: rec } }, { app: 'otra-app', v: 1, cards: {} }, { app: 'hanzi-por-piezas', v: 99, cards: {} }, { app: 'hanzi-por-piezas', v: 1, cards: [] }]) {
    await importData(data);
    ok(await p.eval(`Object.keys(HP.cards()).length === 0 && document.querySelector('[role=status]').textContent.includes('compatible')`), 'rechaza copias ajenas o incompatibles sin modificar el progreso');
  }
  await importData({ app: 'hanzi-por-piezas', v: 1, cards: { [hz]: rec }, meta: { lang: 'en', newPerDay: 30, updated: now, favs: { [hz]: [1, now] }, days: ['2026-11-30', null, '2026-02-30'], simple: true } });
  ok(await p.eval(`HP.cards()[${JSON.stringify(hz)}][4] === 2 && HP.meta().lang === 'en' && HP.meta().days.length === 1`), 'importa copias anteriores y descarta fechas inválidas');
  ok(await p.eval(`document.querySelector('#set-lang').value === 'en' && document.querySelector('#set-new').value === '30' && document.querySelector('#set-simple').checked`), 'los controles reflejan los ajustes importados inmediatamente');
  await importData({ app: 'hanzi-por-piezas', v: 1, cards: { [hz]: [-1, 80, now, now, 2.5, -4], desconocido: rec }, meta: { lang: {}, newPerDay: -40, simple: 'false', updated: now + 1, days: [5, {}], favs: { [hz]: 'roto' } } });
  ok(await p.eval(`Object.keys(HP.cards()).length === 1 && HP.cards()[${JSON.stringify(hz)}][4] === 2 && HP.meta().lang === 'en' && HP.meta().newPerDay === 30 && HP.meta().simple === true`), 'una copia malformada no rompe fichas ni preferencias existentes');
  const report = await p.eval(`document.querySelector('.report-link').getAttribute('href')`);
  ok(report.startsWith('mailto:mauro@globalaize.com?') && !report.includes('cards'), 'Ajustes ofrece reportar un error sin adjuntar progreso');
  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('.rows .row')`);
  await p.click('.rows .row');
  const detailReport = await p.eval(`decodeURIComponent(document.querySelector('#detail .report-link').href)`);
  ok(detailReport.includes(hz) && detailReport.includes('Pinyin:'), 'el reporte de una ficha incluye hanzi y pinyin');
  await p.click('#detail .star');
  await p.click('#detail-close');
  ok(await p.eval(`!document.querySelector('.rows .row .row-star')`), 'quitar un favorito actualiza la estrella al cerrar el detalle');
  await p.click('.rows .row');
  await p.click('#detail .star');
  await p.click('#detail-close');
  await p.click('.fav-filter');
  await p.click('.rows .row');
  await p.click('#detail .star');
  await p.click('#detail-close');
  ok(await p.eval(`document.querySelectorAll('.rows .row').length === 0`), 'quitar el último favorito actualiza también la lista filtrada');
  // Cuota agotada: se avisa sin perder la sesión en memoria y el aviso desaparece al recuperar el guardado.
  await p.eval(`window.__setItem = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('lleno', 'QuotaExceededError'); }; location.hash = '#ajustes'`);
  await p.waitFor(`document.querySelector('#set-simple')`);
  await p.click('#set-simple');
  await p.waitFor(`document.querySelector('#storage-warning')`);
  ok(await p.eval(`document.querySelector('#storage-warning').getAttribute('role') === 'alert' && Object.keys(HP.cards()).length === 1`), 'avisa cuando el navegador no puede guardar y conserva la sesión');
  await p.eval(`Storage.prototype.setItem = window.__setItem`);
  await p.click('#set-simple');
  await p.waitFor(`!document.querySelector('#storage-warning')`);
  ok(true, 'el aviso se retira cuando se puede guardar de nuevo');
  consoleErrors.push(...p.logs);
  await p.close();
}

async function deshacerSincronizado() {
  console.log('\n# Deshacer y reiniciar con otra pestaña abierta');
  const a = await desktop();
  await a.storage(`localStorage.clear(); localStorage.setItem('hp1.meta', JSON.stringify({v:2, autoAudio:false}))`);
  const hz = await a.eval(`HP.items[0].h`);
  const now = Date.now();
  const rec = [5, 5, now - DAY, now - 2 * DAY, 2, 0];
  await a.storage(`localStorage.setItem('hp1.cards', ${JSON.stringify(JSON.stringify({ [hz]: rec }))})`);
  const b = await desktop();
  await b.goto(BASE);
  await a.send('Page.bringToFront');
  await a.eval(`location.hash = '#repasar'`);
  await a.waitFor(`document.querySelector('.session-top')`);
  await a.key(' ');
  await a.key('3');
  await a.waitFor(`document.querySelector('.summary')`);
  await b.waitFor(`HP.cards()[${JSON.stringify(hz)}][4] === 3`);
  await a.clickText('Deshacer la última nota');
  await b.waitFor(`HP.cards()[${JSON.stringify(hz)}][4] === 2`);
  const result = await b.eval(`HP.cards()[${JSON.stringify(hz)}]`);
  ok(result[3] === rec[3] && result[6] > now, 'deshacer llega a la otra pestaña y conserva la fecha del repaso para FSRS');
  await a.goto(BASE);
  ok(await a.eval(`HP.cards()[${JSON.stringify(hz)}][4] === 2`), 'recargar después de deshacer no resucita la nota anulada');
  await a.eval(`location.hash = '#ajustes'`);
  await a.waitFor(`document.querySelector('.settings')`);
  await a.clickText('Reiniciar progreso');
  await a.clickText('Sí, borrar todo');
  await b.waitFor(`Object.keys(HP.cards()).length === 0 && HP.meta().days.length === 0`);
  ok(await a.eval(`HP.meta().days.length === 0 && HP.meta().newToday === 0`), 'reiniciar borra también la racha en ambas pestañas');
  await a.eval(`location.hash = '#aprender'`);
  await a.waitFor(`document.querySelector('.session-head')`);
  await a.key('Enter');
  await b.waitFor(`HP.meta().newToday === 1`);
  await a.key('z');
  await b.waitFor(`HP.meta().newToday === 0`);
  ok(await a.eval(`HP.meta().newToday === 0`), 'volver al aprender descuenta el contador también en la otra pestaña');
  consoleErrors.push(...a.logs, ...b.logs);
  await b.close(); await a.close();
}

async function sinConexion() {
  console.log('\n# Estudio sin servicios externos');
  const p = await desktop();
  await p.send('Network.enable');
  await p.send('Network.setBlockedURLs', { urls: ['*cdn.jsdelivr.net*', '*fonts.googleapis.com*', '*fonts.gstatic.com*'] });
  await p.storage(`localStorage.clear()`);
  await p.clickText('Aprender 5 nuevos');
  await p.waitFor(`document.querySelector('main .glyph-svg')`);
  ok(await until(() => p.eval(`typeof window.HanziWriter === 'function' && !!document.querySelector('.reading')`), true), 'sin CDN, el aprendizaje y la animación de trazos siguen disponibles');
  const saved = await p.eval(`navigator.serviceWorker.ready.then(() => caches.open('hp-v1')).then(c => Promise.all(['./', 'app.js', 'data.js', 'es.js', 'styles.css'].map(u => c.match(u)))).then(r => r.every(Boolean))`);
  ok(saved === true, 'la app guarda una copia de sí misma para abrir sin conexión', saved);
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('#offline-card')`);
  await p.clickText('Guardar todos los trazos');
  ok(await until(() => p.eval(`/Listo/.test(document.querySelector('#offline-card [role=status]').textContent)`), true, 30000), 'Ajustes guarda todos los trazos para estudiar sin conexión');
  const shards = await p.eval(`caches.open('hp-v1').then(c => c.keys()).then(k => k.filter(r => /strokes\\/\\d+\\.js$/.test(r.url)).length)`);
  ok(shards > 90, 'los trazos quedan en la copia', shards);
  await p.close();
}

async function perfilYGramatica() {
  console.log('\n# Perfil, ranking, gramática y sonidos');
  const p = await openPage({ width: 360, height: 740, dpr: 1 });
  await p.storage(`localStorage.clear(); localStorage.setItem('hp1.meta', JSON.stringify({v:2, autoAudio:false}));
    localStorage.setItem('hp1.cards', JSON.stringify({'看':[5,5,Date.now()+86400000,Date.now(),2,0]}))`);
  await p.click('[data-nav="perfil"]');
  await p.waitFor(`document.querySelector('.profile-grid')`);
  ok(await p.eval(`document.querySelector('.profile-grid').textContent.includes('20XP totales') &&
    !!document.querySelector('.calendar .cal-day.today') &&
    document.querySelector('.community').textContent.includes('todavía no está conectado')`), 'Perfil calcula progreso local y distingue el ranking sin conectar');
  await p.click('[data-nav="lista"]');
  await p.waitFor(`document.querySelector('a[href="#gramatica"]')`);
  await p.click('a[href="#gramatica"]');
  await p.waitFor(`document.querySelector('.py-chart')`);
  await p.clickText('看 · mirar, leer u opinar', '.grammar summary');
  ok(await p.eval(`[...document.querySelectorAll('.grammar details[open] .example-line')].length === 2 &&
    document.scrollingElement.scrollWidth <= innerWidth + 1`), 'Gramática abre dos ejemplos y entra en el ancho del celular');
  await p.eval(`window.Audio = class { constructor(url) { window.__clip = url; } pause() {} play() {return Promise.resolve();} }`);
  await p.click('.grammar button[aria-label="ma, tono 3"]');
  ok(await p.eval(`window.__clip.endsWith('/cmn-ma3.mp3')`), 'el pinyin reproduce la grabación del tono elegido');
  await p.eval(`[...document.querySelectorAll('.py-cell')].find(b => b.textContent === 'lü').click()`);
  ok(await p.eval(`window.__clip.endsWith('/cmn-lv1.mp3') && document.querySelector('.py-big').textContent === 'lü'
    && [...document.querySelectorAll('.py-tone b')].map(b => b.textContent).join() === 'lǖ,lǘ,lǚ,lǜ'
    && document.querySelectorAll('.py-cell').length > 400 && document.scrollingElement.scrollWidth <= innerWidth + 1`),
    'la tabla de pinyin: tocar una sílaba la hace sonar y muestra sus cuatro tonos, sin desbordar el celular');
  // Voz grabada: las palabras con grabación de una persona suenan con ella; si no hay, la voz del dispositivo.
  await p.eval(`localStorage.setItem('hp1.voice', JSON.stringify({ name: '@grabada', rate: 0.85 })); location.hash = '#ajustes'; location.reload()`);
  await p.waitFor(`!!window.HP && document.querySelector('#set-voice')`);
  await p.eval(`window.__played = []; window.Audio = class { constructor(url) { this.src = url; } pause() {} play() { window.__played.push(this.src); return Promise.resolve(); } }`);
  ok(await p.eval(`document.querySelector('#set-voice').value === '@grabada' && /Yue Tan/.test(document.querySelector('#set-voice').selectedOptions[0].textContent)`), 'Ajustes ofrece la voz grabada de una persona');
  await p.clickText('Probar');
  ok(await until(() => p.eval(`window.__played.some(u => decodeURIComponent(u).endsWith('/64k/hsk/cmn-学习.mp3'))`), true), 'con la voz grabada, «Probar» reproduce la grabación de la palabra');
  await p.click('[data-nav="lista"]');
  await p.waitFor(`document.querySelector('#f-q')`);
  await p.eval(`{ const s = document.querySelector('#f-q'); s.value = '看'; s.dispatchEvent(new Event('input')); }`);
  const idx = await p.eval(`HP.items.find(i => i.h === '看').i`);
  await p.waitFor(`document.querySelector('.row[data-i="${idx}"]')`);
  await p.click(`.row[data-i="${idx}"]`);
  ok(await p.eval(`document.querySelectorAll('#detail .example-line').length === 2 &&
    document.querySelector('#detail [aria-label="Escuchar kàn"]')`), 'la ficha enlaza acepciones con ejemplos y botón de pinyin');
  await p.close();

  const c = await desktop();
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Object.defineProperty(window, 'HP_COMMUNITY', {value: {url:'https://hanzitest.supabase.co', key:'sb_publishable_simulada'}, writable:false});
    const originalFetch = window.fetch;
    window.__calls = [];
    let mine = null;
    window.fetch = (url, options) => {
      if (!url.startsWith('https://hanzitest.supabase.co/')) return originalFetch(url, options);
      const path = new URL(url).pathname;
      const data = options.body ? JSON.parse(options.body) : null;
      window.__calls.push({path, token: options.headers.Authorization || '', data});
      if (path.endsWith('signup')) return Promise.resolve(Response.json({access_token:'sesion', refresh_token:'refresh', expires_in:3600}));
      if (path.endsWith('hanzi_publish_score')) mine = {alias:data.alias_name, xp:data.score_xp, position:2};
      if (path.endsWith('hanzi_remove_score')) mine = null;
      return Promise.resolve(Response.json(path.endsWith('hanzi_community')
        ? {players:1+!!mine, xp:50+(mine?.xp || 0), learned:2+!!mine, top:[{alias:'Tigre',position:1,xp:50}, ...(mine ? [mine] : [])], mine}
        : true));
    };
  ` });
  await c.storage(`localStorage.clear(); localStorage.setItem('hp1.cards', JSON.stringify({'看':[5,5,Date.now()+86400000,Date.now(),2,0]}))`);
  await c.goto(BASE + '#perfil');
  await c.waitFor(`document.querySelector('.ranking')`);
  ok(await c.eval(`window.__calls.length === 1 && !window.__calls[0].token`), 'leer estadísticas públicas no crea una sesión');
  ok(await c.eval(`!document.querySelector('.community input') && /entrá con tu cuenta/.test(document.querySelector('.community').textContent) && !!document.querySelector('.community .btn-primary')`),
    'sin cuenta, publicar pide entrar');
  await c.goto(BASE + 'styles.css', 'none');
  await c.eval(`localStorage.setItem('hp1.account.https://hanzitest.supabase.co', JSON.stringify({access_token:'sesion', refresh_token:'r', expires_at: Date.now() / 1000 + 3600, user:{id:'u1', email:'ana@example.com'}}))`);
  await c.goto(BASE + '#perfil');
  await c.waitFor(`document.querySelector('.community input')`);
  await c.eval(`document.querySelector('.community input').value = 'Panda'`);
  await c.clickText('Publicar mis XP');
  await c.waitFor(`document.querySelector('.community').textContent.includes('Tu puesto: 2')`);
  ok(await c.eval(`window.__calls.some(c => c.path.endsWith('hanzi_publish_score') &&
    c.token === 'Bearer sesion' && !window.__calls.some(c => c.path.endsWith('signup')) && Object.keys(c.data).sort().join() === 'alias_name,learned_count,score_xp' &&
    c.data.alias_name === 'Panda' && c.data.learned_count === 1 && c.data.score_xp === 20)`), 'publicar envía alias y totales con sesión, sin las fichas');
  await c.clickText('Salir del ranking');
  await c.waitFor(`document.querySelector('.community').textContent.includes('Tu puntaje salió del ranking')`);
  ok(await c.eval(`!document.querySelector('.ranking').textContent.includes('Panda')`), 'la persona puede retirar su puntaje');
  consoleErrors.push(...c.logs);
  await c.close();
}

// ===================================================================== frases, ejemplos y calendario
async function frasesYCalendario() {
  console.log('\n# Frases, ejemplos y calendario de racha');
  const p = await desktop();
  await onFriday(p);
  // Estudió hace 5, 4 y 3 días (gana un descanso), faltó hace 2, y volvió ayer y hoy.
  await p.storage(`(() => {
    const now = Date.now();
    const key = n => { const d = new Date(now - 4 * 3600000 - n * ${DAY}); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const rec = [9, 5, now + 9 * ${DAY}, now - ${DAY}, 3, 0];
    localStorage.clear();
    localStorage.setItem('hp1.cards', JSON.stringify({ '马': rec, '到': rec, '成': rec, '功': rec, '好': rec }));
    localStorage.setItem('hp1.meta', JSON.stringify({ v: 2, autoAudio: false, days: [5, 4, 3, 1, 0].map(key) }));
  })()`);
  ok(await p.eval(`!!document.querySelector('.frase-hoy .frase-h') && !!document.querySelector('.frase-hoy a[href="#frases"]')
    && document.querySelector('.dash-main .actions').nextElementSibling === document.querySelector('.frase-hoy')`), 'Hoy muestra la frase del día, justo debajo de repasar y aprender');
  // En 74 días seguidos pasan las 74 frases, sin repetir (aunque cambie lo aprendido).
  ok(await p.eval(`(() => { const real = Date.now; const seen = new Set();
    for (let d = 0; d < HP_FRASES.length; d++) { Date.now = () => real() + d * 86400000; HP.render(true); seen.add(document.querySelector('.frase-hoy .frase-h').textContent); }
    Date.now = real; HP.render(true); return seen.size === HP_FRASES.length; })()`), 'la frase del día no se repite hasta pasar por todas');
  await p.click('.frase-hoy a[href="#frases"]');
  await p.waitFor(`document.querySelectorAll('.frases .frase').length > 50`);
  let r = await p.eval(`({ n: document.querySelectorAll('.frases .frase').length, total: HP_FRASES.length,
    first: document.querySelector('.frases .frase .frase-h').textContent, open: document.querySelectorAll('.frases .frase.open').length,
    wide: document.scrollingElement.scrollWidth <= innerWidth + 1 })`);
  ok(r.n === r.total && r.open >= 1 && r.first === '马到成功' && r.wide, 'Frases lista todas y pone primero las que ya se pueden leer', r);
  await p.clickText('Deseos', '.btn-chip');
  r = await p.eval(`({ n: document.querySelectorAll('.frases .frase').length, want: HP_FRASES.filter(f => f.t === 'd').length })`);
  ok(r.n === r.want && r.n > 0, 'el filtro deja solo los deseos', r);
  await p.click('.frase-ch.new');
  await p.waitFor(`document.querySelector('#detail').open`);
  ok(await p.eval(`document.querySelector('#detail-title').textContent.length > 0`), 'tocar un carácter que falta abre su ficha');
  await p.click('#detail-close');

  await p.eval(`location.hash = '#lista'`);
  await p.waitFor(`document.querySelector('#f-q')`);
  await p.eval(`{ const s = document.querySelector('#f-q'); s.value = '好'; s.dispatchEvent(new Event('input')); }`);
  const idx = await p.eval(`HP.items.find(i => i.h === '好').i`);
  await p.waitFor(`document.querySelector('.row[data-i="${idx}"]')`);
  await p.click(`.row[data-i="${idx}"]`);
  await p.waitFor(`document.querySelector('#detail .example-line')`);
  ok(await p.eval(`document.querySelectorAll('#detail .example-line').length === 2 &&
    document.querySelector('#detail .example-line .zh').textContent === '你好！'`), 'la ficha de 好 trae sus dos oraciones de ejemplo');
  await p.click('#detail-close');

  await p.eval(`location.hash = '#perfil'`);
  await p.waitFor(`document.querySelector('.calendar')`);
  const count = () => p.eval(`({ fire: document.querySelectorAll('.cal-day.fire').length, ice: document.querySelectorAll('.cal-day.ice').length,
    cells: document.querySelectorAll('.cal-day').length })`);
  const now = await count();
  ok(await p.eval(`document.querySelector('.cal-day.today').classList.contains('fire') &&
    document.querySelector('.calendar [aria-label="Mes siguiente"]').disabled`), 'el calendario marca hoy con 火 y no avanza al futuro');
  await p.click('.calendar [aria-label="Mes anterior"]');
  const prev = await count();
  ok(now.fire + prev.fire === 5 && now.ice + prev.ice === 1 && now.cells >= 28, 'el calendario muestra 5 días de fuego y 1 de hielo', { now, prev });
  await p.click('.calendar [aria-label="Mes siguiente"]');
  ok(await p.eval(`document.querySelectorAll('.cal-day.fire .cal-pic').length > 0 && /por usar/.test(document.querySelector('.cal-legend').textContent) && !/Racha actual/.test(document.querySelector('.calendar').textContent)`),
    'el calendario lleva dibujitos y una leyenda corta con los descansos por usar');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== mascota
async function mascota() {
  console.log('\n# Mascota');
  const p = await desktop();
  await p.storage(`localStorage.clear()`);
  ok(await p.eval(`!!document.querySelector('#hero .hero-mascot .mascot[data-stage="0"]')`), 'la portada presenta al dumpling como bolita de masa');
  // 120 fichas con 4 repasos: 3.600 XP → nivel 11 (forma «Al vapor»), y hoy no estudió.
  await p.goto(BASE);
  const hz = await p.eval(`JSON.stringify(HP.items.slice(0, 120).map(i => i.h))`);
  await p.storage(`(() => {
    const now = Date.now();
    const cards = {};
    ${hz}.forEach(h => cards[h] = [20, 5, now + 9 * ${DAY}, now - 2 * ${DAY}, 4, 0]);
    localStorage.clear();
    localStorage.setItem('hp1.cards', JSON.stringify(cards));
    localStorage.setItem('hp1.meta', JSON.stringify({ v: 2, autoAudio: false }));
  })()`);
  const m = await p.eval(`(() => { const b = document.querySelector('.player .mascot'); return b && { stage: b.dataset.stage, mood: b.dataset.mood, steam: !!b.querySelector('.m-steam'), zzz: !!b.querySelector('.m-zzz') }; })()`);
  ok(m && m.stage === '3' && m.mood === 'sleepy' && m.steam && m.zzz, 'el dumpling crece con el nivel y tiene sueño si hoy no estudiaste', m);
  await p.click('.player .mascot');
  ok(await until(() => p.eval(`document.querySelector('.player .mascot').classList.contains('talking') && document.querySelector('.player .m-say b').textContent.length > 0`), true), 'al tocarlo salta y habla en chino');
  await p.eval(`location.hash = '#perfil'`);
  await p.waitFor(`document.querySelector('.mascot-card')`);
  await p.eval(`location.hash = '#reglas'`);
  await p.waitFor(`document.querySelector('.rules')`);
  ok(await p.eval(`/Tus compañeros/.test(document.querySelector('.rules').textContent) && /锅贴 guōtiē \\(dorado, nivel 15\\)/.test(document.querySelector('.rules').textContent)`), 'Reglas explica cómo crece el dumpling');
  await p.eval(`location.hash = '#perfil'`);
  await p.waitFor(`document.querySelector('.mascot-card')`);
  ok(await p.eval(`document.querySelectorAll('.mascot-steps li').length === 5 && document.querySelectorAll('.mascot-steps li.got').length === 4 &&
    /nivel 15/.test(document.querySelector('.mascot-card').textContent)`), 'Perfil muestra las cinco formas y cuándo llega la próxima');
  ok(await p.eval(`(() => { const b = [...document.querySelectorAll('.pets .pet')]; return b.length === 4 && !b[0].disabled && b.slice(1).every(x => x.disabled); })()`), 'al principio solo está 小饺; los demás esperan');
  // 小饺 ya llegó a Dorado (6.300 XP guardados) y ahora estudia con 小包, que lleva las 3.600 XP de las fichas.
  await p.storage(`(() => { const m = JSON.parse(localStorage.getItem('hp1.meta')); m.pet = { on: 'bao', since: 0, xp: { jiao: 6300 } }; localStorage.setItem('hp1.meta', JSON.stringify(m)); })()`);
  await p.goto(BASE + '#perfil');
  await p.waitFor(`document.querySelector('.pets')`);
  const pets = await p.eval(`(() => { const b = [...document.querySelectorAll('.pets .pet')]; const now = document.querySelector('.mascot-now .mascot'); return { open: b.map(x => !x.disabled), on: b.map(x => x.getAttribute('aria-pressed')), now: now.dataset.pet + now.dataset.stage, jiao: b[0].querySelector('.mascot').dataset.stage }; })()`);
  ok(pets.open.join() === 'true,true,false,false' && pets.on[1] === 'true' && pets.now === 'bao3' && pets.jiao === '4', 'al llegar 小饺 a su forma final se suma 小包, que crece con su propia XP', pets);
  await p.click('.pets li:first-child .pet');
  ok(await until(() => p.eval(`(() => { const now = document.querySelector('.mascot-now .mascot'); const m = HP.meta().pet; return now.dataset.pet === 'jiao' && now.dataset.stage === '4' && m.on === 'jiao' && m.xp.bao === 3600 && m.since === 3600; })()`), true), 'se puede volver a 小饺: 小包 guarda lo que juntó');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== juegos
async function juegos() {
  console.log('\n# Juegos');
  const p = await openPage({ width: 320, height: 568, mobile: true, dpr: 1 });
  await p.goto(BASE);
  const hz = await p.eval(`JSON.stringify(HP.items.slice(0, 160).map(i => i.h))`);
  await p.storage(`(() => {
    const now = Date.now();
    const cards = {};
    ${hz}.forEach(h => cards[h] = [20, 5, now + 9 * ${DAY}, now - 2 * ${DAY}, 4, 0]);
    localStorage.clear();
    localStorage.setItem('hp1.cards', JSON.stringify(cards));
    localStorage.setItem('hp1.meta', JSON.stringify({ v: 2, autoAudio: false }));
  })()`);
  ok(await p.eval(`document.querySelectorAll('.games a.game-tile').length === 2`), 'Hoy ofrece los dos juegos cuando hay con qué jugar');
  const state = () => p.eval(`JSON.stringify(HP.cards()) + JSON.stringify(HP.meta().days)`);
  const fits = () => p.eval(`document.documentElement.scrollHeight <= innerHeight + 1`);
  const before = await state();

  await p.eval(`location.hash = '#jugar-parejas'`);
  await p.waitFor(`document.querySelectorAll('.match-tile').length === 12`);
  ok(await fits(), 'Parejas entra en una pantalla de 320×568');
  // un error a propósito: el primer carácter con un significado que no es el suyo
  await p.eval(`(() => { const l = document.querySelector('.match-tile.zh'); const r = [...document.querySelectorAll('.match-tile.tx')].find(x => x.dataset.h !== l.dataset.h); l.click(); r.click(); })()`);
  ok(await p.eval(`HP.session().misses === 1 && /1 error/.test(document.querySelector('.game-head .step').textContent)`), 'una pareja equivocada cuenta como error');
  await p.eval(`document.querySelectorAll('.match-tile.zh').forEach(l => { l.click(); [...document.querySelectorAll('.match-tile.tx')].find(x => x.dataset.h === l.dataset.h).click(); })`);
  ok(await until(() => p.eval(`/Juego terminado/.test(document.querySelector('.summary h1')?.textContent || '')`), true), 'al unir todas las parejas termina el juego');
  ok(await p.eval(`/完成了/.test(document.querySelector('.summary .cheer').textContent)`) && await fits(), 'el final festeja en chino y entra en una pantalla');

  await p.eval(`location.hash = '#jugar-armar'`);
  await p.waitFor(`document.querySelectorAll('.build-tile').length === 6`);
  ok(await fits(), 'Armar entra en una pantalla de 320×568');
  await p.eval(`(() => { const s = HP.session(); [...document.querySelectorAll('.build-tile')].find(t => !s.leaves.includes(t.dataset.ch)).click(); })()`);
  ok(await p.eval(`HP.session().misses === 1`), 'una pieza que no va cuenta como error');
  for (let i = 0; i < 5; i++) {
    await p.eval(`(() => { const s = HP.session(); document.querySelectorAll('.build-tile').forEach(t => { if (s.leaves.includes(t.dataset.ch)) t.click(); }); })()`);
    if (!i) ok(await p.eval(`HP.session().revealed && document.querySelector('.build-sum').textContent.endsWith('= ' + HP.session().items[0].h) && !document.querySelector('.session-foot .btn').disabled`), 'con todas las piezas aparece el carácter armado');
    await p.eval(`document.querySelector('.session-foot .btn').click()`);
    if (i === 1) {
      // Al pasar de carácter la barra no vuelve a crecer desde cero: sigue donde estaba (2 de 5) y no anima de nuevo.
      await sleep(80);
      ok(await p.eval(`(() => { const f = document.querySelector('.study-top .bar-fill'); const w = f.getBoundingClientRect().width / f.parentNode.getBoundingClientRect().width;
        return f.classList.contains('kept') && getComputedStyle(f).animationName === 'none' && w > 0.3 && parseFloat(f.style.width) === 40; })()`),
        'al pasar de carácter, la barra de avance sigue desde donde estaba');
    }
  }
  ok(await until(() => p.eval(`/Juego terminado/.test(document.querySelector('.summary h1')?.textContent || '')`), true) && await fits(), 'después de cinco caracteres termina Armar, en una pantalla');
  ok(await state() === before, 'jugar no cambia las fichas ni los días de estudio');
  ok(await p.eval(`(() => { const g = JSON.parse(localStorage.getItem('hp1.games')); return g.parejas.misses === 1 && g.armar.misses === 1; })()`), 'se guarda la mejor partida de cada juego');
  await p.eval(`location.hash = '#reglas'`);
  await p.waitFor(`document.querySelector('.rules')`);
  ok(await p.eval(`/Juegos/.test(document.querySelector('.rules').textContent) && /no dan XP/.test(document.querySelector('.rules').textContent)`), 'Reglas explica los juegos');
  consoleErrors.push(...p.logs);
  await p.close();
}

// ===================================================================== cuenta y progreso en la nube
async function cuenta() {
  console.log('\n# Cuenta: entrar y guardar el progreso en la nube');
  const SB = 'https://hanzitest.supabase.co';
  const DAY = 86400000;
  const p = await desktop();
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Object.defineProperty(window, 'HP_COMMUNITY', {value: {url:'${SB}', key:'sb_publishable_simulada', email: true}, writable:false});
    const originalFetch = window.fetch;
    const now = Date.now();
    const db = { c00: { v: 1, i: { '好': [5, 5, now + ${DAY}, now - 5000, 2, 0, now - 5000] } } };
    window.__db = db;
    window.__calls = [];
    window.fetch = (url, options = {}) => {
      if (!String(url).startsWith('${SB}/')) return originalFetch(url, options);
      const u = new URL(url);
      const path = u.pathname;
      const data = options.body ? JSON.parse(options.body) : null;
      window.__calls.push({ path, grant: u.searchParams.get('grant_type'), method: options.method, token: (options.headers || {}).Authorization || '', data });
      const json = (v, status = 200) => Promise.resolve(new Response(v === null ? null : JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } }));
      const sess = { access_token: 'cuenta', refresh_token: 'r1', expires_in: 3600, user: { id: 'u1', email: 'ana@example.com' } };
      if (path === '/auth/v1/otp') return json({});
      if (path === '/auth/v1/verify') return data.token === '123456' ? json(sess) : json({ msg: 'Token has expired or is invalid' }, 403);
      if (path === '/auth/v1/token' && u.searchParams.get('grant_type') === 'pkce')
        return data.auth_code === 'abc' && data.code_verifier === 'ver' ? json(sess) : json({ msg: 'invalid' }, 400);
      if (path === '/auth/v1/logout') return json(null, 204);
      if (path === '/rest/v1/progress' && options.method === 'GET') return json(Object.entries(db).map(([doc, body]) => ({ doc, body })));
      if (path === '/rest/v1/rpc/hanzi_save_doc') {
        db[data.doc_id] = data.doc_id === 'meta' ? data.data : { v: 1, i: Object.assign({}, db[data.doc_id]?.i, data.data.i) };
        return json(true);
      }
      if (path === '/rest/v1/rpc/hanzi_community') return json({ players: 0, xp: 0, learned: 0, top: [], mine: null });
      return json(true);
    };
  ` });
  await p.storage(`localStorage.clear(); localStorage.setItem('hp1.cards', JSON.stringify({'看':[5,5,Date.now()+${DAY},Date.now(),2,0]}))`);
  await p.goto(BASE + '#hoy');
  await p.waitFor(`document.querySelector('.invite')`);
  ok(await p.eval(`/Guardá tu progreso/.test(document.querySelector('.invite').textContent) &&
    /1 ficha aprendida solo en este navegador/.test(document.querySelector('.invite').textContent) && !!document.querySelector('.invite .btn-primary')`),
    'Hoy invita a entrar a quien ya estudió sin cuenta');
  await p.clickText('Ahora no');
  ok(await p.eval(`!document.querySelector('.invite') && Number(localStorage.getItem('hp1.invite')) > 0`), '«Ahora no» esconde la invitación');
  await p.goto(BASE + '#ajustes');
  await p.waitFor(`document.querySelector('.account h3')`);
  ok(await p.eval(`document.querySelector('.account').textContent.includes('Entrar con Google') && !!document.querySelector('.account input[type=email]') && window.__calls.length === 0`),
    'Ajustes ofrece entrar con Google o con un código por mail, sin llamar a la nube antes de tiempo');
  await p.eval(`{ const m = document.querySelector('.account input[type=email]'); m.value = 'ana@example.com'; }`);
  await p.clickText('Mandarme un código');
  await p.waitFor(`document.querySelector('.account').textContent.includes('Te mandamos un código')`);
  ok(await p.eval(`window.__calls.some(c => c.path === '/auth/v1/otp' && c.data.email === 'ana@example.com')`), 'pide el código para ese mail');
  await p.eval(`document.querySelector('.account input[autocomplete=one-time-code]').value = '000000'`);
  await p.clickText('Entrar', '.account-mail button');
  await p.waitFor(`document.querySelector('.account').textContent.includes('no es válido')`);
  ok(true, 'un código equivocado avisa y deja reintentar');
  await p.eval(`document.querySelector('.account input[autocomplete=one-time-code]').value = '123456'`);
  await p.clickText('Entrar', '.account-mail button');
  await p.waitFor(`document.querySelector('.account').textContent.includes('Entraste como ana@example.com')`);
  ok(await until(() => p.eval(`!!HP.cards()['好'] && !!HP.cards()['看'] && Object.values(window.__db).some(d => d.i && d.i['看']) && !!window.__db.meta`), true),
    'al entrar baja lo de la cuenta y sube lo que había en este navegador');
  ok(await until(() => p.eval(`/sincronizado/.test(document.querySelector('[data-sync]').textContent)`), true), 'avisa que el progreso quedó sincronizado');
  ok(await until(() => p.eval(`(document.querySelector('.notice')?.textContent || '').includes('Listo: lo de este navegador ya está en tu cuenta (2 fichas aprendidas)')`), true),
    'la primera vez avisa que lo del navegador se subió a la cuenta');
  ok(await p.eval(`window.__calls.filter(c => c.path.startsWith('/rest/')).every(c => c.token === 'Bearer cuenta')`), 'cada lectura y escritura va con la sesión de la cuenta');
  await p.clickText('Borrar mis datos de la nube');
  await p.waitFor(`document.querySelector('.account .danger-ask')`);
  ok(await p.eval(`/¿Borrar tus datos de la nube\\?/.test(document.querySelector('.account .danger-ask').textContent)`), 'borrar los datos de la nube pregunta antes, con aviso en rojo');
  await p.clickText('Cancelar', '.danger-ask button');
  ok(await p.eval(`!window.__calls.some(c => c.path.endsWith('hanzi_delete_my_data')) && /Entraste como/.test(document.querySelector('.account').textContent)`), 'cancelar no borra la nube');
  await p.clickText('Cerrar sesión');
  await p.waitFor(`document.querySelector('.account').textContent.includes('Entrar con Google')`);
  ok(await p.eval(`window.__calls.some(c => c.path === '/auth/v1/logout') && !HP.sync.col && !!HP.cards()['好'] &&
    /este navegador/.test(document.querySelector('[data-sync]').textContent)`), 'al salir deja de sincronizar y lo estudiado queda en el navegador');
  consoleErrors.push(...p.logs);
  await p.close();

  // Volver de Google: la dirección trae ?code=…, se cambia por la sesión y se limpia.
  const g = await desktop();
  await g.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Object.defineProperty(window, 'HP_COMMUNITY', {value: {url:'${SB}', key:'sb_publishable_simulada'}, writable:false});
    const originalFetch = window.fetch;
    window.fetch = (url, options = {}) => {
      if (!String(url).startsWith('${SB}/')) return originalFetch(url, options);
      const u = new URL(url);
      const data = options.body ? JSON.parse(options.body) : null;
      const json = v => Promise.resolve(new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } }));
      if (u.pathname === '/auth/v1/token') return data.auth_code === 'abc' && data.code_verifier === 'ver'
        ? json({ access_token: 'cuenta', refresh_token: 'r1', expires_in: 3600, user: { id: 'u2', email: 'beto@example.com' } })
        : Promise.resolve(new Response('{}', { status: 400 }));
      if (u.pathname === '/rest/v1/progress') return json([]);
      return json(true);
    };
  ` });
  await g.storage(`localStorage.clear(); localStorage.setItem('hp1.pkce.${SB}', 'ver'); localStorage.setItem('hp1.pkceBack.${SB}', '#ajustes')`);
  await g.goto(BASE + '?code=abc');
  await g.waitFor(`document.querySelector('.account') && document.querySelector('.account').textContent.includes('Entraste como beto@example.com')`);
  ok(await g.eval(`location.search === '' && location.hash === '#ajustes' && !localStorage.getItem('hp1.pkce.${SB}')`),
    'al volver de Google entra, limpia la dirección y vuelve a Ajustes');
  ok(await g.eval(`!document.querySelector('.account input[type=email]')`), 'sin correo configurado no ofrece entrar por mail');
  ok(await until(() => g.eval(`/tu cuenta está creada/.test(document.querySelector('.notice')?.textContent || '')`), true), 'a quien empieza le confirma que la cuenta quedó creada');
  await g.storage(`localStorage.clear()`);
  await g.goto(BASE + '#hoy');
  await g.waitFor(`document.querySelector('.invite')`);
  ok(await g.eval(`/Creá tu cuenta/.test(document.querySelector('.invite').textContent) && /Seguir sin cuenta/.test(document.querySelector('.invite').textContent)`),
    'a quien empieza, Hoy le ofrece crear la cuenta');
  consoleErrors.push(...g.logs);
  await g.close();

  // Botón oficial de Google (simulado): sin pasar por la página de Supabase, y mail de bienvenida.
  const o = await desktop();
  await o.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Object.defineProperty(window, 'HP_COMMUNITY', {value: {url:'${SB}', key:'sb_publishable_simulada',
      googleClientId: 'prueba.apps.googleusercontent.com', welcome: true}, writable:false});
    window.__calls = [];
    window.google = { accounts: { id: {
      initialize(opts) { window.__gis = opts; },
      renderButton(el) { const b = document.createElement('button'); b.type = 'button'; b.className = 'gsi-fake'; b.textContent = 'Continuar con Google';
        b.onclick = () => window.__gis.callback({ credential: 'jwt-de-google' }); el.append(b); },
    } } };
    const originalFetch = window.fetch;
    const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
    window.fetch = async (url, options = {}) => {
      if (!String(url).startsWith('${SB}/')) return originalFetch(url, options);
      const u = new URL(url);
      const data = options.body ? JSON.parse(options.body) : null;
      window.__calls.push({ path: u.pathname, grant: u.searchParams.get('grant_type'), token: (options.headers || {}).Authorization || '', data });
      const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } });
      if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'id_token') {
        const good = data.provider === 'google' && data.id_token === 'jwt-de-google' && window.__gis.client_id === 'prueba.apps.googleusercontent.com'
          && (await sha(data.nonce)) === window.__gis.nonce;
        return good ? json({ access_token: 'cuenta', refresh_token: 'r1', expires_in: 3600, user: { id: 'u3', email: 'caro@example.com' } }) : json({ msg: 'nonce' }, 400);
      }
      if (u.pathname === '/rest/v1/progress') return json([]);
      return json(true);
    };
  ` });
  await o.storage(`localStorage.clear()`);
  await o.goto(BASE + '#ajustes');
  await o.waitFor(`document.querySelector('.account .gsi-fake')`);
  ok(await o.eval(`document.querySelector('.account .btn-primary').hidden`), 'con el ID de Google se usa su botón oficial, no la redirección');
  await o.click('.account .gsi-fake');
  await o.waitFor(`document.querySelector('.account').textContent.includes('Entraste como caro@example.com')`);
  ok(await o.eval(`!window.__calls.some(c => c.path === '/auth/v1/authorize') && location.search === ''`), 'entra sin pasar por la página de Supabase');
  ok(await until(() => o.eval(`window.__calls.filter(c => c.path === '/functions/v1/bienvenida' && c.token === 'Bearer cuenta').length === 1`), true),
    'la primera vez pide el mail de bienvenida, una sola vez');
  consoleErrors.push(...o.logs);
  await o.close();
}

// =====================================================================
let crashed = null;
try {
  const parts = [busqueda, repaso, racha, favoritos, volver, pantalla, tradicional, escritura, pestanas, copias, deshacerSincronizado, sinConexion, perfilYGramatica, frasesYCalendario, mascota, juegos, cuenta];
  const names = process.argv.slice(2);
  if (names.some(name => !parts.some(part => part.name === name))) throw new Error('Sección desconocida. Opciones: ' + parts.map(p => p.name).join(', '));
  await start();
  for (const part of parts.filter(part => !names.length || names.includes(part.name))) {
    try { await part(); } catch (e) { fails++; console.log('FALLA la parte se cortó: ' + e.message); }
  }
} catch (e) {
  crashed = e;
} finally {
  await stop();
}
if (crashed) { console.error('\nNo se pudieron correr las pruebas: ' + crashed.message); process.exit(2); }
const noise = consoleErrors.filter(l => !/favicon|Tracking Prevention/.test(l));
ok(noise.length === 0, 'la consola del navegador no mostró errores', noise);
console.log(`\n${total - fails} de ${total} pruebas bien` + (fails ? ` · ${fails} FALLAS` : ''));
process.exit(fails ? 1 : 0);
