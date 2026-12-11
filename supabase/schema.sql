-- Hanzi por piezas · esquema de Supabase (PostgreSQL)
-- Ejecutar solo en el proyecto de Supabase de Hanzi por piezas.
--
-- Tiene dos partes independientes:
--   1. Progreso en la nube (public.progress): lo de cada cuenta, que solo ella ve.
--      Lo usa la app cuando la persona entra con su cuenta (Google o mail).
--   2. Ranking opcional (hanzi_private.* y funciones public.hanzi_*): guarda solo
--      el alias y los puntos que cada persona decide publicar.
-- El XP, el nivel, la racha y las medallas no se guardan: se calculan de las fichas.
--
-- Cómo usarlo: pegar este archivo entero en el SQL Editor y ejecutar («Run»).
-- Se puede correr más de una vez. Paso a paso: supabase/README.md.

begin;

-- ================================================================ 1. PROGRESO EN LA NUBE
-- El mismo formato que la app ya sabe combinar: 64 documentos «c00»…«c3f» con las fichas
-- ({"v":1,"i":{"好":[estabilidad, dificultad, vence, último repaso, repasos, fallos, editada]}})
-- y uno «meta» con ajustes, días estudiados, favoritos y compañeros.
create table if not exists public.progress (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  doc        text        not null check (doc ~ '^(meta|c[0-9a-f]{2})$'),
  body       jsonb       not null check (jsonb_typeof(body) = 'object' and pg_column_size(body) < 1000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, doc)
);

-- Cada cuenta ve y cambia solo sus filas. Las sesiones anónimas (las del ranking) no guardan progreso.
alter table public.progress enable row level security;
drop policy if exists own_progress on public.progress;
create policy own_progress on public.progress for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));
revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;

-- Guardar un documento. «meta» se reemplaza (la app ya lo combinó antes de subirlo).
-- En las fichas gana la editada más tarde: un dispositivo atrasado no pisa a uno al día.
create or replace function public.hanzi_save_doc(doc_id text, data jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  merged jsonb;
  k      text;
  v      jsonb;
begin
  if uid is null then raise exception 'Se necesita una sesión'; end if;
  if jsonb_typeof(data) is distinct from 'object' then raise exception 'Documento inválido'; end if;
  if doc_id <> 'meta' then
    select coalesce(body -> 'i', '{}'::jsonb) into merged
      from public.progress where user_id = uid and doc = doc_id for update;
    merged := coalesce(merged, '{}'::jsonb);
    for k, v in select * from jsonb_each(case when jsonb_typeof(data -> 'i') = 'object' then data -> 'i' else '{}'::jsonb end) loop
      if jsonb_typeof(v) = 'array' and (not merged ? k
         or coalesce((v ->> 6)::float8, (v ->> 3)::float8, 0)
          > coalesce((merged -> k ->> 6)::float8, (merged -> k ->> 3)::float8, 0)) then
        merged := merged || jsonb_build_object(k, v);
      end if;
    end loop;
    data := jsonb_build_object('v', 1, 'i', merged);
  end if;
  insert into public.progress (user_id, doc, body) values (uid, doc_id, data)
    on conflict (user_id, doc) do update set body = excluded.body, updated_at = now();
  return true;
end $$;

-- «Borrar mis datos de la nube»: el progreso y, si lo había, el puntaje del ranking.
create or replace function public.hanzi_delete_my_data() returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Se necesita una sesión'; end if;
  delete from public.progress where user_id = auth.uid();
  perform hanzi_private.remove_score();
  return true;
end $$;

revoke all on function public.hanzi_save_doc(text, jsonb), public.hanzi_delete_my_data() from public, anon;
grant execute on function public.hanzi_save_doc(text, jsonb), public.hanzi_delete_my_data() to authenticated;

-- Mail de bienvenida: una fila por cuenta a la que ya se le mandó (lo usa la función «bienvenida»).
-- La crea la propia persona con su sesión; no se puede borrar, así no se reenvía.
create table if not exists public.welcome (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);
alter table public.welcome enable row level security;
drop policy if exists own_welcome on public.welcome;
create policy own_welcome on public.welcome for insert to authenticated
  with check ((select auth.uid()) = user_id);
revoke all on public.welcome from anon, authenticated;
grant insert on public.welcome to authenticated;

-- ================================================================ 2. RANKING OPCIONAL
-- No toca el progreso: la app manda alias, XP y cantidad de fichas, y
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
