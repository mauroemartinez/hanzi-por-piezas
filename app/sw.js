// Copia para estudiar sin conexión.
// Con red siempre se pide lo nuevo (así una versión vieja nunca tapa a la publicada) y se guarda
// una copia; sin red, o si la red no contesta en 5 segundos, se usa la última copia guardada.
// Solo se ocupa de los archivos de la app: fuentes, audio y servicios externos van por su cuenta.
const CACHE = 'hp-v1';
const CORE = ['./', 'styles.css', 'app.js', 'data.js', 'es.js', 'frases.js', 'pinyin.js', 'voces.js', 'grammar.js',
  'community-config.js', 'community.js', 'vendor/hanzi-writer.min.js', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const fresh = fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  const saved = () => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : undefined));
  const slow = new Promise((_, reject) => setTimeout(reject, 5000));
  e.respondWith(Promise.race([fresh, slow]).catch(() => saved().then(hit => hit || fresh)));
  e.waitUntil(fresh.catch(() => {}));
});
