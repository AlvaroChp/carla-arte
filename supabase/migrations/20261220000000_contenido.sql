create table public.carla_arte_editores (
  usuario uuid primary key references auth.users (id) on delete cascade
);

alter table public.carla_arte_editores enable row level security;
revoke all on public.carla_arte_editores from public, anon, authenticated;
grant select on public.carla_arte_editores to authenticated;

create policy "Cada editor puede consultar su autorización"
on public.carla_arte_editores for select to authenticated
using (usuario = (select auth.uid()));

create table public.carla_arte_contenido (
  estado text primary key check (estado in ('borrador', 'publicado')),
  contenido jsonb not null check (jsonb_typeof(contenido) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  actualizado timestamptz not null default now()
);

alter table public.carla_arte_contenido enable row level security;
revoke all on public.carla_arte_contenido from public, anon, authenticated;
grant select on public.carla_arte_contenido to anon, authenticated;
grant insert, update on public.carla_arte_contenido to authenticated;

create policy "Cualquier visitante puede leer el contenido publicado"
on public.carla_arte_contenido for select to anon, authenticated
using (estado = 'publicado');

create policy "Los editores pueden leer el borrador"
on public.carla_arte_contenido for select to authenticated
using (exists (
  select 1 from public.carla_arte_editores
  where usuario = (select auth.uid())
));

create policy "Los editores pueden crear contenido"
on public.carla_arte_contenido for insert to authenticated
with check (exists (
  select 1 from public.carla_arte_editores
  where usuario = (select auth.uid())
));

create policy "Los editores pueden actualizar contenido"
on public.carla_arte_contenido for update to authenticated
using (exists (
  select 1 from public.carla_arte_editores
  where usuario = (select auth.uid())
))
with check (exists (
  select 1 from public.carla_arte_editores
  where usuario = (select auth.uid())
));
