# Supabase

Un solo archivo, [`schema.sql`](schema.sql), con dos partes independientes:

- **Progreso personal**: fichas, favoritos, días de estudio y ajustes. **Todavía
  no está conectado a la app**: hoy el progreso vive en el navegador.
- **Ranking opcional**: alias y puntos que cada persona decide publicar. La app ya
  lo usa (`app/community.js`) cuando se completa `app/community-config.js`.
 Diagrama: [docs/supabase-esquema.svg](../docs/supabase-esquema.svg).

## Crear el proyecto

1. Crear un proyecto **nuevo** de Supabase, solo para esta app (no mezclarlo con
   otros datos: la clave pública de la app queda a la vista en el navegador).
2. Authentication → Sign In / Providers → activar **Anonymous sign-ins**.
3. SQL Editor → pegar [`schema.sql`](schema.sql) y ejecutar.
4. Anotar la **Project URL** y la **clave publicable** (`sb_publishable_…`,
   Settings → API) y ponerlas en `app/community-config.js`: con eso ya funciona
   el ranking. La `service_role` key no se usa ni se comparte.

## Qué falta en la app

- Iniciar sesión anónima al abrir y guardar la sesión.
- Subir y bajar `cards`, `favorites`, `study_days` y `profiles`, reemplazando el
  módulo de sincronización actual (`attachSync` en `app/app.js`), que ya combina
  por «gana lo más nuevo».
- Opción de convertir la sesión anónima en cuenta (mail o Google) para no perder
  el progreso al cambiar de dispositivo.
- «Reiniciar progreso»: borrar las filas propias y guardar `reset_at`.

## A tener en cuenta

- El plan gratis pausa el proyecto tras varios días sin uso; confirmar el límite
  vigente al crearlo.
- Las reglas de seguridad (RLS) hacen que cada persona vea solo sus filas.
  Probarlas con dos sesiones distintas antes de publicar.
- `schema.sql` no se ejecutó todavía contra una base real: revisarlo en el primer uso.
