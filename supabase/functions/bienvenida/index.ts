// Mail de bienvenida de Hanzi por piezas. La app lo pide al entrar por primera vez en un
// navegador; la tabla public.welcome hace que a cada cuenta le llegue una sola vez.
// Secretos (Edge Functions → Secrets): RESEND_API_KEY y, opcional, WELCOME_FROM.
// Paso a paso: supabase/README.md, paso 8.
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('WELCOME_FROM') ?? 'Hanzi por piezas <hola@globalaize.com>';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const APP = 'https://mauroemartinez.github.io/hanzi-por-piezas/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const html = (name: string) => `<!doctype html><html lang="es"><body style="margin:0;background:#0b1626;font-family:Arial,sans-serif;color:#eef0ec">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
  <p style="font-size:40px;margin:0;line-height:1.1">欢迎！</p>
  <p style="margin:4px 0 0;color:#9fb0c8">huānyíng</p>
  <h1 style="font-size:22px;margin:16px 0 8px">¡Te damos la bienvenida${name ? ', ' + name : ''}!</h1>
  <p style="line-height:1.6">Tu cuenta de <b>Hanzi por piezas</b> ya está lista. Tu progreso se guarda solo y lo seguís en
  el celu o en la compu: entrá con la misma cuenta de Google y listo.</p>
  <p style="line-height:1.6">Un consejo para empezar: pocos minutos todos los días rinden más que una hora de vez en cuando.
  Los repasos aparecen justo antes de que se te olviden.</p>
  <p style="margin:28px 0"><a href="${APP}" style="background:#3fb6e8;color:#0b1626;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Abrir Hanzi por piezas</a></p>
  <p style="font-size:12px;color:#9fb0c8;line-height:1.5">Te llega este mail una sola vez, porque creaste una cuenta. No mandamos publicidad.
  <a href="${APP}privacidad.html" style="color:#7cc8ee">Privacidad</a></p>
</div></body></html>`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ sent: false }, 405);
  const apikey = req.headers.get('apikey') ?? '';
  const authorization = req.headers.get('Authorization') ?? '';
  // Quién es lo dice Supabase a partir de la sesión: no se confía en nada que mande el navegador.
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey, Authorization: authorization } });
  if (!who.ok) return json({ sent: false, why: 'sin sesión' }, 401);
  const user = await who.json();
  if (!user?.email || user.is_anonymous) return json({ sent: false, why: 'sin mail' });
  // Una sola vez por cuenta: si la fila ya existe, la base responde 409.
  const mark = await fetch(`${SUPABASE_URL}/rest/v1/welcome`, {
    method: 'POST',
    headers: { apikey, Authorization: authorization, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: '{}',
  });
  if (mark.status === 409) return json({ sent: false, why: 'ya enviado' });
  if (!mark.ok) return json({ sent: false, why: 'no se pudo registrar' }, 500);
  const name = String(user.user_metadata?.given_name ?? user.user_metadata?.name ?? '').split(' ')[0].slice(0, 40)
    .replace(/[<>&"]/g, '');
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM, to: [user.email],
      subject: '欢迎 huānyíng · Te damos la bienvenida a Hanzi por piezas',
      html: html(name),
    }),
  });
  return sent.ok ? json({ sent: true }) : json({ sent: false, why: 'el envío falló' }, 502);
});
