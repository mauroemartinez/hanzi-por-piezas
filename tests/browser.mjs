// Driver mínimo de Chrome DevTools Protocol sobre el WebSocket de Node (22 o más nuevo).
// Levanta la página con build/serve.py y un Chrome o Edge sin ventana, con un perfil
// temporal: no toca el navegador ni el progreso guardado de nadie.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_PORT = +(process.env.HP_TEST_PORT || 8799);
const CDP_PORT = +(process.env.HP_CDP_PORT || 9339);
export const BASE = `http://127.0.0.1:${APP_PORT}/`;
export const sleep = ms => new Promise(r => setTimeout(r, ms));

const BROWSERS = [
  process.env.BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
].filter(Boolean);

const children = [];
let profile = null;

async function answers(url) {
  try { const r = await fetch(url); return r.ok ? r : null; } catch { return null; }
}
async function waitUntil(fn, ms, what) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('no arrancó: ' + what);
    await sleep(150);
  }
}

export async function start() {
  if (await answers(BASE) || await answers(`http://127.0.0.1:${CDP_PORT}/json/version`)) {
    throw new Error('Los puertos de prueba están ocupados. Usá HP_TEST_PORT y HP_CDP_PORT distintos.');
  }
  // servidor de la página
  const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const server = spawn(python, ['-I', path.join(ROOT, 'build', 'serve.py'), '--port', String(APP_PORT), '--dir', path.join(ROOT, 'app')], { stdio: 'ignore' });
  children.push(server);
  await waitUntil(() => answers(BASE), 10000, 'el servidor en ' + BASE);

  // navegador
  const exe = BROWSERS.find(p => fs.existsSync(p));
  if (!exe) throw new Error('No encontré Chrome ni Edge. Indicá la ruta con BROWSER_PATH.');
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-e2e-'));
  const browser = spawn(exe, [
    `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, '--headless=new',
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank',
  ], { stdio: 'ignore' });
  children.push(browser);
  await waitUntil(() => answers(`http://127.0.0.1:${CDP_PORT}/json/version`), 15000, 'el navegador');
}

export async function stop() {
  try {
    if (!profile) throw new Error('Sin navegador propio');
    const v = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
    const ws = new WebSocket(v.webSocketDebuggerUrl);
    await new Promise(res => { ws.onopen = res; ws.onerror = res; });
    ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    await sleep(600);
  } catch { /* ya estaba cerrado */ }
  const started = children.length > 0;
  for (const c of children) killTree(c);
  children.length = 0;
  // start() no arranca con los puertos en uso: lo que siga escuchando ahí es nuestro.
  if (started && (await answers(BASE) || await answers(`http://127.0.0.1:${CDP_PORT}/json/version`))) killListeners([APP_PORT, CDP_PORT]);
  if (profile) {
    for (let i = 0; i < 8; i++) {
      try { fs.rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(400); }
    }
    profile = null;
  }
}

// En Windows, `python` suele ser un lanzador que deja al intérprete real como proceso
// hijo: matar solo al lanzador puede dejar el servidor vivo y el puerto ocupado para la
// próxima corrida. Se termina el árbol entero.
function killTree(child) {
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill();
  } catch { /* ya terminó */ }
}
function killListeners(ports) {
  if (process.platform !== 'win32') return;
  try {
    const out = spawnSync('netstat', ['-ano', '-p', 'tcp'], { encoding: 'utf8' }).stdout || '';
    for (const line of out.split('\n')) {
      const m = line.match(/^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)/);
      if (m && ports.includes(+m[1])) spawnSync('taskkill', ['/PID', m[2], '/T', '/F'], { stdio: 'ignore' });
    }
  } catch { /* sin netstat: queda lo que hizo killTree */ }
}

export async function openPage(opts = {}) {
  const { width = 390, height = 844, dpr = 2, mobile = true } = opts;
  const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws')); });
  let seq = 0;
  const pending = new Map();
  const logs = [];
  const waiters = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id) {
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      clearTimeout(p.timer);
      if (m.error) p.reject(new Error(m.error.message + ' ' + (m.error.data || ''))); else p.resolve(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      logs.push('EXCEPCIÓN: ' + (d.exception && d.exception.description || d.text) + ' @' + (d.url || '') + ':' + d.lineNumber);
    } else if (m.method === 'Log.entryAdded') {
      const e = m.params.entry;
      if (e.level === 'error') logs.push('ERROR: ' + e.text + ' ' + (e.url || ''));
    }
    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].method === m.method) { waiters[i].resolve(m.params); waiters.splice(i, 1); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP sin respuesta: ' + method)); }, 20000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.onclose = () => {
    for (const p of pending.values()) { clearTimeout(p.timer); p.reject(new Error('Se cerró la conexión con el navegador')); }
    pending.clear();
  };
  const once = method => new Promise(resolve => waiters.push({ method, resolve }));

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.bringToFront');
  // Las pruebas nunca hablan con el Supabase real: sin proyecto, salvo que una prueba
  // defina el suyo (simulado) después de esto.
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    `Object.defineProperty(window, 'HP_COMMUNITY', { value: {}, writable: false, configurable: true });` });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });

  const page = {
    send, logs,
    // wait: 'app' espera a que la página termine de arrancar; 'none', solo la carga.
    async goto(url, wait = 'app') {
      const loaded = once('Page.loadEventFired');
      const navigation = await send('Page.navigate', { url });
      if (navigation.errorText) throw new Error(navigation.errorText + ': ' + url);
      if (navigation.loaderId) await Promise.race([loaded, sleep(15000).then(() => { throw new Error('la página no terminó de cargar: ' + url); })]);
      if (wait === 'app') await page.waitFor(`!!window.HP && !document.querySelector('#boot-msg')`, 15000);
    },
    // El progreso se toca desde otro documento del mismo origen, porque la app guarda al salir.
    async storage(js) { await page.goto(BASE + 'styles.css', 'none'); await page.eval(js); await page.goto(BASE); },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text) + '\n  en: ' + expr.slice(0, 200));
      return r.result.value;
    },
    async waitFor(expr, ms = 8000) {
      const t0 = Date.now();
      for (;;) {
        if (await page.eval(`!!(${expr})`)) return true;
        if (Date.now() - t0 > ms) throw new Error('timeout esperando: ' + expr);
        await sleep(60);
      }
    },
    async click(selector, nth = 0) {
      const box = await page.eval(`(() => { const el = document.querySelectorAll(${JSON.stringify(selector)})[${nth}]; if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (!box) throw new Error('no existe: ' + selector);
      await page.clickAt(box.x, box.y);
    },
    async clickText(text, selector = 'button, a') {
      const box = await page.eval(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.offsetParent !== null && e.textContent.trim().includes(${JSON.stringify(text)})); if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (!box) throw new Error('no hay elemento con texto: ' + text);
      await page.clickAt(box.x, box.y);
    },
    async clickAt(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      await sleep(40);
    },
    async drag(points, stepMs = 8) {
      const [first, ...rest] = points;
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: first[0], y: first[1] });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: first[0], y: first[1], button: 'left', clickCount: 1 });
      for (const [x, y] of rest) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }); await sleep(stepMs); }
      const last = points[points.length - 1];
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: last[0], y: last[1], button: 'left', clickCount: 1 });
    },
    async key(key) {
      const map = { Enter: [13, 'Enter', '\r'], ' ': [32, 'Space', ' '] };
      const [code, codeName, text] = map[key] || [key.toUpperCase().charCodeAt(0), /\d/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase(), key];
      const base = { key, code: codeName, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
      await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown', text }, base));
      await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
      await sleep(40);
    },
    async close() { try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t.id}`); } catch { /* ya cerrada */ } ws.close(); },
  };
  return page;
}
