// Proyecto de Supabase de la app (paso a paso en supabase/README.md).
// Solo datos públicos: la URL, la clave PUBLICABLE y el ID de cliente de Google.
// La clave secreta (service_role / sb_secret_…) y el secreto de Google nunca van acá.
window.HP_COMMUNITY = {
  url: 'https://hwcmnupflhdlvoecsqip.supabase.co',
  key: 'sb_publishable_N0fpSr3ZAOrbHJQLuuIcBQ_2lVel8xt',
  google: true,     // entrar con Google
  // Con el ID, el botón es el oficial de Google y su ventana muestra la dirección de la app.
  googleClientId: '760944120955-75ntd5qkeb23ob5bre3fgj0degsijoah.apps.googleusercontent.com',
  email: false,     // código por mail: necesita SMTP propio (supabase/README.md, paso 7)
  welcome: false,   // mail de bienvenida: necesita la función «bienvenida» (supabase/README.md, paso 8)
};
