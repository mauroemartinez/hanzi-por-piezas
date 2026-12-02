// El ranking va aparte del progreso. La sesión se crea al publicar por primera vez.
(() => {
  'use strict';
  const { url, key } = window.HP_COMMUNITY || {};
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url || '') || !/^sb_publishable_[\w-]+$/.test(key || '')) return;
  const storageKey = 'hp1.community.' + url;
  const stored = () => JSON.parse(localStorage.getItem(storageKey) || 'null');
  let authPending;

  async function post(path, data = {}, token) {
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = await fetch(url + path, {
      method: 'POST', headers, body: JSON.stringify(data), signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error('Comunidad: HTTP ' + r.status);
    return r.json();
  }

  function session(create) {
    if (authPending) return authPending;
    const work = async () => {
      const old = stored();
      if (!old && !create) return null;
      if (old?.expires_at > Date.now() / 1000 + 60) return old.access_token;
      const next = old
        ? await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: old.refresh_token })
        : await post('/auth/v1/signup', { data: {} });
      if (!next.access_token || !next.refresh_token) throw new Error('Sesión incompleta');
      localStorage.setItem(storageKey, JSON.stringify({
        access_token: next.access_token, refresh_token: next.refresh_token,
        expires_at: next.expires_at || Date.now() / 1000 + next.expires_in,
      }));
      return next.access_token;
    };
    authPending = (navigator.locks ? navigator.locks.request(storageKey, work) : work())
      .finally(() => { authPending = null; });
    return authPending;
  }

  const rpc = (name, data, token) => post('/rest/v1/rpc/' + name, data, token);
  window.HP_RANKING = {
    async read() { return rpc('hanzi_community', {}, await session(false)); },
    async publish(alias, xp, learned) {
      return rpc('hanzi_publish_score', { alias_name: alias, score_xp: xp, learned_count: learned }, await session(true));
    },
    async remove() {
      const token = await session(false);
      if (token) await rpc('hanzi_remove_score', {}, token);
    },
  };
})();
