# Clover · integrated workflow build

This version preserves the original discovery site and adds working browser-local demonstration workflows and Supabase-backed implementations. It is a development build, not a certified production release.

## Run locally (Windows)
Extract the ZIP, open `clover-site` in VS Code, and run:

```powershell
npm install
npm run dev
```

Visit http://localhost:3000. With no `.env.local`, the new workflow pages use browser-local sample data. Open the following pages in the same browser and origin:

- `/reserve` — choose an exact sample product variant, pickup/delivery and 1–2 hour hold.
- `/orders` — view/cancel the request.
- `/dashboard/orders` — accept it, prepare, mark ready, then complete pickup (or assign a fictional delivery partner, mark out for delivery and complete). Stock drops only at completion; pending holds reduce available stock. Declining/cancelling/expiring releases the hold.
- `/dashboard/growth` — submit a plan interest and campaign proposal.
- `/admin/operations` — review those proposals and add sample city records.

Demo mode uses a shared localStorage state in this browser, not real accounts or cross-device persistence. Demo roles are intentionally switchable; they do not confer live permissions. No personal data is required in the reservation demo. Expiry is evaluated when the demo is read/refreshed. Clear `clover:commerce:v1` and `clover:growth:v1` in browser local storage to reset it. Sample product prices/images are illustrative. Do not contact sample stores.

## Enable real Supabase operations

1. Use a staging Supabase project controlled by the authorized project operator. In SQL Editor, run the migrations in order: `001_initial_schema.sql`, `002_phases_2_3.sql`, `003_live_workflows.sql`, `004_growth_operations.sql`. Run only migrations not already applied; these are not all idempotent. Migration 003 deliberately refuses existing active preview holds; reconcile those records before migration. Back up any existing data.
2. Enable pg_cron in Supabase and run `supabase/enable-expiry.sql` once. Verify the scheduled job succeeds. It releases expired holds once per minute. Expiry is also evaluated on reservation mutations. If pg_cron is unavailable, set up an authorized server scheduler; don't expose service keys to browsers.
3. Copy `.env.example` to `.env.local` and add the public Supabase URL and anon key. Configure Supabase Auth site URL and allowed redirects for localhost and your deployed domain. Restart Next.js. No service-role key is required for the new browser workflows.
4. Create separate test shopper, retailer and admin accounts via email login. A trusted project operator must link a store to the retailer's `auth.users.id` and assign the retailer/admin role in `profiles` using the SQL editor. Example (replace UUID placeholders with actual test IDs):

```sql
update public.profiles set role='retailer' where id='RETAILER-USER-UUID';
update public.profiles set role='admin' where id='ADMIN-USER-UUID';
insert into public.stores(owner_id,locality_id,name,slug,verified,is_active)
select 'RETAILER-USER-UUID',id,'Test Store','test-store',false,false from public.localities where slug='katpadi' limit 1;
```

5. As admin, verify the test store at `/admin/operations`. As retailer, publish products and quantities in `/dashboard`. The original catalogue form creates one unit per new variant; use trusted SQL to adjust physical quantity during staging, ensuring quantity is never below reserved_quantity. Create and manage live holds using the new screens.

## Live workflow design

RPC functions are called using the signed-in shopper or retailer's token. `clover_reserve` validates and locks the exact variant, checks available stock, limits active holds and records a request; `clover_reservation_action` restricts store decisions and customer cancellation; `clover_order_action` validates transition and reconciles stock on completion. Delivery assignment is manual and clears hold expiry; dispatch failures need operator intervention. The database rejects direct browser reservation/order writes. Row-level policies restrict reads to participants or admin. Orders are manually settled outside Clover; no card capture or payment confirmation is implemented.

Growth workspaces record merchant plan interest and campaign proposals for admin review. Approval is not subscription activation or paid placement. City records are planning infrastructure; the original public discovery UI remains Vellore-first. Admin can verify/suspend existing stores; creation and ownership linking require an authorized operator. Existing application approval does not automatically provision a store. Analytics count up to 1,000 recorded events; reservation events are recorded, but full impression and click instrumentation remains to be implemented.

## Before launch

Run `npm run typecheck`, `npm run build`, then exercise the staging checklist below. Do not deploy until these pass. Package registry access was unavailable in the creation environment, so dependencies could not be installed, Next.js could not be built, and PostgreSQL migrations were not executed against a live project. Only source syntax and isolated demo state tests were run here.

- Sign in as a shopper, request the last unit, verify a second request cannot oversell. Repeat concurrently with two accounts.
- Verify a different merchant cannot view or mutate that hold; a shopper cannot accept or dispatch it. Confirm a guest cannot insert directly into the reservation table.
- Confirm cancel, decline and scheduled expiration return stock; pickup/delivery completion reduces physical and reserved stock by one, once only.
- Verify retailer cannot self-verify or alter reserved stock directly. Verify shopper cannot access other shoppers' details.
- Check delivery assignment and fees are clearly displayed, and that manual delivery is not described as courier integration.
- Check plan/campaign review access and admin-only city records.
- Review mobile layout, accessibility, errors, privacy notices, data retention, rate limiting/abuse controls, and legal requirements.

External payment processing, subscription billing, courier APIs, SMS/WhatsApp automation, real-time GPS delivery tracking, sponsored ranking, full multi-city discovery, visual search and complete launch security testing remain separate integrations/work. No provider credentials or charges are included.
