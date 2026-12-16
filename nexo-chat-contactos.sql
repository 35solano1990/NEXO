-- NEXO: conversaciones directas entre usuarios centrales.
-- Ejecutar después de nexo-central.sql. Conserva las conversaciones y mensajes existentes.
begin;
create or replace function public.nexo_chat_can_contact(p_other uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and p_other is distinct from auth.uid()
 and public.nexo_core_active(auth.uid()) and public.nexo_core_active(p_other)
 and exists (
  select 1 from public.nexo_profiles a cross join public.nexo_profiles b
  where a.id=auth.uid() and b.id=p_other and (
   (a.role='developer' and b.role in ('admin','collector')) or
   (b.role='developer' and a.role in ('admin','collector')) or
   (a.role='admin' and b.role='collector' and b.admin_id=a.id) or
   (a.role='collector' and b.role='admin' and a.admin_id=b.id)
  )
 );
$$;
revoke all on function public.nexo_chat_can_contact(uuid) from public,anon,authenticated;
create or replace function public.nexo_chat_contacts()
returns table(id uuid,display_name text,role text)
language sql stable security definer set search_path='' as $$
 select p.id,p.display_name,p.role from public.nexo_profiles p
 where public.nexo_chat_can_contact(p.id) order by p.display_name,p.id;
$$;
create or replace function public.nexo_chat_start(p_other uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); room uuid; first_id uuid; second_id uuid; label text;
begin
 if not public.nexo_chat_can_contact(p_other) then
  raise exception 'No tienes permiso para iniciar esta conversación' using errcode='42501';
 end if;
 first_id:=least(me,p_other); second_id:=greatest(me,p_other);
 -- Serializa la creación de una conversación entre la misma pareja.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(first_id::text||':'||second_id::text,0));
 select r.id into room from public.nexo_chat_rooms r
 where r.active and ((r.admin_id=me and r.collector_id=p_other) or (r.admin_id=p_other and r.collector_id=me))
 order by r.id limit 1;
 if room is not null then return room; end if;
 if exists(select 1 from public.nexo_chat_rooms r where not r.active and ((r.admin_id=me and r.collector_id=p_other) or (r.admin_id=p_other and r.collector_id=me))) then
  raise exception 'La conversación está suspendida' using errcode='42501';
 end if;
 select left(a.display_name||' - '||b.display_name,120) into label
 from public.nexo_profiles a cross join public.nexo_profiles b where a.id=first_id and b.id=second_id;
 insert into public.nexo_chat_rooms(title,admin_id,collector_id)
 values(label,first_id,second_id) returning id into room;
 return room;
end;
$$;
revoke all on function public.nexo_chat_contacts(),public.nexo_chat_start(uuid) from public,anon,authenticated;
grant execute on function public.nexo_chat_contacts(),public.nexo_chat_start(uuid) to authenticated;
-- Mantiene el acceso de cuentas antiguas sin perfil central; si tienen perfil,
-- su suspensión (o la de su administrador) impide acceder a mensajes.
create or replace function public.nexo_chat_member(p_a uuid,p_b uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and auth.uid() in (p_a,p_b)
 and (not exists(select 1 from public.nexo_profiles where id=p_a) or public.nexo_core_active(p_a))
 and (not exists(select 1 from public.nexo_profiles where id=p_b) or public.nexo_core_active(p_b));
$$;
revoke all on function public.nexo_chat_member(uuid,uuid) from public,anon,authenticated;
grant execute on function public.nexo_chat_member(uuid,uuid) to authenticated;
drop policy if exists nexo_rooms_members on public.nexo_chat_rooms;
create policy nexo_rooms_members on public.nexo_chat_rooms for select to authenticated
using (active and public.nexo_chat_member(admin_id,collector_id));
drop policy if exists nexo_messages_members on public.nexo_chat_messages;
create policy nexo_messages_members on public.nexo_chat_messages for select to authenticated
using (exists(select 1 from public.nexo_chat_rooms r where r.id=room_id and r.active and public.nexo_chat_member(r.admin_id,r.collector_id)));
drop policy if exists nexo_messages_send on public.nexo_chat_messages;
create policy nexo_messages_send on public.nexo_chat_messages for insert to authenticated
with check (sender_id=auth.uid() and exists(select 1 from public.nexo_chat_rooms r where r.id=room_id and r.active and public.nexo_chat_member(r.admin_id,r.collector_id)));
commit;
notify pgrst,'reload schema';
