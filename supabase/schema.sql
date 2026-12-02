-- Hanzi por piezas · esquema de Supabase (PostgreSQL)
-- Ejecutar solo en el proyecto de Supabase de Hanzi por piezas.
--
-- Tiene dos partes independientes:
--   1. Progreso personal (public.*): lo de cada persona, que solo ella ve.
--      Todavía no está conectado a la app.
--   2. Ranking opcional (hanzi_private.* y funciones public.hanzi_*): guarda solo
--      el alias y los puntos que cada persona decide publicar. Lo usa app/community.js.
-- El XP, el nivel, la racha y las medallas no se guardan: se calculan de las fichas.
-- Diagrama: docs/supabase-esquema.svg
--
-- Cómo usarlo: en un proyecto NUEVO de Supabase, activar «Anonymous sign-ins»
-- (Authentication → Sign In / Providers) y pegar este archivo en el SQL Editor.
-- Se puede correr más de una vez.

begin;

-- ================================================================ 1. PROGRESO PERSONAL

-- ---------------------------------------------------------------- ajustes
create table if not exists public.profiles (
  user_id             uuid primary key references auth.users (id) on delete cascade,
  settings            jsonb       not null default '{}'::jsonb,  -- lang, newPerDay, autoAudio, simple, pieces, write
  settings_updated_at timestamptz not null default now(),
  reset_at            timestamptz,                               -- último «Reiniciar progreso»
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------- progreso
-- Los mismos 7 campos que la app guarda por ficha (ver validRec en app/app.js).
create table if not exists public.cards (
  user_id        uuid        not null references auth.users (id) on delete cascade,
  hanzi          text        not null check (char_length(hanzi) between 1 and 24),
  stability      real        not null check (stability >= 0),
  difficulty     real        not null check (difficulty between 0 and 10),
  due_at         timestamptz not null,
  last_review_at timestamptz not null,
  reps           smallint    not null check (reps >= -1),        -- -1: olvidada a propósito
  lapses         smallint    not null check (lapses >= 0),
  edited_at      timestamptz not null,                           -- gana la versión más nueva
  primary key (user_id, hanzi)
);
-- Para pedir solo lo que cambió desde la última sincronización.
create index if not exists cards_user_edited_idx on public.cards (user_id, edited_at);

-- ---------------------------------------------------------------- favoritos
create table if not exists public.favorites (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  hanzi      text        not null check (char_length(hanzi) between 1 and 24),
  is_on      boolean     not null,                               -- desmarcar no borra la fila
  changed_at timestamptz not null,
  primary key (user_id, hanzi)
);

-- ---------------------------------------------------------------- días estudiados
-- Una fila por día de estudio (el día cambia a las 4 de la mañana, lo decide la app).
create table if not exists public.study_days (
  user_id   uuid     not null references auth.users (id) on delete cascade,
  day       date     not null,
  new_count smallint not null default 0 check (new_count >= 0),  -- ítems nuevos de ese día
  primary key (user_id, day)
);

-- ---------------------------------------------------------------- reportes (opcional)
create table if not exists public.error_reports (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete set null,
  hanzi      text check (char_length(hanzi) <= 24),
  message    text        not null check (char_length(message) between 3 and 2000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- gana lo más nuevo
-- Dos dispositivos pueden subir la misma ficha: una versión vieja nunca pisa a una nueva.
create or replace function public.keep_newest() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'cards' and new.edited_at <= old.edited_at then return null; end if;
  if tg_table_name = 'favorites' and new.changed_at <= old.changed_at then return null; end if;
  if tg_table_name = 'profiles' and new.settings_updated_at < old.settings_updated_at then
    new.settings := old.settings;
    new.settings_updated_at := old.settings_updated_at;
  end if;
  return new;
end $$;

drop trigger if exists cards_keep_newest on public.cards;
create trigger cards_keep_newest before update on public.cards
  for each row execute function public.keep_newest();
drop trigger if exists favorites_keep_newest on public.favorites;
create trigger favorites_keep_newest before update on public.favorites
  for each row execute function public.keep_newest();
drop trigger if exists profiles_keep_newest on public.profiles;
create trigger profiles_keep_newest before update on public.profiles
  for each row execute function public.keep_newest();

-- study_days: al combinar, queda la cuenta más alta del día.
create or replace function public.keep_highest_count() returns trigger
language plpgsql as $$
begin
  new.new_count := greatest(new.new_count, old.new_count);
  return new;
end $$;
drop trigger if exists study_days_keep_highest on public.study_days;
create trigger study_days_keep_highest before update on public.study_days
  for each row execute function public.keep_highest_count();

-- ---------------------------------------------------------------- seguridad
-- Cada persona ve y modifica solo sus filas. Sin estas reglas, nadie accede a nada.
alter table public.profiles      enable row level security;
alter table public.cards         enable row level security;
alter table public.favorites     enable row level security;
alter table public.study_days    enable row level security;
alter table public.error_reports enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'cards', 'favorites', 'study_days'] loop
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format(
      'create policy own_rows on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Reportes: cualquiera con sesión puede mandar uno; nadie los lee desde la app
-- (se leen desde el panel de Supabase).
drop policy if exists send_report on public.error_reports;
create policy send_report on public.error_reports for insert to authenticated
  with check (user_id is null or (select auth.uid()) = user_id);

-- ================================================================ 2. RANKING OPCIONAL
-- No toca las tablas de progreso: la app manda alias, XP y cantidad de fichas, y
-- la base valida el rango. Salir del ranking borra la fila.

create schema if not exists hanzi_private;
revoke all on schema hanzi_private from public;
grant usage on schema hanzi_private to anon, authenticated;

create table if not exists hanzi_private.scores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alias text not null check (alias = btrim(alias) and char_length(alias) between 2 and 24
    and alias ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _-]+$' and alias ~ '[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ]'),
  learned integer not null check (learned between 1 and 13141),
  xp integer not null check (xp between 10 * learned and 70 * learned)
);
alter table hanzi_private.scores enable row level security;
revoke all on hanzi_private.scores from public, anon, authenticated;
create index if not exists hanzi_scores_xp_idx on hanzi_private.scores (xp desc);

-- La lectura pública devuelve un resumen y 20 puestos. Los UUID quedan en la tabla privada.
create or replace function hanzi_private.community() returns jsonb
language sql stable security definer set search_path = ''
as $sql$
  with ranked as (
    select *, rank() over (order by xp desc) as position from hanzi_private.scores
  ), top as (
    select * from ranked order by xp desc, alias, user_id limit 20
  )
  select jsonb_build_object(
    'players', count(*), 'xp', coalesce(sum(xp), 0), 'learned', coalesce(sum(learned), 0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('alias', alias, 'xp', xp, 'position', position)
      order by xp desc, alias, user_id) from top), '[]'::jsonb),
    'mine', (select jsonb_build_object('alias', alias, 'xp', xp, 'position', position)
      from ranked where user_id = (select auth.uid()))
  ) from ranked;
$sql$;

create or replace function hanzi_private.publish_score(alias_name text, score_xp integer, learned_count integer)
returns boolean language plpgsql security definer set search_path = ''
as $sql$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception 'Se necesita una sesión'; end if;
  insert into hanzi_private.scores(user_id, alias, xp, learned)
  values (owner_id, btrim(alias_name), score_xp, learned_count)
  on conflict (user_id) do update set alias = excluded.alias, xp = excluded.xp, learned = excluded.learned;
  return true;
end;
$sql$;

create or replace function hanzi_private.remove_score()
returns boolean language plpgsql security definer set search_path = ''
as $sql$
begin
  if auth.uid() is null then raise exception 'Se necesita una sesión'; end if;
  delete from hanzi_private.scores where user_id = (select auth.uid());
  return true;
end;
$sql$;

create or replace function public.hanzi_community() returns jsonb
language sql stable security invoker set search_path = '' as $sql$ select hanzi_private.community(); $sql$;
create or replace function public.hanzi_publish_score(alias_name text, score_xp integer, learned_count integer) returns boolean
language sql security invoker set search_path = '' as $sql$ select hanzi_private.publish_score(alias_name, score_xp, learned_count); $sql$;
create or replace function public.hanzi_remove_score() returns boolean
language sql security invoker set search_path = '' as $sql$ select hanzi_private.remove_score(); $sql$;

revoke all on function public.hanzi_community(), hanzi_private.community(),
  public.hanzi_publish_score(text, integer, integer), hanzi_private.publish_score(text, integer, integer),
  public.hanzi_remove_score(), hanzi_private.remove_score() from public, anon, authenticated;
grant execute on function public.hanzi_community(), hanzi_private.community() to anon, authenticated;
grant execute on function public.hanzi_publish_score(text, integer, integer), hanzi_private.publish_score(text, integer, integer),
  public.hanzi_remove_score(), hanzi_private.remove_score() to authenticated;

commit;
