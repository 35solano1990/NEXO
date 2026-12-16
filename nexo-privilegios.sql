-- NEXO: privilegios operativos del desarrollador sin suplantar cobradores.
-- Ejecutar después de nexo-operaciones.sql. No elimina datos.
begin;
alter table public.nexo_clients add column if not exists created_by uuid default auth.uid() references public.nexo_profiles(id);
alter table public.nexo_routes add column if not exists created_by uuid default auth.uid() references public.nexo_profiles(id);
alter table public.nexo_routes add column if not exists returned_by uuid references public.nexo_profiles(id);
alter table public.nexo_routes add column if not exists closed_by uuid references public.nexo_profiles(id);
alter table public.nexo_payments add column if not exists recorded_by uuid default auth.uid() references public.nexo_profiles(id);
update public.nexo_payments set recorded_by=collector_id where recorded_by is null;
create or replace function public.nexo_ops_manage(p_admin uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.nexo_core_active(auth.uid()) and exists(select 1 from public.nexo_profiles a where a.id=p_admin and a.role='admin' and a.active)
 and exists(select 1 from public.nexo_profiles me where me.id=auth.uid() and (me.role='developer' or (me.role='admin' and me.id=p_admin)));
$$;
revoke all on function public.nexo_ops_manage(uuid) from public,anon,authenticated;
create or replace function public.nexo_ops_add_client_for(p_admin uuid,p_name text,p_phone text,p_address text,p_department text,p_municipality text,p_district text,p_lat double precision,p_lng double precision)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if not public.nexo_ops_manage(p_admin) then raise exception 'Administración no autorizada' using errcode='42501'; end if;
 insert into public.nexo_clients(admin_id,name,phone,address,department,municipality,district,lat,lng)
 values(p_admin,btrim(p_name),coalesce(btrim(p_phone),''),btrim(p_address),coalesce(btrim(p_department),''),coalesce(btrim(p_municipality),''),coalesce(btrim(p_district),''),p_lat,p_lng) returning id into v_id;
 return v_id;
end; $$;
create or replace function public.nexo_ops_create_route(p_request uuid,p_name text,p_collector uuid,p_day date,p_origin jsonb,p_return jsonb,p_points jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare item jsonb; c public.nexo_clients%rowtype; i integer:=0; existing public.nexo_routes%rowtype; owner_id uuid;
begin
 select admin_id into owner_id from public.nexo_profiles where id=p_collector and role='collector' and active; if owner_id is null or not public.nexo_ops_manage(owner_id) then raise exception 'Administración no autorizada' using errcode='42501'; end if;
 if p_request is null then raise exception 'Identificador requerido'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request::text,1));
 select * into existing from public.nexo_routes where id=p_request;
 if found then
  if existing.admin_id=owner_id and existing.collector_id=p_collector then return existing.id; end if;
  raise exception 'Identificador ocupado' using errcode='42501';
 end if;
 if not exists(select 1 from public.nexo_profiles where id=p_collector and role='collector' and admin_id=owner_id and active) then raise exception 'Selecciona un cobrador activo de tu organización'; end if;
 if p_points is null or jsonb_typeof(p_points)<>'array' or jsonb_array_length(p_points) not between 1 and 50 then raise exception 'La ruta debe tener entre 1 y 50 puntos'; end if;
 if coalesce(char_length(btrim(p_origin->>'name')),0) not between 1 and 160 or coalesce(char_length(btrim(p_return->>'name')),0) not between 1 and 160 then raise exception 'Indica salida y regreso'; end if;
 insert into public.nexo_routes(id,admin_id,collector_id,name,route_day,origin_name,origin_lat,origin_lng,return_name,return_lat,return_lng)
 values(p_request,owner_id,p_collector,btrim(p_name),p_day,btrim(p_origin->>'name'),(p_origin->>'lat')::double precision,(p_origin->>'lng')::double precision,btrim(p_return->>'name'),(p_return->>'lat')::double precision,(p_return->>'lng')::double precision);
 for item in select value from jsonb_array_elements(p_points) loop
  select * into c from public.nexo_clients where id=(item->>'client_id')::uuid and admin_id=owner_id;
  if not found then raise exception 'Cliente no autorizado'; end if;
  i:=i+1;
  insert into public.nexo_route_points(route_id,client_id,seq,name,address,lat,lng,due_cents)
  values(p_request,c.id,i,c.name,c.address,c.lat,c.lng,(item->>'due_cents')::bigint);
 end loop;
 return p_request;
end; $$;
create or replace function public.nexo_ops_pay(p_request uuid,p_point uuid,p_amount bigint,p_method text)
returns uuid language plpgsql security definer set search_path='' as $$
declare r public.nexo_routes%rowtype; p public.nexo_route_points%rowtype; previous public.nexo_payments%rowtype; rid uuid;
begin
 if not public.nexo_core_active(auth.uid()) then raise exception 'Cuenta no activa' using errcode='42501'; end if;
 if p_request is null then raise exception 'Identificador requerido'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request::text,2));
 select * into previous from public.nexo_payments where id=p_request;
 if found then
  if previous.recorded_by=auth.uid() and previous.point_id=p_point and previous.amount_cents=p_amount and previous.method=p_method then return previous.id; end if;
  raise exception 'Identificador de pago ocupado';
 end if;
 select route_id into rid from public.nexo_route_points where id=p_point;
 select * into r from public.nexo_routes where id=rid for update;
 if not found or r.status<>'open' or not exists(select 1 from public.nexo_profiles where id=auth.uid() and (role='developer' or (role='collector' and id=r.collector_id and admin_id=r.admin_id))) then raise exception 'Ruta no autorizada o cerrada' using errcode='42501'; end if;
 select * into p from public.nexo_route_points where id=p_point for update;
 if p_amount is null or p_amount<0 or p_amount>p.due_cents-p.paid_cents then raise exception 'El monto supera el saldo del punto'; end if;
 if p.visited_at is not null and p_amount=0 then raise exception 'La visita ya fue registrada'; end if;
 if p_method is null or (p_amount=0 and p_method<>'none') or (p_amount>0 and p_method not in ('cash','credit','debit','transfer','other')) then raise exception 'Medio de pago inválido'; end if;
 insert into public.nexo_payments(id,point_id,collector_id,amount_cents,method,recorded_by) values(p_request,p_point,r.collector_id,p_amount,p_method,auth.uid());
 update public.nexo_route_points set paid_cents=paid_cents+p_amount,visited_at=coalesce(visited_at,clock_timestamp()) where id=p_point;
 return p_request;
end; $$;
create or replace function public.nexo_ops_return(p_route uuid)
returns void language plpgsql security definer set search_path='' as $$
declare r public.nexo_routes%rowtype;
begin
 select * into r from public.nexo_routes where id=p_route for update;
 if not found or not public.nexo_core_active(auth.uid()) or not exists(select 1 from public.nexo_profiles where id=auth.uid() and (role='developer' or (role='collector' and id=r.collector_id and admin_id=r.admin_id))) then raise exception 'Ruta no autorizada' using errcode='42501'; end if;
 if r.status='returned' then return; end if;
 if r.status<>'open' or exists(select 1 from public.nexo_route_points where route_id=r.id and visited_at is null) then raise exception 'Completa todas las visitas antes de confirmar regreso'; end if;
 update public.nexo_routes set status='returned',returned_at=clock_timestamp(),returned_by=auth.uid() where id=r.id;
end; $$;
create or replace function public.nexo_ops_close(p_route uuid,p_cash bigint)
returns void language plpgsql security definer set search_path='' as $$
declare r public.nexo_routes%rowtype; expected bigint;
begin
 select * into r from public.nexo_routes where id=p_route for update;
 if not found or not public.nexo_ops_manage(r.admin_id) then raise exception 'Solo el administrador responsable liquida la ruta' using errcode='42501'; end if;
 if r.status='closed' and r.cash_received_cents=p_cash then return; end if;
 if r.status<>'returned' then raise exception 'El cobrador debe confirmar su regreso'; end if;
 select coalesce(sum(m.amount_cents),0) into expected from public.nexo_payments m join public.nexo_route_points p on p.id=m.point_id where p.route_id=r.id and m.method='cash';
 if p_cash is null or p_cash<>expected then raise exception 'El efectivo entregado debe coincidir con el registrado'; end if;
 update public.nexo_routes set status='closed',closed_at=clock_timestamp(),cash_received_cents=p_cash,closed_by=auth.uid() where id=r.id;
end; $$;
revoke all on function public.nexo_ops_add_client_for(uuid,text,text,text,text,text,text,double precision,double precision) from public,anon,authenticated;
grant execute on function public.nexo_ops_add_client_for(uuid,text,text,text,text,text,text,double precision,double precision) to authenticated;
commit;
notify pgrst,'reload schema';
