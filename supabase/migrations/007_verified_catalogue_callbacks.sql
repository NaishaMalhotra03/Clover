begin;
-- Existing products must be re-reviewed; no inherited or demo item can be public.
alter table public.products add column catalogue_approved boolean not null default false;
update public.products set is_published=false;
alter table public.products add constraint approved_product_publication check (not is_published or (catalogue_approved and cardinality(images)>0 and length(trim(name))>0));
create or replace function public.guard_product_catalogue() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if tg_op='INSERT' then
  if auth.uid() is not null and not public.is_admin() then new.catalogue_approved:=false; new.is_published:=false; end if;
 else
  if (new.name,new.images,new.description,new.category,new.brand,new.material,new.fit,new.store_id) is distinct from (old.name,old.images,old.description,old.category,old.brand,old.material,old.fit,old.store_id) then new.catalogue_approved:=false; new.is_published:=false; end if;
  if auth.uid() is not null and not public.is_admin() then
   if new.catalogue_approved and not old.catalogue_approved then raise exception 'Catalogue review is required'; end if;
  end if;
 end if;
 return new;
end $$;
create trigger product_catalogue_guard before insert or update on public.products for each row execute function public.guard_product_catalogue();
-- Review every existing shop again rather than assuming historical rows are real.
update public.stores set verified=false,is_active=false,location_verified=false;
alter table public.stores add constraint authentic_store_publication check (not (verified and is_active) or (location_verified and length(trim(coalesce(address,'')))>0 and (coalesce(length(trim(cover_image)),0)>0 or cardinality(storefront_photos)>0)));
-- Public shop profiles must have reviewed pins; ownership/admin access remains.
drop policy "public read active verified stores" on public.stores;
create policy "public read active verified stores" on public.stores for select using((verified and is_active and location_verified) or owner_id=auth.uid() or public.is_admin());
-- Changes to shop identity or photos invalidate publication and require review.
create function public.invalidate_store_review() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is not null and not public.is_admin() and (new.name,new.address,new.latitude,new.longitude,new.google_place_id,new.cover_image,new.storefront_photos,new.phone,new.whatsapp) is distinct from (old.name,old.address,old.latitude,old.longitude,old.google_place_id,old.cover_image,old.storefront_photos,old.phone,old.whatsapp) then
  new.verified:=false; new.is_active:=false; new.location_verified:=false;
 end if;
 return new;
end $$;
create trigger zz_store_review_guard before update on public.stores for each row execute function public.invalidate_store_review();
drop policy "public read published products" on public.products;
create policy "public read published products" on public.products for select using((is_published and catalogue_approved and exists(select 1 from public.stores s where s.id=store_id and s.verified and s.is_active and s.location_verified)) or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or public.is_admin());
-- Server-only callback state. Form submission alone cannot authorize a call.
alter table public.retailer_applications add column callback_token uuid unique default gen_random_uuid(), add column callback_status text not null default 'manual' check (callback_status in ('manual','awaiting_message','sending_permission','awaiting_permission','calling','queued','declined','failed')), add column callback_consent boolean not null default false, add column callback_requested_at timestamptz, add column provider_call_sid text;
create index retailer_callback_lookup on public.retailer_applications(phone,callback_status,callback_requested_at desc);
-- One live automated attempt per phone per day, enforced across server instances.
create unique index retailer_callback_daily on public.retailer_applications(phone, ((callback_requested_at at time zone 'UTC')::date)) where callback_requested_at is not null;
drop policy if exists "public submit retailer application" on public.retailer_applications;
create table public.callback_webhook_events(message_sid text primary key, created_at timestamptz not null default now());
alter table public.callback_webhook_events enable row level security;
revoke all on public.callback_webhook_events from anon, authenticated;
commit;
