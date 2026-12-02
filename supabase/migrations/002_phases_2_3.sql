-- Clover Phase 2 + Phase 3 extension.
-- Apply AFTER 001_initial_schema.sql in the Supabase SQL editor.
create type public.reservation_status as enum ('requested','accepted','declined','expired','cancelled','collected');
create type public.fulfilment_type as enum ('store_pickup','local_delivery');
create type public.order_status as enum ('requested','accepted','preparing','ready_for_pickup','assigned','out_for_delivery','completed','cancelled');
create type public.subscription_status as enum ('trialing','active','past_due','cancelled','expired');

create table public.reservations (
 id uuid primary key default gen_random_uuid(),
 shopper_id uuid references auth.users(id) on delete set null,
 product_id uuid not null references public.products(id) on delete cascade,
 variant_id uuid references public.product_variants(id) on delete set null,
 store_id uuid not null references public.stores(id) on delete cascade,
 customer_name text,
 customer_phone text not null,
 requested_size text,
 requested_color text,
 hold_minutes int not null default 60 check (hold_minutes in (60,120)),
 fulfilment public.fulfilment_type not null default 'store_pickup',
 status public.reservation_status not null default 'requested',
 note text,
 expires_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index reservations_store_status_idx on public.reservations(store_id,status,created_at desc);
create index reservations_shopper_idx on public.reservations(shopper_id,created_at desc);

create table public.local_orders (
 id uuid primary key default gen_random_uuid(),
 reservation_id uuid references public.reservations(id) on delete set null,
 shopper_id uuid references auth.users(id) on delete set null,
 store_id uuid not null references public.stores(id) on delete restrict,
 fulfilment public.fulfilment_type not null,
 status public.order_status not null default 'requested',
 delivery_address text,
 delivery_partner_name text,
 delivery_partner_phone text,
 delivery_fee numeric(10,2) not null default 0 check(delivery_fee >= 0),
 item_total numeric(10,2) not null default 0 check(item_total >= 0),
 payment_provider text,
 payment_reference text,
 payment_status text not null default 'not_required' check(payment_status in ('not_required','pending','paid','failed','refunded')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index local_orders_store_status_idx on public.local_orders(store_id,status,created_at desc);

create table public.order_status_events (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.local_orders(id) on delete cascade,
 status public.order_status not null,
 note text,
 actor_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);

create table public.merchant_plans (
 id uuid primary key default gen_random_uuid(),
 code text unique not null,
 name text not null,
 monthly_price numeric(10,2) not null default 0 check(monthly_price >= 0),
 active boolean not null default true,
 features jsonb not null default '{}'::jsonb
);
insert into public.merchant_plans(code,name,monthly_price,features) values
 ('starter','Starter',0,'{"star_products":3,"analytics":"basic"}'),
 ('local_plus','Local Plus',399,'{"catalogue":"expanded","analytics":"advanced","promotions":true}')
on conflict(code) do nothing;

create table public.merchant_subscriptions (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete cascade,
 plan_id uuid not null references public.merchant_plans(id),
 status public.subscription_status not null default 'trialing',
 provider text,
 provider_customer_id text,
 provider_subscription_id text,
 current_period_start timestamptz,
 current_period_end timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index merchant_subscriptions_store_idx on public.merchant_subscriptions(store_id,status);

create table public.promotion_campaigns (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null,
 title text not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 budget numeric(10,2) not null default 0 check(budget >= 0),
 status text not null default 'draft' check(status in ('draft','pending_review','active','paused','ended','rejected')),
 created_at timestamptz not null default now(),
 check(ends_at > starts_at)
);

create table public.platform_cities (
 id uuid primary key default gen_random_uuid(),
 city_id uuid not null unique references public.cities(id) on delete cascade,
 launch_status text not null default 'coming_soon' check(launch_status in ('coming_soon','pilot','live','paused')),
 launched_at timestamptz
);

create table public.audit_log (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,
 entity_type text not null,
 entity_id uuid,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
create trigger reservations_touch before update on public.reservations for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.local_orders for each row execute function public.touch_updated_at();
create trigger subscriptions_touch before update on public.merchant_subscriptions for each row execute function public.touch_updated_at();

alter table public.reservations enable row level security;
alter table public.local_orders enable row level security;
alter table public.order_status_events enable row level security;
alter table public.merchant_plans enable row level security;
alter table public.merchant_subscriptions enable row level security;
alter table public.promotion_campaigns enable row level security;
alter table public.platform_cities enable row level security;
alter table public.audit_log enable row level security;

create policy "public read active plans" on public.merchant_plans for select using(active);
create policy "public read live cities" on public.platform_cities for select using(launch_status='live' or public.is_admin());
create policy "shopper create reservation request" on public.reservations for insert to anon,authenticated with check(true);
create policy "shopper read own reservations" on public.reservations for select to authenticated using(shopper_id=auth.uid() or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer update own reservations" on public.reservations for update to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin()) with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "shopper read own orders" on public.local_orders for select to authenticated using(shopper_id=auth.uid() or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer create own orders" on public.local_orders for insert to authenticated with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer update own orders" on public.local_orders for update to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin()) with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "participants read order events" on public.order_status_events for select to authenticated using(exists(select 1 from public.local_orders o where o.id=order_id and (o.shopper_id=auth.uid() or exists(select 1 from public.stores s where s.id=o.store_id and s.owner_id=auth.uid()))) or public.is_admin());
create policy "retailer write own subscriptions" on public.merchant_subscriptions for select to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer read own promotions" on public.promotion_campaigns for select to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer create own promotions" on public.promotion_campaigns for insert to authenticated with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "admin manage audit log" on public.audit_log for all to authenticated using(public.is_admin()) with check(public.is_admin());

-- Important: payment provider webhooks must update payment status server-side only.
-- Do not expose service-role credentials in NEXT_PUBLIC_* variables.
