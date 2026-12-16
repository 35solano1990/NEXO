-- NEXO: cuentas centralizadas y GPS. No modifica las tablas del chat.
begin;
create table if not exists public.nexo_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 100),
  role text not null check (role in ('developer','admin','collector')),
  admin_id uuid references public.nexo_profiles(id),
  active boolean not null default true,
  photo text check (photo is null or (char_length(photo)<=220000 and photo ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$')),
  check ((role='collector' and admin_id is not null and admin_id<>id) or (role<>'collector' and admin_id is null))
);
create index if not exists nexo_profiles_admin on public.nexo_profiles(admin_id);
create table if not exists public.nexo_positions (
  collector_id uuid primary key references public.nexo_profiles(id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy double precision check (accuracy between 0 and 1000000),
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.nexo_profiles enable row level security;
alter table public.nexo_positions enable row level security;
revoke all on public.nexo_profiles,public.nexo_positions from public,anon,authenticated;
grant select on public.nexo_profiles,public.nexo_positions to authenticated;

create or replace function public.nexo_core_active(who uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from public.nexo_profiles p
  where p.id=who and p.active
  and (p.role<>'collector' or exists (
    select 1 from public.nexo_profiles a where a.id=p.admin_id and a.role='admin' and a.active
  ))
 );
$$;
create or replace function public.nexo_core_visible(who uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.nexo_core_active(auth.uid()) and exists (
 select 1 from public.nexo_profiles me join public.nexo_profiles target on target.id=who
 where me.id=auth.uid() and (
 me.id=target.id or me.role='developer' or
 (me.role='admin' and target.role='collector' and target.admin_id=me.id)
 ));
$$;
revoke all on function public.nexo_core_active(uuid),public.nexo_core_visible(uuid) from public,anon,authenticated;
grant execute on function public.nexo_core_visible(uuid) to authenticated;

drop policy if exists nexo_core_profile_read on public.nexo_profiles;
create policy nexo_core_profile_read on public.nexo_profiles for select to authenticated
using (public.nexo_core_visible(id));
-- GPS is readable only for authorized participants while its location is fresh.
-- Collector suspension or administrator suspension immediately blocks location visibility.
create or replace function public.nexo_core_gps_visible(who uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.nexo_core_visible(who) and public.nexo_core_active(who);
$$;
revoke all on function public.nexo_core_gps_visible(uuid) from public,anon,authenticated;
grant execute on function public.nexo_core_gps_visible(uuid) to authenticated;
drop policy if exists nexo_core_gps_read on public.nexo_positions;
create policy nexo_core_gps_read on public.nexo_positions for select to authenticated
using (public.nexo_core_gps_visible(collector_id) and updated_at > now()-interval '2 minutes');

create or replace function public.nexo_publish_gps(p_lat double precision,p_lng double precision,p_accuracy double precision)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.nexo_core_active(auth.uid()) or not exists (select 1 from public.nexo_profiles where id=auth.uid() and role='collector') then
  raise exception 'Acceso GPS no autorizado' using errcode='42501';
 end if;
 if p_lat is null or p_lng is null or not (p_lat between -90 and 90 and p_lng between -180 and 180) or (p_accuracy is not null and not (p_accuracy between 0 and 1000000)) then
  raise exception 'Coordenadas no válidas';
 end if;
 insert into public.nexo_positions(collector_id,lat,lng,accuracy,updated_at)
 values(auth.uid(),p_lat,p_lng,p_accuracy,clock_timestamp())
 on conflict(collector_id) do update set lat=excluded.lat,lng=excluded.lng,accuracy=excluded.accuracy,updated_at=excluded.updated_at
 where public.nexo_positions.updated_at < clock_timestamp()-interval '4 seconds';
end;
$$;
create or replace function public.nexo_stop_gps()
returns void language sql security definer set search_path='' as $$
 delete from public.nexo_positions where collector_id=auth.uid();
$$;
create or replace function public.nexo_save_photo(p_photo text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.nexo_core_active(auth.uid()) then raise exception 'Acceso no autorizado' using errcode='42501'; end if;
 update public.nexo_profiles set photo=p_photo where id=auth.uid();
end;
$$;
-- Associates EXISTING Supabase Auth users, never creates passwords or exposes auth.users.
create or replace function public.nexo_assign_user(p_email text,p_name text,p_role text,p_admin uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare me public.nexo_profiles%rowtype; target uuid;
begin
 select * into me from public.nexo_profiles where id=auth.uid();
 if not public.nexo_core_active(auth.uid()) or me.role not in ('developer','admin') then raise exception 'Acceso no autorizado' using errcode='42501'; end if;
 if p_role is null or p_role not in ('admin','collector') then raise exception 'Perfil inválido'; end if;
 if me.role='admin' and (p_role<>'collector' or p_admin is distinct from me.id) then raise exception 'No puedes asignar este usuario' using errcode='42501'; end if;
 if p_role='admin' then p_admin:=null; elsif p_admin is null or not exists(select 1 from public.nexo_profiles where id=p_admin and role='admin' and active) then raise exception 'Selecciona un administrador activo'; end if;
 select id into target from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null;
 if target is null then raise exception 'La cuenta de autenticación no existe o no está confirmada'; end if;
 if exists(select 1 from public.nexo_profiles where id=target) then raise exception 'La cuenta ya tiene un perfil asignado'; end if;
 insert into public.nexo_profiles(id,display_name,role,admin_id) values(target,btrim(p_name),p_role,p_admin);
 return target;
end;
$$;
create or replace function public.nexo_set_user_active(p_user uuid,p_active boolean)
returns void language plpgsql security definer set search_path='' as $$
declare me public.nexo_profiles%rowtype; target public.nexo_profiles%rowtype;
begin
 select * into me from public.nexo_profiles where id=auth.uid();
 select * into target from public.nexo_profiles where id=p_user;
 if not public.nexo_core_active(auth.uid()) or target.id is null or p_active is null or target.role='developer' or not (me.role='developer' or (me.role='admin' and target.role='collector' and target.admin_id=me.id)) then raise exception 'Acceso no autorizado' using errcode='42501'; end if;
 update public.nexo_profiles set active=p_active where id=p_user;
 if not p_active then delete from public.nexo_positions where collector_id=p_user or collector_id in (select id from public.nexo_profiles where admin_id=p_user); end if;
end;
$$;
revoke all on function public.nexo_publish_gps(double precision,double precision,double precision),public.nexo_stop_gps(),public.nexo_save_photo(text),public.nexo_assign_user(text,text,text,uuid),public.nexo_set_user_active(uuid,boolean) from public,anon,authenticated;
grant execute on function public.nexo_publish_gps(double precision,double precision,double precision),public.nexo_stop_gps(),public.nexo_save_photo(text),public.nexo_assign_user(text,text,text,uuid),public.nexo_set_user_active(uuid,boolean) to authenticated;
commit;
-- Activar el primer desarrollador manualmente en SQL Editor, después de crear su
-- cuenta Auth con un correo privado confirmado. Ejemplo (sustituir correo):
-- insert into public.nexo_profiles(id,display_name,role)
-- select id,'Desarrollador','developer' from auth.users
-- where lower(email)=lower('tu-correo@example.invalid') and email_confirmed_at is not null;
