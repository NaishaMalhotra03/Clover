-- Clover initial schema. Run in Supabase SQL Editor as project owner.
create schema if not exists extensions;
create extension if not exists pgcrypto;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm;

create type public.app_role as enum ('shopper','retailer','admin');
create type public.stock_state as enum ('in_stock','low_stock','out_of_stock');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role public.app_role not null default 'shopper',
  created_at timestamptz not null default now()
);
create table public.cities (
  id uuid primary key default gen_random_uuid(), name text not null,
  state text not null default 'Tamil Nadu', country text not null default 'India', slug text unique not null
);
create table public.localities (
  id uuid primary key default gen_random_uuid(), city_id uuid not null references public.cities(id) on delete cascade,
  name text not null, slug text not null, unique(city_id,slug)
);
create table public.stores (
  id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete set null,
  locality_id uuid references public.localities(id), name text not null, slug text unique not null,
  description text, category text, address text, landmark text, phone text, whatsapp text,
  latitude double precision, longitude double precision,
  location extensions.geography(point,4326),
  verified boolean not null default false, is_active boolean not null default false,
  opening_hours jsonb not null default '{}'::jsonb, cover_image text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index stores_location_gix on public.stores using gist(location);
create index stores_locality_idx on public.stores(locality_id);
create table public.products (
  id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
  name text not null, slug text, category text not null, brand text, description text,
  material text, fit text, price numeric(10,2) not null check(price >= 0), compare_at_price numeric(10,2),
  images text[] not null default '{}', is_star boolean not null default false,
  is_published boolean not null default false, search_document tsvector generated always as
    (to_tsvector('english', coalesce(name,'') || ' ' || coalesce(category,'') || ' ' || coalesce(brand,'') || ' ' || coalesce(material,'') || ' ' || coalesce(description,''))) stored,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index products_search_idx on public.products using gin(search_document);
create index products_name_trgm_idx on public.products using gin(name gin_trgm_ops);
create index products_store_idx on public.products(store_id);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  size text not null default 'One size', color text not null default 'Not specified',
  stock_status public.stock_state not null default 'low_stock', quantity integer not null default 0 check(quantity >= 0),
  updated_at timestamptz not null default now(), unique(product_id,size,color)
);
create index variants_filter_idx on public.product_variants(size,color,stock_status);
create table public.retailer_applications (
  id uuid primary key default gen_random_uuid(), owner_name text not null, store_name text not null,
  phone text not null, locality text not null, category text, notes text,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create table public.saved_products (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(user_id,product_id)
);
create table public.store_reviews (
  id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check(rating between 1 and 5), body text,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), unique(store_id,user_id)
);
create table public.product_events (
  id uuid primary key default gen_random_uuid(), product_id uuid references public.products(id) on delete set null,
  store_id uuid references public.stores(id) on delete set null,
  event_type text not null check(event_type in ('impression','product_view','whatsapp_click','call_click','directions_click','reserve_request')),
  visitor_id text, created_at timestamptz not null default now()
);
create index product_events_store_date_idx on public.product_events(store_id,created_at desc);

insert into public.cities(name,state,country,slug) values ('Vellore','Tamil Nadu','India','vellore') on conflict(slug) do nothing;
insert into public.localities(city_id,name,slug)
select id,v.name,v.slug from public.cities c cross join (values
 ('Katpadi','katpadi'),('Gandhi Road','gandhi-road'),('Officers Line','officers-line'),('Sathuvachari','sathuvachari'),('Bagayam','bagayam')
) as v(name,slug) where c.slug='vellore' on conflict(city_id,slug) do nothing;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing; return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.set_store_location() returns trigger language plpgsql as $$
begin if new.latitude is not null and new.longitude is not null then new.location := extensions.st_setsrid(extensions.st_makepoint(new.longitude,new.latitude),4326)::extensions.geography; end if; new.updated_at=now(); return new; end; $$;
create trigger stores_location_before_write before insert or update of latitude,longitude on public.stores for each row execute procedure public.set_store_location();

create or replace function public.nearby_products(user_lat double precision,user_lng double precision,radius_m integer default 5000)
returns table(product_id uuid,product_name text,price numeric,store_id uuid,store_name text,locality text,distance_m double precision,variant_id uuid,size text,color text,stock_status public.stock_state,is_star boolean)
language sql stable security invoker set search_path=public,extensions as $$
 select p.id,p.name,p.price,s.id,s.name,l.name,extensions.st_distance(s.location,extensions.st_setsrid(extensions.st_makepoint(user_lng,user_lat),4326)::extensions.geography),v.id,v.size,v.color,v.stock_status,p.is_star
 from public.products p join public.stores s on s.id=p.store_id left join public.localities l on l.id=s.locality_id
 join public.product_variants v on v.product_id=p.id
 where p.is_published and s.is_active and s.verified and s.location is not null
 and extensions.st_dwithin(s.location,extensions.st_setsrid(extensions.st_makepoint(user_lng,user_lat),4326)::extensions.geography,radius_m)
 and v.stock_status <> 'out_of_stock' order by p.is_star desc, 7 asc;
$$;

alter table public.profiles enable row level security;
alter table public.cities enable row level security; alter table public.localities enable row level security;
alter table public.stores enable row level security; alter table public.products enable row level security;
alter table public.product_variants enable row level security; alter table public.retailer_applications enable row level security;
alter table public.saved_products enable row level security; alter table public.store_reviews enable row level security;
alter table public.product_events enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
create policy "public read cities" on public.cities for select using(true);
create policy "public read localities" on public.localities for select using(true);
create policy "profile read self or admin" on public.profiles for select using(id=auth.uid() or public.is_admin());
-- Profile role is intentionally not self-editable; assign roles from a trusted admin session only.
create policy "public read active verified stores" on public.stores for select using((verified and is_active) or owner_id=auth.uid() or public.is_admin());
create policy "retailer create own store" on public.stores for insert to authenticated with check(owner_id=auth.uid());
create policy "retailer update own store" on public.stores for update to authenticated using(owner_id=auth.uid() or public.is_admin()) with check(owner_id=auth.uid() or public.is_admin());
create policy "public read published products" on public.products for select using((is_published and exists(select 1 from public.stores s where s.id=store_id and s.verified and s.is_active)) or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer manage own products" on public.products for all to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin()) with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "public read variants for visible products" on public.product_variants for select using(exists(select 1 from public.products p where p.id=product_id and p.is_published and exists(select 1 from public.stores s where s.id=p.store_id and s.verified and s.is_active)) or exists(select 1 from public.products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "retailer manage own variants" on public.product_variants for all to authenticated using(exists(select 1 from public.products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=auth.uid()) or public.is_admin()) with check(exists(select 1 from public.products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=auth.uid()) or public.is_admin());
create policy "public submit retailer application" on public.retailer_applications for insert to anon,authenticated with check(true);
create policy "admin manage retailer applications" on public.retailer_applications for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "users manage own saved products" on public.saved_products for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "public read approved reviews" on public.store_reviews for select using(status='approved' or user_id=auth.uid() or public.is_admin());
create policy "users create own reviews" on public.store_reviews for insert to authenticated with check(user_id=auth.uid());
create policy "users update own pending reviews" on public.store_reviews for update to authenticated using(user_id=auth.uid() and status='pending') with check(user_id=auth.uid() and status='pending');
create policy "public log product events" on public.product_events for insert to anon,authenticated with check(true);
create policy "retailers read own store events" on public.product_events for select to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('clover-media','clover-media',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy "public read Clover media" on storage.objects for select using(bucket_id='clover-media');
create policy "authenticated upload own Clover media" on storage.objects for insert to authenticated with check(bucket_id='clover-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner update Clover media" on storage.objects for update to authenticated using(bucket_id='clover-media' and owner::text=auth.uid()::text) with check(bucket_id='clover-media' and owner::text=auth.uid()::text);
