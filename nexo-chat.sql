-- NEXO | Mensajería privada. Ejecutar en Supabase SQL Editor como propietario.
begin;
create table if not exists public.nexo_chat_rooms (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  route_ref text,
  admin_id uuid not null references auth.users(id),
  collector_id uuid not null references auth.users(id),
  active boolean not null default true,
  check (admin_id <> collector_id)
);
create table if not exists public.nexo_chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.nexo_chat_rooms(id),
  sender_id uuid not null default auth.uid() references auth.users(id),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists nexo_chat_messages_room_time on public.nexo_chat_messages(room_id,created_at desc,id);
alter table public.nexo_chat_rooms enable row level security;
alter table public.nexo_chat_messages enable row level security;
revoke all on public.nexo_chat_rooms,public.nexo_chat_messages from public,anon,authenticated;
grant select on public.nexo_chat_rooms,public.nexo_chat_messages to authenticated;
grant insert (room_id,body) on public.nexo_chat_messages to authenticated;
drop policy if exists nexo_rooms_members on public.nexo_chat_rooms;
create policy nexo_rooms_members on public.nexo_chat_rooms for select to authenticated
using (active and (auth.uid()=admin_id or auth.uid()=collector_id));
drop policy if exists nexo_messages_members on public.nexo_chat_messages;
create policy nexo_messages_members on public.nexo_chat_messages for select to authenticated
using (exists (select 1 from public.nexo_chat_rooms r where r.id=room_id and r.active and (auth.uid()=r.admin_id or auth.uid()=r.collector_id)));
drop policy if exists nexo_messages_send on public.nexo_chat_messages;
create policy nexo_messages_send on public.nexo_chat_messages for insert to authenticated
with check (sender_id=auth.uid() and exists (select 1 from public.nexo_chat_rooms r where r.id=room_id and r.active and (auth.uid()=r.admin_id or auth.uid()=r.collector_id)));
commit;

-- Crear los usuarios con Authentication > Users, no desde el repositorio.
-- Ejemplo de conversación: sustituir ambos correos por cuentas existentes.
-- insert into public.nexo_chat_rooms(title, admin_id, collector_id)
-- select 'Administración / Cobrador', a.id, c.id
-- from auth.users a cross join auth.users c
-- where lower(a.email)=lower('administrador@example.invalid')
--   and lower(c.email)=lower('cobrador@example.invalid');
-- Suspender una conversación: update public.nexo_chat_rooms set active=false where id='UUID';
