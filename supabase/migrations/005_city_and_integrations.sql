begin;
alter table public.platform_cities add column delivery_enabled boolean not null default false, add column delivery_fee numeric(10,2) not null default 0 check(delivery_fee between 0 and 10000);
insert into public.platform_cities(city_id,launch_status) select id,'live' from public.cities where slug='vellore' on conflict(city_id) do nothing;
-- Keep paused cities hidden from shoppers, including direct product links.
create policy city_visibility on public.stores as restrictive for select using(owner_id=auth.uid() or public.is_admin() or exists(select 1 from public.localities l join public.platform_cities c on c.city_id=l.city_id where l.id=stores.locality_id and c.launch_status='live'));
create or replace function public.clover_city_available(p_variant uuid,p_method text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from public.product_variants v join public.products p on p.id=v.product_id join public.stores s on s.id=p.store_id join public.localities l on l.id=s.locality_id join public.platform_cities c on c.city_id=l.city_id where v.id=p_variant and c.launch_status='live' and (p_method='store_pickup' or c.delivery_enabled)) $$;
-- Defence in depth: reject new holds for paused cities or disabled delivery.
create or replace function public.clover_check_city_hold() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ begin if not public.clover_city_available(new.variant_id,new.fulfilment::text) then raise exception 'This city or fulfilment option is not available'; end if; return new; end $$;
create trigger city_hold_guard before insert on public.reservations for each row execute function public.clover_check_city_hold();
revoke all on function public.clover_city_available(uuid,text), public.clover_check_city_hold() from public,anon,authenticated;
-- Provider test runs are deliberately separate from the real order/payment state.
create table public.integration_runs(id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id), kind text not null check(kind in ('payment','subscription','delivery')), reference_id uuid not null, amount_paise integer check(amount_paise>=0), provider_id text unique, checkout_url text, status text not null default 'creating', details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), unique(owner_id,kind,reference_id));
alter table public.integration_runs enable row level security;
create policy integration_read on public.integration_runs for select to authenticated using(owner_id=auth.uid() or public.is_admin());
revoke insert,update,delete on public.integration_runs from anon,authenticated;
grant select on public.integration_runs to authenticated;
grant all on public.integration_runs to service_role;
commit;
