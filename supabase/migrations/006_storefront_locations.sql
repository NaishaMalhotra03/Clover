begin;
alter table public.stores add column google_place_id text, add column location_verified boolean not null default false, add column storefront_photos text[] not null default '{}';
alter table public.stores add constraint storefront_coordinates_check check ((latitude is null and longitude is null) or (latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180 and not (latitude=0 and longitude=0)));
alter table public.stores add constraint storefront_review_check check (not location_verified or (latitude is not null and longitude is not null and length(trim(coalesce(address,'')))>0));
alter table public.stores add constraint storefront_photo_limit check (cardinality(storefront_photos)<=5);
-- Existing stores remain unconfirmed until an admin checks the physical entrance.
create or replace function public.guard_storefront_changes() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is not null and not public.is_admin() then
  if tg_op='INSERT' then
   new.verified:=false; new.is_active:=false; new.location_verified:=false;
  else
   if new.owner_id is distinct from old.owner_id or new.verified is distinct from old.verified or new.is_active is distinct from old.is_active or new.locality_id is distinct from old.locality_id or new.slug is distinct from old.slug then raise exception 'Store identity and publication require admin approval'; end if;
   if (new.latitude,new.longitude,new.address,new.google_place_id) is distinct from (old.latitude,old.longitude,old.address,old.google_place_id) then new.location_verified:=false;
   elsif new.location_verified is distinct from old.location_verified then raise exception 'Only an admin can confirm a shop pin'; end if;
  end if;
 end if;
 if new.latitude is null or new.longitude is null then new.location:=null; new.location_verified:=false; end if;
 return new;
end $$;
create trigger storefront_guard before insert or update on public.stores for each row execute function public.guard_storefront_changes();
-- Guard runs before stores_location_before_write; prevent arbitrary direct geography writes.
create or replace function public.set_store_location() returns trigger language plpgsql set search_path=public,extensions,pg_temp as $$
begin
 if new.latitude is not null and new.longitude is not null then new.location:=extensions.st_setsrid(extensions.st_makepoint(new.longitude,new.latitude),4326)::extensions.geography; else new.location:=null; end if;
 new.updated_at:=now(); return new;
end $$;
drop trigger stores_location_before_write on public.stores;
create trigger stores_location_before_write before insert or update on public.stores for each row execute function public.set_store_location();
commit;
