// Cuenta y ranking contra el proyecto de Supabase de la app (app/community-config.js).
// Sin dependencias: habla directo con la API de Supabase.
//   HP_AUTH:    entrar con Google o con un código por mail, y guardar el progreso en la nube.
//   HP_RANKING: el ranking opcional. Usa la cuenta si hay una; si no, una sesión anónima.
(() => {
  'use strict';
  const cfg = window.HP_COMMUNITY || {};
  const { url, key } = cfg;
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url || '') || !/^sb_publishable_[\w-]+$/.test(key || '')) return;

  async function call(method, path, data, token) {
    const headers = { apikey: key };
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = await fetch(url + path, {
      method, headers, body: data === undefined ? undefined : JSON.stringify(data),
      signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
    });
    if (!r.ok) {
      let why = '';
      try { const b = await r.json(); why = b.msg || b.message || b.error_description || b.error || ''; } catch (e) { /* sin detalle */ }
      // 401: la sesión ya no vale. La app deja de sincronizar en vez de reintentar.
      throw Object.assign(new Error(why || 'HTTP ' + r.status), { status: r.status, code: r.status === 401 ? 'revoked' : undefined });
    }
    return r.status === 204 ? null : r.json();
  }
  const post = (path, data, token) => call('POST', path, data, token);

  // Una sesión guardada que ya no sirve se descarta: si no, quedaría todo roto para siempre.
  function store(name) {
    const k = 'hp1.' + name + '.' + url;
    return {
      key: k,
      get() { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { localStorage.removeItem(k); return null; } },
      set(s) { localStorage.setItem(k, JSON.stringify(s)); },
      clear() { localStorage.removeItem(k); },
    };
  }
  const guest = store('community');   // sesión anónima del ranking (la de siempre)
  const account = store('account');   // cuenta con Google o mail
  const listeners = new Set();
  const changed = () => listeners.forEach(fn => { try { fn(); } catch (e) { /* una vista vieja no frena al resto */ } });

  function keep(target, s, old) {
    if (!s || !s.access_token || !s.refresh_token) throw new Error('Sesión incompleta');
    const user = s.user || old?.user || {};
    target.set({
      access_token: s.access_token, refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600),
      user: { id: user.id, email: user.email || '' },
    });
  }

  // Un token vigente; se renueva si vence en menos de un minuto. Las pestañas se turnan con un candado.
  const pending = {};
  function token(target, create) {
    if (pending[target.key]) return pending[target.key];
    const work = async () => {
      const old = target.get();
      if (!old && !create) return null;
      if (old?.expires_at > Date.now() / 1000 + 60) return old.access_token;
      let next = null;
      if (old) {
        try { next = await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: old.refresh_token }); }
        catch (e) {
          if (!(e.status >= 400 && e.status < 500)) throw e;
          target.clear();
          if (target === account) changed();
          if (!create) return null;
        }
      }
      if (!next) next = await post('/auth/v1/signup', { data: {} });
      keep(target, next, old);
      return next.access_token;
    };
    pending[target.key] = (navigator.locks ? navigator.locks.request(target.key, work) : work())
      .finally(() => { delete pending[target.key]; });
    return pending[target.key];
  }

  // ---------------------------------------------------------------- entrar con Google (PKCE)
  const VERIFIER = 'hp1.pkce.' + url;
  const BACK = 'hp1.pkceBack.' + url;
  const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function google() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    localStorage.setItem(VERIFIER, verifier);
    localStorage.setItem(BACK, location.hash || '');
    location.assign(url + '/auth/v1/authorize?' + new URLSearchParams({
      provider: 'google', redirect_to: location.origin + location.pathname,
      code_challenge: challenge, code_challenge_method: 's256',
    }));
  }
  // Botón de Google dentro de la página (Google Identity Services): la ventana de Google
  // muestra la dirección de la app y no la de Supabase. Si no carga, queda la redirección.
  let gisLoad = null;
  function loadGis() {
    if (window.google?.accounts?.id) return Promise.resolve();
    gisLoad = gisLoad || new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => (window.google?.accounts?.id ? resolve() : reject(new Error('sin Google')));
      s.onerror = () => { gisLoad = null; reject(new Error('sin Google')); };
      document.head.append(s);
      setTimeout(() => reject(new Error('Google tardó demasiado')), 8000);
    });
    return gisLoad;
  }
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function googleButton(el, onError) {
    await loadGis();
    // El nonce ata la respuesta de Google a este intento: Google recibe su hash y Supabase lo compara.
    const nonce = b64url(crypto.getRandomValues(new Uint8Array(24)));
    const hashed = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
    window.google.accounts.id.initialize({
      client_id: cfg.googleClientId, nonce: hashed, ux_mode: 'popup', auto_select: false, itp_support: true,
      callback: async ({ credential }) => {
        try {
          keep(account, await post('/auth/v1/token?grant_type=id_token', { provider: 'google', id_token: credential, nonce }));
          lastError = '';
          changed();
        } catch (e) { if (onError) onError(e); }
      },
    });
    window.google.accounts.id.renderButton(el, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'es-419' });
  }

  // Al volver de Google la dirección trae ?code=…: se cambia por la sesión y se limpia la barra
  // antes de que arranque la app, así el ruteo por # no se entera.
  let lastError = '';
  async function finishRedirect() {
    const q = new URLSearchParams(location.search);
    const code = q.get('code');
    const err = q.get('error_description') || q.get('error');
    if (!code && !err) return;
    const verifier = localStorage.getItem(VERIFIER);
    const back = localStorage.getItem(BACK) || '';
    localStorage.removeItem(VERIFIER); localStorage.removeItem(BACK);
    history.replaceState(null, '', location.pathname + back);
    if (err) throw new Error(err);
    if (!verifier) return;
    keep(account, await post('/auth/v1/token?grant_type=pkce', { auth_code: code, code_verifier: verifier }));
  }
  const ready = finishRedirect().catch(e => { lastError = 'No se pudo entrar: ' + (e.message || 'probá de nuevo') + '.'; });

  addEventListener('storage', e => { if (e.key === account.key || e.key === null) changed(); });

  // Si no hay cuenta, «revoked» apaga la sincronización en vez de reintentarla.
  async function accountToken() {
    const t = await token(account, false);
    if (!t) throw Object.assign(new Error('Sin sesión'), { code: 'revoked' });
    return t;
  }

  // Dentro de un iframe (la versión Artifact) no se puede volver de Google: ahí no hay cuenta.
  if (window.self === window.top) {
    window.HP_AUTH = {
      ready,
      google: cfg.google === false ? null : google,
      googleButton: cfg.google !== false && /\.apps\.googleusercontent\.com$/.test(cfg.googleClientId || '') ? googleButton : null,
      email: cfg.email === true,
      // Mail de bienvenida (función «bienvenida» de Supabase). La función lo manda una sola vez.
      async welcome() {
        if (cfg.welcome !== true) return;
        try { await post('/functions/v1/bienvenida', {}, await accountToken()); } catch (e) { /* no es grave: no frena el login */ }
      },
      user: () => account.get()?.user || null,
      error: () => lastError,
      clearError() { lastError = ''; },
      onChange: fn => listeners.add(fn),
      async sendCode(email) { await post('/auth/v1/otp', { email, create_user: true }); },
      async verifyCode(email, code) {
        keep(account, await post('/auth/v1/verify', { type: 'email', email, token: code }));
        lastError = '';
        changed();
      },
      async signOut() {
        const s = account.get();
        account.clear();
        changed();
        if (s) { try { await post('/auth/v1/logout', {}, s.access_token); } catch (e) { /* la sesión igual quedó borrada acá */ } }
      },
      async deleteMyData() { await post('/rest/v1/rpc/hanzi_delete_my_data', {}, await accountToken()); },
      progress: {
        async load() { return call('GET', '/rest/v1/progress?select=doc,body', undefined, await accountToken()); },
        async save(doc, body) { return post('/rest/v1/rpc/hanzi_save_doc', { doc_id: doc, data: body }, await accountToken()); },
        async remove(doc) { return call('DELETE', '/rest/v1/progress?doc=eq.' + encodeURIComponent(doc), undefined, await accountToken()); },
      },
    };
  }

  // ---------------------------------------------------------------- ranking
  const rankingToken = async create => (window.HP_AUTH && await token(account, false)) || token(guest, create);
  const rpc = (name, data, t) => post('/rest/v1/rpc/' + name, data, t);
  window.HP_RANKING = {
    async read() { return rpc('hanzi_community', {}, await rankingToken(false)); },
    async publish(alias, xp, learned) {
      return rpc('hanzi_publish_score', { alias_name: alias, score_xp: xp, learned_count: learned }, await rankingToken(true));
    },
    async remove() {
      const t = await rankingToken(false);
      if (t) await rpc('hanzi_remove_score', {}, t);
    },
  };
})();
