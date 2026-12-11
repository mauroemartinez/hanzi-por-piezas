# Supabase: cuentas, progreso en la nube y ranking

Un solo archivo, [`schema.sql`](schema.sql), con dos partes independientes:

- **Progreso en la nube** (`public.progress`): quien entra con Google (o con un
  código por mail) guarda sus fichas, ajustes, días y favoritos, y los ve en
  cualquier dispositivo. Cada cuenta ve solo lo suyo.
- **Ranking opcional**: alias y puntos que cada persona decide publicar. Para
  publicar hay que entrar con la cuenta; mirar el ranking no lo pide.

La app habla directo con la API de Supabase desde `app/community.js`, sin
librerías. Solo necesita la **Project URL** y la **clave publicable**, que van
en `app/community-config.js` y quedan a la vista en el navegador: por eso el
proyecto es solo para esta app.

> **Nunca** se usa ni se comparte la clave `service_role` / `secret`, ni el
> *Client secret* de Google, ni la contraseña de la base. Quedan en los paneles
> de Supabase y de Google.

## Paso a paso

### 1. Crear el proyecto

1. Entrá a <https://supabase.com> con la cuenta que vayas a usar para la app
   (conviene un mail aparte del de otros proyectos).
2. **New project**. Nombre: `hanzi-por-piezas`. Región: **South America (São
   Paulo)**. Generá la contraseña de la base y guardala en tu gestor de
   contraseñas (la app no la usa).
3. Esperá a que termine de crearse (un par de minutos).

### 2. Crear las tablas

1. Menú izquierdo → **SQL Editor** → **New query**.
2. Pegá el contenido entero de [`schema.sql`](schema.sql) y tocá **Run**.
3. Tiene que decir *Success. No rows returned*. Se puede volver a correr sin
   romper nada (por ejemplo, cuando el archivo cambie).

### 3. Sesiones anónimas: dejalas apagadas

Con las cuentas activas, publicar en el ranking pide entrar, así cada puntaje
es de una persona y hay menos lugar para bots. **Allow anonymous sign-ins**
queda apagado. (Solo hace falta si se usa el ranking sin cuentas, por ejemplo
en la versión Artifact.)

### 4. Entrar con Google

Esto se hace en dos lados: Google entrega un *Client ID* y un *Client secret*, y
Supabase los usa.

1. En Supabase: **Authentication** → **Sign In / Providers** → **Google**.
   Copiá la **Callback URL** que muestra (algo como
   `https://abcd1234.supabase.co/auth/v1/callback`). No cierres la pestaña.
2. En <https://console.cloud.google.com>: arriba, el selector de proyectos →
   **New project** → nombre `Hanzi por piezas` → **Create**, y seleccionalo.
3. Menú → **Google Auth Platform** (o *APIs & Services → OAuth consent
   screen*) → **Get started**:
   - App name: `Hanzi por piezas`. User support email: el tuyo de la app.
   - Audience: **External**.
   - Contact information: tu mail. Aceptá y **Create**.
   - En **Branding** (Desarrollo de la marca): **no subas logo** (si lo subís, Google
     pide verificar la app). Página principal:
     `https://mauroemartinez.github.io/hanzi-por-piezas/`. Política de privacidad:
     `https://mauroemartinez.github.io/hanzi-por-piezas/privacidad.html`. Condiciones:
     `https://mauroemartinez.github.io/hanzi-por-piezas/privacidad.html#condiciones`.
     Dominios autorizados: `mauroemartinez.github.io` y el de tu proyecto
     (`xxxxxxxx.supabase.co`).
4. **Clients** → **Create client** → Application type **Web application** →
   nombre `Hanzi web`:
   - **Authorized JavaScript origins**: `https://mauroemartinez.github.io`
   - **Authorized redirect URIs**: la Callback URL del paso 1.
   - **Create**. Copiá el **Client ID** y el **Client secret**.
5. **Audience** → **Publish app** (pasa de *Testing* a *In production*). Con los
   permisos básicos (mail y nombre) Google no pide verificación; sin publicar,
   solo pueden entrar los mails que agregues como *test users*.
6. Volvé a Supabase (paso 1): activá **Enable Sign in with Google**, pegá el
   Client ID y el Client secret → **Save**.

### 5. Direcciones permitidas

**Authentication** → **URL Configuration**:

- **Site URL**: `https://mauroemartinez.github.io/hanzi-por-piezas/`
- **Redirect URLs** → **Add URL**, una por una:
  - `https://mauroemartinez.github.io/hanzi-por-piezas/**`
  - `http://localhost:8765/**` (para probar en la compu)

### 6. Pasar las claves a la app

**Project Settings** → **API Keys** (y **Data API** para la URL). Copiá:

- **Project URL**: `https://xxxxxxxx.supabase.co`
- **Publishable key**: empieza con `sb_publishable_`

Van en `app/community-config.js`:

```js
window.HP_COMMUNITY = {
  url: 'https://xxxxxxxx.supabase.co',
  key: 'sb_publishable_…',
  google: true,   // botón «Entrar con Google»
  email: false,   // código por mail: ver el paso 7
};
```

Con eso, Ajustes → «Guardar tu progreso» muestra **Entrar con Google**, y Perfil
muestra el ranking.

### 7. (Opcional) Entrar con un código por mail

Para quien no quiera usar Google. Hace falta un servicio de envío propio, porque
el que trae Supabase **solo manda mails a los miembros del equipo del proyecto**
y con un límite de pocos por hora.

1. Creá una cuenta en un servicio SMTP (por ejemplo [Resend](https://resend.com),
   que tiene plan gratis) y verificá un dominio tuyo (te pide agregar unos
   registros DNS).
2. Supabase → **Authentication** → **Emails** → **SMTP Settings** → activá
   **Custom SMTP** y completá host, puerto, usuario, contraseña y remitente con
   los datos del servicio.
3. En **Emails** → **Templates**, en **Magic Link** y en **Confirm signup**,
   cambiá el cuerpo para que muestre el código:

   ```html
   <h2>Tu código para Hanzi por piezas</h2>
   <p>Escribilo en la app: <strong>{{ .Token }}</strong></p>
   <p>Vence en una hora. Si no lo pediste, ignorá este mail.</p>
   ```

4. En `app/community-config.js`, `email: true`.

## Cómo funciona

- **Entrar con Google** usa el flujo PKCE: la app manda a Google, Google vuelve a
  la página con `?code=…`, y `community.js` lo cambia por una sesión antes de que
  arranque la app. La sesión se guarda en `localStorage` (`hp1.account.<url>`) y
  se renueva sola.
- **Progreso**: la app usa la misma sincronización que ya tenía (64 documentos
  `c00`…`c3f` con las fichas y uno `meta`). Al entrar, baja lo de la cuenta, lo
  combina con lo del navegador (de cada ficha gana la editada más tarde) y sube lo
  que falte. La función `hanzi_save_doc` aplica la misma regla en el servidor,
  así un dispositivo atrasado no pisa a otro.
- **Invitación en Hoy**: a quien no entró, Hoy le ofrece crear la cuenta (si
  empieza) o subir lo que ya estudió en ese navegador (si ya tiene fichas). Con
  un toque en «Entrar con Google» se registra y lo de ese navegador se sube solo;
  la primera vez un aviso confirma cuántas fichas quedaron en la cuenta. «Ahora
  no» o «Seguir sin cuenta» la esconden dos semanas.
- **Cerrar sesión** deja de sincronizar; lo estudiado queda en ese navegador.
  **Borrar mis datos de la nube** borra el progreso y el puntaje del ranking, y
  cierra la sesión.
- Las sesiones anónimas del ranking no pueden guardar progreso (lo impide la
  regla de seguridad de `progress`).

## A tener en cuenta

- El plan gratis **pausa el proyecto tras una semana sin uso**. Mientras esté
  pausado, la app sigue andando con el progreso del navegador; se reactiva desde
  el panel.
- Antes de anunciar el ranking a mucha gente, revisá los límites de alta
  (**Authentication → Rate Limits**) y considerá activar CAPTCHA.
- La cuenta de Supabase no se puede borrar desde la app (hace falta la clave
  secreta). Si alguien lo pide, se borra desde **Authentication → Users**.
