insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('carla-arte-obras', 'carla-arte-obras', false, 2000000,
        array['image/png', 'image/jpeg', 'image/webp', 'image/avif']);

create policy "Carla Arte editores leen imágenes"
on storage.objects for select to authenticated
using (bucket_id = 'carla-arte-obras' and exists (
  select 1 from public.carla_arte_editores where usuario = (select auth.uid())
));

create policy "Carla Arte editores suben imágenes"
on storage.objects for insert to authenticated
with check (bucket_id = 'carla-arte-obras' and exists (
  select 1 from public.carla_arte_editores where usuario = (select auth.uid())
));

create policy "Carla Arte visitantes leen imágenes publicadas"
on storage.objects for select to anon, authenticated
using (bucket_id = 'carla-arte-obras' and exists (
  select 1 from public.carla_arte_contenido as pagina
  where pagina.estado = 'publicado' and (
    pagina.contenido->>'portada' = 'storage:' || storage.objects.name
    or exists (
      select 1 from jsonb_array_elements(pagina.contenido->'piezas') as pieza
      where pieza->>'imagen' = 'storage:' || storage.objects.name and (
        pieza->>'porfolio' is distinct from 'false'
        or (pagina.contenido->'tienda') ? (pieza->>'archivo')
      )
    )
  )
));

create function public.carla_arte_publicar(revision_esperada bigint)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  borrador jsonb;
begin
  select contenido into borrador
  from public.carla_arte_contenido
  where estado = 'borrador' and revision = revision_esperada
  for update;

  if not found then
    return false;
  end if;

  update public.carla_arte_contenido
  set contenido = borrador, revision = revision + 1, actualizado = now()
  where estado = 'publicado';

  return found;
end;
$$;

revoke all on function public.carla_arte_publicar(bigint) from public, anon, authenticated;
grant execute on function public.carla_arte_publicar(bigint) to authenticated;
