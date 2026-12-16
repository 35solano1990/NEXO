-- NEXO: clientes, rutas y cobros en línea. Requiere nexo-central.sql.
-- No elimina ni modifica los datos de mensajería, GPS o almacenamiento local.
begin;
create table if not exists public.nexo_clients (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid not null references public.nexo_profiles(id),
 name text not null check(char_length(btrim(name)) between 1 and 120),
 phone text not null default '' check(char_length(phone)<=40),
 address text not null check(char_length(btrim(address)) between 1 and 300),
 department text not null default '', municipality text not null default '', district text not null default '',
 lat double precision not null check(lat between -90 and 90),
 lng double precision not null check(lng between -180 and 180),
 created_at timestamptz not null default now()
);
create table if not exists public.nexo_routes (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid not null references public.nexo_profiles(id),
 collector_id uuid not null references public.nexo_profiles(id),
 name text not null check(char_length(btrim(name)) between 1 and 120),
 route_day date not null,
 origin_name text not null, origin_lat double precision not null check(origin_lat between -90 and 90), origin_lng double precision not null check(origin_lng between -180 and 180),
 return_name text not null, return_lat double precision not null check(return_lat between -90 and 90), return_lng double precision not null check(return_lng between -180 and 180),
 status text not null default 'open' check(status in ('open','returned','closed')),
 created_at timestamptz not null default now(), returned_at timestamptz, closed_at timestamptz,
 cash_received_cents bigint check(cash_received_cents>=0)
);
create table if not exists public.nexo_route_points (
 id uuid primary key default gen_random_uuid(),
 route_id uuid not null references public.nexo_routes(id),
 client_id uuid not null references public.nexo_clients(id),
 seq integer not null check(seq between 1 and 50),
 name text not null, address text not null,
 lat double precision not null check(lat between -90 and 90),
 lng double precision not null check(lng between -180 and 180),
 due_cents bigint not null check(due_cents between 1 and 100000000),
 paid_cents bigint not null default 0 check(paid_cents>=0 and paid_cents<=due_cents),
 visited_at timestamptz,
 unique(route_id,seq), unique(route_id,client_id)
);
create table if not exists public.nexo_payments (
 id uuid primary key,
 point_id uuid not null references public.nexo_route_points(id),
 collector_id uuid not null references public.nexo_profiles(id),
 amount_cents bigint not null check(amount_cents between 0 and 100000000),
 method text not null check(method in ('cash','credit','debit','transfer','other','none')),
 created_at timestamptz not null default clock_timestamp(),
 check((amount_cents=0 and method='none') or (amount_cents>0 and method<>'none'))
);
create index if not exists nexo_clients_admin_idx on public.nexo_clients(admin_id);
create index if not exists nexo_routes_admin_day_idx on public.nexo_routes(admin_id,route_day desc);
create index if not exists nexo_routes_collector_idx on public.nexo_routes(collector_id,route_day desc);
create index if not exists nexo_points_client_idx on public.nexo_route_points(client_id);
create index if not exists nexo_payments_point_idx on public.nexo_payments(point_id,created_at);
create or replace function public.nexo_ops_read(p_admin uuid,p_collector uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.nexo_core_active(auth.uid()) and exists(select 1 from public.nexo_profiles p where p.id=auth.uid() and
 (p.role='developer' or (p.role='admin' and p.id=p_admin) or (p.role='collector' and p.id=p_collector and p.admin_id=p_admin)));
$$;
create or replace function public.nexo_ops_route_read(p_route uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nexo_routes r where r.id=p_route and public.nexo_ops_read(r.admin_id,r.collector_id));
$$;
create or replace function public.nexo_ops_client_read(p_client uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nexo_clients c where c.id=p_client and
 (public.nexo_ops_read(c.admin_id,null) or exists(select 1 from public.nexo_route_points p join public.nexo_routes r on r.id=p.route_id
 where p.client_id=c.id and public.nexo_ops_read(r.admin_id,r.collector_id))));
$$;
create or replace function public.nexo_ops_point_read(p_point uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nexo_route_points p where p.id=p_point and public.nexo_ops_route_read(p.route_id));
$$;
revoke all on function public.nexo_ops_read(uuid,uuid),public.nexo_ops_route_read(uuid),public.nexo_ops_client_read(uuid),public.nexo_ops_point_read(uuid) from public,anon,authenticated;
grant execute on function public.nexo_ops_read(uuid,uuid),public.nexo_ops_route_read(uuid),public.nexo_ops_client_read(uuid),public.nexo_ops_point_read(uuid) to authenticated;
alter table public.nexo_clients enable row level security;
alter table public.nexo_routes enable row level security;
alter table public.nexo_route_points enable row level security;
alter table public.nexo_payments enable row level security;
revoke all on public.nexo_clients,public.nexo_routes,public.nexo_route_points,public.nexo_payments from public,anon,authenticated;
grant select on public.nexo_clients,public.nexo_routes,public.nexo_route_points,public.nexo_payments to authenticated;
drop policy if exists nexo_clients_read on public.nexo_clients;
create policy nexo_clients_read on public.nexo_clients for select to authenticated using(public.nexo_ops_client_read(id));
drop policy if exists nexo_routes_read on public.nexo_routes;
create policy nexo_routes_read on public.nexo_routes for select to authenticated using(public.nexo_ops_read(admin_id,collector_id));
drop policy if exists nexo_points_read on public.nexo_route_points;
create policy nexo_points_read on public.nexo_route_points for select to authenticated using(public.nexo_ops_route_read(route_id));
drop policy if exists nexo_payments_read on public.nexo_payments;
create policy nexo_payments_read on public.nexo_payments for select to authenticated using(public.nexo_ops_point_read(point_id));

create or replace function public.nexo_ops_add_client(p_name text,p_phone text,p_address text,p_department text,p_municipality text,p_district text,p_lat double precision,p_lng double precision)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if not public.nexo_core_active(auth.uid()) or not exists(select 1 from public.nexo_profiles where id=auth.uid() and role='admin') then raise exception 'Solo el administrador registra clientes' using errcode='42501'; end if;
 insert into public.nexo_clients(admin_id,name,phone,address,department,municipality,district,lat,lng)
 values(auth.uid(),btrim(p_name),coalesce(btrim(p_phone),''),btrim(p_address),coalesce(btrim(p_department),''),coalesce(btrim(p_municipality),''),coalesce(btrim(p_district),''),p_lat,p_lng) returning id into v_id;
 return v_id;
end; $$;

create or replace function public.nexo_ops_create_route(p_request uuid,p_name text,p_collector uuid,p_day date,p_origin jsonb,p_return jsonb,p_points jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare item jsonb; c public.nexo_clients%rowtype; i integer:=0; existing public.nexo_routes%rowtype;
begin
 if not public.nexo_core_active(auth.uid()) or not exists(select 1 from public.nexo_profiles where id=auth.uid() and role='admin') then raise exception 'Solo el administrador crea rutas' using errcode='42501'; end if;
 if p_request is null then raise exception 'Identificador requerido'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request::text,1));
 select * into existing from public.nexo_routes where id=p_request;
 if found then
  if existing.admin_id=auth.uid() then return existing.id; end if;
  raise exception 'Identificador ocupado' using errcode='42501';
 end if;
 if not exists(select 1 from public.nexo_profiles where id=p_collector and role='collector' and admin_id=auth.uid() and active) then raise exception 'Selecciona un cobrador activo de tu organización'; end if;
 if p_points is null or jsonb_typeof(p_points)<>'array' or jsonb_array_length(p_points) not between 1 and 50 then raise exception 'La ruta debe tener entre 1 y 50 puntos'; end if;
 if coalesce(char_length(btrim(p_origin->>'name')),0) not between 1 and 160 or coalesce(char_length(btrim(p_return->>'name')),0) not between 1 and 160 then raise exception 'Indica salida y regreso'; end if;
 insert into public.nexo_routes(id,admin_id,collector_id,name,route_day,origin_name,origin_lat,origin_lng,return_name,return_lat,return_lng)
 values(p_request,auth.uid(),p_collector,btrim(p_name),p_day,btrim(p_origin->>'name'),(p_origin->>'lat')::double precision,(p_origin->>'lng')::double precision,btrim(p_return->>'name'),(p_return->>'lat')::double precision,(p_return->>'lng')::double precision);
 for item in select value from jsonb_array_elements(p_points) loop
  select * into c from public.nexo_clients where id=(item->>'client_id')::uuid and admin_id=auth.uid();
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
  if previous.collector_id=auth.uid() and previous.point_id=p_point and previous.amount_cents=p_amount and previous.method=p_method then return previous.id; end if;
  raise exception 'Identificador de pago ocupado';
 end if;
 select route_id into rid from public.nexo_route_points where id=p_point;
 select * into r from public.nexo_routes where id=rid for update;
 if not found or r.collector_id<>auth.uid() or r.status<>'open' or not exists(select 1 from public.nexo_profiles where id=auth.uid() and role='collector' and admin_id=r.admin_id) then raise exception 'Ruta no autorizada o cerrada' using errcode='42501'; end if;
 select * into p from public.nexo_route_points where id=p_point for update;
 if p_amount is null or p_amount<0 or p_amount>p.due_cents-p.paid_cents then raise exception 'El monto supera el saldo del punto'; end if;
 if p.visited_at is not null and p_amount=0 then raise exception 'La visita ya fue registrada'; end if;
 if p_method is null or (p_amount=0 and p_method<>'none') or (p_amount>0 and p_method not in ('cash','credit','debit','transfer','other')) then raise exception 'Medio de pago inválido'; end if;
 insert into public.nexo_payments(id,point_id,collector_id,amount_cents,method) values(p_request,p_point,auth.uid(),p_amount,p_method);
 update public.nexo_route_points set paid_cents=paid_cents+p_amount,visited_at=coalesce(visited_at,clock_timestamp()) where id=p_point;
 return p_request;
end; $$;

create or replace function public.nexo_ops_return(p_route uuid)
returns void language plpgsql security definer set search_path='' as $$
declare r public.nexo_routes%rowtype;
begin
 select * into r from public.nexo_routes where id=p_route for update;
 if not found or not public.nexo_core_active(auth.uid()) or r.collector_id<>auth.uid() or not exists(select 1 from public.nexo_profiles where id=auth.uid() and role='collector' and admin_id=r.admin_id) then raise exception 'Ruta no autorizada' using errcode='42501'; end if;
 if r.status='returned' then return; end if;
 if r.status<>'open' or exists(select 1 from public.nexo_route_points where route_id=r.id and visited_at is null) then raise exception 'Completa todas las visitas antes de confirmar regreso'; end if;
 update public.nexo_routes set status='returned',returned_at=clock_timestamp() where id=r.id;
end; $$;

create or replace function public.nexo_ops_close(p_route uuid,p_cash bigint)
returns void language plpgsql security definer set search_path='' as $$
declare r public.nexo_routes%rowtype; expected bigint;
begin
 select * into r from public.nexo_routes where id=p_route for update;
 if not found or not public.nexo_core_active(auth.uid()) or r.admin_id<>auth.uid() or not exists(select 1 from public.nexo_profiles where id=auth.uid() and role='admin') then raise exception 'Solo el administrador responsable liquida la ruta' using errcode='42501'; end if;
 if r.status='closed' and r.cash_received_cents=p_cash then return; end if;
 if r.status<>'returned' then raise exception 'El cobrador debe confirmar su regreso'; end if;
 select coalesce(sum(m.amount_cents),0) into expected from public.nexo_payments m join public.nexo_route_points p on p.id=m.point_id where p.route_id=r.id and m.method='cash';
 if p_cash is null or p_cash<>expected then raise exception 'El efectivo entregado debe coincidir con el registrado'; end if;
 update public.nexo_routes set status='closed',closed_at=clock_timestamp(),cash_received_cents=p_cash where id=r.id;
end; $$;

-- Resumen por ruta, incluyendo el efectivo de la liquidación. RLS de las tablas se mantiene.
create or replace function public.nexo_ops_list_routes()
returns table(id uuid,admin_id uuid,collector_id uuid,name text,route_day date,status text,origin_name text,origin_lat double precision,origin_lng double precision,return_name text,return_lat double precision,return_lng double precision,assigned bigint,paid bigint,visits bigint,points_count bigint,cash bigint)
language sql stable security invoker set search_path='' as $$
 select r.id,r.admin_id,r.collector_id,r.name,r.route_day,r.status,r.origin_name,r.origin_lat,r.origin_lng,r.return_name,r.return_lat,r.return_lng,
 coalesce(t.assigned,0)::bigint,coalesce(t.paid,0)::bigint,coalesce(t.visits,0),coalesce(t.points_count,0),coalesce(m.cash,0)::bigint
 from public.nexo_routes r
 left join lateral (select sum(p.due_cents) assigned,sum(p.paid_cents) paid,count(*) filter(where p.visited_at is not null) visits,count(*) points_count from public.nexo_route_points p where p.route_id=r.id) t on true
 left join lateral (select sum(v.amount_cents) cash from public.nexo_payments v join public.nexo_route_points p on p.id=v.point_id where p.route_id=r.id and v.method='cash') m on true
 order by r.route_day desc,r.created_at desc limit 100;
$$;
revoke all on function public.nexo_ops_add_client(text,text,text,text,text,text,double precision,double precision),public.nexo_ops_create_route(uuid,text,uuid,date,jsonb,jsonb,jsonb),public.nexo_ops_pay(uuid,uuid,bigint,text),public.nexo_ops_return(uuid),public.nexo_ops_close(uuid,bigint),public.nexo_ops_list_routes() from public,anon,authenticated;
grant execute on function public.nexo_ops_add_client(text,text,text,text,text,text,double precision,double precision),public.nexo_ops_create_route(uuid,text,uuid,date,jsonb,jsonb,jsonb),public.nexo_ops_pay(uuid,uuid,bigint,text),public.nexo_ops_return(uuid),public.nexo_ops_close(uuid,bigint),public.nexo_ops_list_routes() to authenticated;
commit;
notify pgrst,'reload schema';
