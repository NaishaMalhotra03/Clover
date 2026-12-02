begin;
create table public.plan_requests(id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),plan_id uuid not null references public.merchant_plans(id),status text not null default 'pending' check(status in ('pending','approved','rejected')),created_at timestamptz not null default now());
alter table public.plan_requests enable row level security;
create policy plan_read on public.plan_requests for select to authenticated using(public.is_admin() or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()));
create policy plan_request on public.plan_requests for insert to authenticated with check(status='pending' and exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) and exists(select 1 from public.merchant_plans p where p.id=plan_id and p.active));
create policy plan_review on public.plan_requests for update to authenticated using(public.is_admin()) with check(public.is_admin());
-- Merchant campaign submission cannot self-publish.
drop policy "retailer create own promotions" on public.promotion_campaigns;
create policy campaign_submit on public.promotion_campaigns for insert to authenticated with check(status='pending_review' and exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) and (product_id is null or exists(select 1 from public.products p where p.id=product_id and p.store_id=promotion_campaigns.store_id)));
create policy campaign_review on public.promotion_campaigns for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy city_admin on public.platform_cities for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy cities_admin on public.cities for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy localities_admin on public.localities for all to authenticated using(public.is_admin()) with check(public.is_admin());
create or replace function public.clover_verify_store(p_id uuid,p_verified boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin if not public.is_admin() then raise exception 'Not authorised'; end if; update public.stores set verified=p_verified,is_active=p_verified where id=p_id; if not found then raise exception 'Store not found'; end if; insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),case when p_verified then 'verify' else 'suspend' end,'store',p_id); end $$;
revoke all on function public.clover_verify_store(uuid,boolean) from public,anon; grant execute on function public.clover_verify_store(uuid,boolean) to authenticated;
commit;
