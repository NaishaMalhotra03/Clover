-- Run after 001 and 002. Test on a staging project before production.
-- quantity represents physical stock; reserved_quantity is the held subset.
begin;
alter table public.product_variants add column reserved_quantity integer not null default 0 check(reserved_quantity between 0 and quantity);
-- Refuse migration if previous preview rows have active holds requiring reconciliation.
do $$ begin if exists(select 1 from public.reservations where status in ('requested','accepted')) then raise exception 'Reconcile existing active reservations before applying 003'; end if; end $$;
alter table public.reservations add column delivery_address text;
create index reservations_expiry_idx on public.reservations(expires_at) where status in ('requested','accepted');
create unique index orders_one_reservation_idx on public.local_orders(reservation_id) where reservation_id is not null;
drop policy "shopper create reservation request" on public.reservations;
drop policy "retailer update own reservations" on public.reservations;
drop policy "retailer create own orders" on public.local_orders;
drop policy "retailer update own orders" on public.local_orders;
revoke insert,update,delete on public.reservations,public.local_orders,public.order_status_events from anon,authenticated;
-- Protect reserved count and identity fields from direct merchant writes.
revoke update on public.product_variants from anon,authenticated;
grant update(stock_status,quantity,updated_at) on public.product_variants to authenticated;
revoke insert on public.product_variants from anon,authenticated;
grant insert(product_id,size,color,stock_status,quantity) on public.product_variants to authenticated;
revoke delete on public.product_variants,public.products,public.stores from anon,authenticated;
-- Avoid self-verification and ownership reassignment.
revoke insert,update on public.stores from anon,authenticated;
-- Store changes are managed through the admin console or trusted SQL.
create or replace function public.clover_expire() returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare r record; n integer:=0;
begin
 for r in select id,variant_id from public.reservations where status in ('requested','accepted') and expires_at<=now() for update skip locked loop
  -- Accepted delivery orders are excluded from expiry once dispatched (expiry is cleared then).
  update public.reservations set status='expired' where id=r.id;
  update public.product_variants set reserved_quantity=reserved_quantity-1 where id=r.variant_id;
  update public.local_orders set status='cancelled' where reservation_id=r.id and status not in ('completed','cancelled');
  insert into public.order_status_events(order_id,status,note) select id,'cancelled','Hold expired' from public.local_orders where reservation_id=r.id;
  n:=n+1;
 end loop; return n;
end $$;
create or replace function public.clover_reserve(p_variant uuid,p_minutes integer,p_method text,p_name text,p_phone text,p_address text default '',p_note text default '') returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v record; rid uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign in first'; end if;
 if p_minutes is null or p_minutes not in (60,120) or p_method is null or p_method not in ('store_pickup','local_delivery') or length(trim(coalesce(p_name,''))) not between 2 and 100 or length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')) not between 10 and 15 or length(coalesce(p_note,''))>500 or length(coalesce(p_address,''))>500 or (p_method='local_delivery' and length(trim(coalesce(p_address,'')))<10) then raise exception 'Invalid request details'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 perform public.clover_expire();
 if (select count(*) from public.reservations where shopper_id=uid and status in ('requested','accepted'))>=5 then raise exception 'Complete or cancel existing holds first'; end if;
 select pv.id,pv.product_id,pv.size,pv.color,p.store_id into v from public.product_variants pv join public.products p on p.id=pv.product_id join public.stores s on s.id=p.store_id where pv.id=p_variant and p.is_published and s.verified and s.is_active for update of pv;
 if not found then raise exception 'Listing unavailable'; end if;
 update public.product_variants set reserved_quantity=reserved_quantity+1 where id=v.id and quantity>reserved_quantity and stock_status<>'out_of_stock';
 if not found then raise exception 'No available stock for this variant'; end if;
 insert into public.reservations(shopper_id,product_id,variant_id,store_id,customer_name,customer_phone,requested_size,requested_color,hold_minutes,fulfilment,status,note,expires_at,delivery_address) values(uid,v.product_id,v.id,v.store_id,trim(p_name),trim(p_phone),v.size,v.color,p_minutes,p_method::public.fulfilment_type,'requested',left(p_note,500),now()+make_interval(mins=>p_minutes),case when p_method='local_delivery' then trim(p_address) end) returning id into rid;
 insert into public.product_events(product_id,store_id,event_type) values(v.product_id,v.store_id,'reserve_request');
 return rid;
end $$;
create or replace function public.clover_reservation_action(p_id uuid,p_action text) returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare r public.reservations%rowtype; merchant boolean; oid uuid;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 perform public.clover_expire();
 select * into r from public.reservations where id=p_id for update;
 if not found then raise exception 'Request not found'; end if;
 merchant:=public.is_admin() or exists(select 1 from public.stores where id=r.store_id and owner_id=auth.uid());
 if not merchant and (r.shopper_id is distinct from auth.uid() or p_action<>'cancelled') then raise exception 'Not authorised'; end if;
 if r.status not in ('requested','accepted') then return r.status::text; end if;
 if p_action='accepted' and r.status='requested' and merchant then
  update public.reservations set status='accepted' where id=r.id;
  insert into public.local_orders(reservation_id,shopper_id,store_id,fulfilment,status,delivery_address,item_total) select r.id,r.shopper_id,r.store_id,r.fulfilment,'accepted',r.delivery_address,p.price from public.products p where p.id=r.product_id returning id into oid;
  insert into public.order_status_events(order_id,status,actor_id) values(oid,'accepted',auth.uid());
 elsif (p_action='declined' and merchant and r.status='requested') or (p_action='cancelled' and not exists(select 1 from public.local_orders where reservation_id=r.id and status in ('assigned','out_for_delivery','completed'))) then
  update public.reservations set status=p_action::public.reservation_status where id=r.id;
  update public.product_variants set reserved_quantity=reserved_quantity-1 where id=r.variant_id;
  update public.local_orders set status='cancelled' where reservation_id=r.id returning id into oid;
  if oid is not null then insert into public.order_status_events(order_id,status,actor_id) values(oid,'cancelled',auth.uid()); end if;
 else raise exception 'Invalid transition'; end if;
 return p_action;
end $$;
create or replace function public.clover_order_action(p_id uuid,p_status text,p_partner text default '',p_fee numeric default 0) returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare o public.local_orders%rowtype; r public.reservations%rowtype; rid uuid; allowed boolean;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 perform public.clover_expire();
 select reservation_id into rid from public.local_orders where id=p_id;
 select * into r from public.reservations where id=rid for update;
 select * into o from public.local_orders where id=p_id for update;
 if not found or not(public.is_admin() or exists(select 1 from public.stores where id=o.store_id and owner_id=auth.uid())) then raise exception 'Not authorised'; end if;
 if r.status<>'accepted' then raise exception 'Hold no longer active'; end if;
 allowed:=(o.status='accepted' and p_status='preparing') or (o.status='preparing' and p_status='ready_for_pickup' and o.fulfilment='store_pickup') or (o.status='preparing' and p_status='assigned' and o.fulfilment='local_delivery' and length(trim(coalesce(p_partner,''))) between 2 and 100 and p_fee between 0 and 10000) or (o.status='assigned' and p_status='out_for_delivery') or (o.status in ('ready_for_pickup','out_for_delivery') and p_status='completed');
 if not coalesce(allowed,false) then raise exception 'Invalid order transition'; end if;
 update public.local_orders set status=p_status::public.order_status,delivery_partner_name=case when p_status='assigned' then trim(p_partner) else delivery_partner_name end,delivery_fee=case when p_status='assigned' then p_fee else delivery_fee end where id=p_id;
 if p_status='assigned' then update public.reservations set expires_at=null where id=r.id; end if;
 if p_status='completed' then
  update public.reservations set status='collected' where id=r.id;
  update public.product_variants set quantity=quantity-1,reserved_quantity=reserved_quantity-1,stock_status=case when quantity=1 then 'out_of_stock'::public.stock_state else stock_status end where id=r.variant_id;
 end if;
 insert into public.order_status_events(order_id,status,actor_id) values(p_id,p_status::public.order_status,auth.uid()); return p_status;
end $$;
revoke all on function public.clover_expire() from public,anon,authenticated;
grant execute on function public.clover_expire() to service_role;
revoke all on function public.clover_reserve(uuid,integer,text,text,text,text,text),public.clover_reservation_action(uuid,text),public.clover_order_action(uuid,text,text,numeric) from public,anon;
grant execute on function public.clover_reserve(uuid,integer,text,text,text,text,text),public.clover_reservation_action(uuid,text),public.clover_order_action(uuid,text,text,numeric) to authenticated;
commit;
