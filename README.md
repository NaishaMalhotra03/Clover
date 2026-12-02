# Latest update: storefronts and precise map directions

Start with [README-STORE-SETUP.md](README-STORE-SETUP.md). Apply migrations 001–006 in order for new databases; existing databases only need unapplied migrations.

# Latest setup: see [README-LIVE-WORKFLOWS.md](README-LIVE-WORKFLOWS.md)

The updated migrations 003 and 004 are required for connected workflows. The older README below is retained for reference.

# Clover — Hyperlocal Retail Discovery

A Next.js 14 + TypeScript + Tailwind + Supabase starter implementation for Clover's Phase 1: hyperlocal product discovery and in-store visits. The default storefront runs with curated demo data; connecting Supabase enables live retailer applications, authentication, product catalogue management and stock updates.

## Included

- Mobile-first customer discovery homepage with search, categories, locality selection, size and price filters, sorting and saved-item state.
- Product cards with retailer, locality, distance, reported stock status and Clover Pick label.
- Direct WhatsApp stock enquiry links and map/directions-ready architecture (the customer-facing WhatsApp flow works with demo records).
- Retailer onboarding form and API endpoint.
- Retailer workspace with Supabase magic-link authentication, product creation and stock toggles.
- API routes for product search, retailer applications, product creation and stock changes.
- Supabase SQL migration: cities/localities, stores, products, variants, saved products, reviews, retailer applications, event analytics, PostGIS proximity function, search indexes, storage bucket and RLS policies.
- About and privacy starter pages.

## Run locally

Requirements: Node.js 20 LTS (or newer), npm.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase credentials, the customer homepage uses demo catalogue data and the retailer application form displays a demo confirmation. Demo records are not persisted.

## Connect Supabase

1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/001_initial_schema.sql`.
3. In Supabase Authentication, enable Email OTP / magic links and set the local and production redirect URLs.
4. Copy the project URL and anon/public key into `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

5. Restart Next.js. Do not put the Supabase service-role key in a `NEXT_PUBLIC_` variable or expose it in browser code. The current implementation intentionally uses the anon key with RLS.
6. Create a retailer user through the retailer dashboard magic-link flow. A trusted admin must create/assign the store record and set `owner_id` to that user's auth UUID. Keep `verified=false` and `is_active=false` until the store has been reviewed. Once verified and activated, it becomes public.
7. Set a profile's `role='admin'` using the Supabase SQL editor for your founder/admin account. Never allow users to set their own role from the client.

## APIs

- `GET /api/products?q=&locality=&category=&size=&color=&maxPrice=&radius=` — public product search; demo fallback if Supabase is not configured.
- `POST /api/retailer/apply` — validates and stores a retailer application.
- `POST /api/retailer/products` — bearer-token protected product creation, enforced again by RLS.
- `PATCH /api/retailer/stock` — bearer-token protected variant stock update, enforced again by RLS.

## External integrations

- **Supabase** is the required backend for production authentication, database, storage and PostGIS search.
- **WhatsApp** uses standard `wa.me` deep links; no WhatsApp Business API is required for customer-initiated enquiries. Automated reminders or business-initiated messages require Meta WhatsApp Business Platform approval, a verified business and approved templates.
- **Maps**: Google Maps directions links can be generated from store coordinates/address without a paid embedded Maps SDK. For an interactive embedded map or address autocomplete, create a Google Maps Platform key, restrict it by website/referrer and enable only the APIs you use. Do not expose unrestricted keys.
- **Visual search** is intentionally not represented as live. The blueprint describes a future image-embedding/pgvector pipeline; it needs an embedding provider, ingestion job and evaluation before it can be advertised as operational.
- **Transactional email** for magic links is handled by Supabase Auth; configure a production SMTP provider in Supabase before launch.

## Before public launch

- Replace all demo product imagery, store names, phone numbers and distances with retailer-approved data. Demo catalogue items are illustrative only.
- Add a trusted admin review workflow and audit trail for retailer verification, product moderation and reviews.
- Add rate limiting, bot protection/CAPTCHA and abuse monitoring to public retailer applications and event logging.
- Add consent, retention, grievance contact and business identity to the privacy notice; have Indian counsel review terms, privacy, consumer protection and DPDP Act obligations.
- Add signed upload policies for retailer-owned media; the starter migration only establishes a public media bucket and basic authenticated upload policy.
- Add real geolocation permission UX and pass user coordinates to `nearby_products`; never request precise location until needed and consented.
- Implement server-side event aggregation and dashboard analytics; the initial schema includes event capture tables, not a complete analytics UI.
- Add reservation records, expiry/confirmation workflow, stock reminder scheduler and admin dashboard before promising guaranteed holds. The current customer action opens WhatsApp and requests a hold; it does not lock inventory.
- Test RLS with separate shopper, retailer and admin accounts before loading live merchant data.

## Product scope note

The provided Clover blueprint defines Phase 1 as discovery + store visit, with delivery deferred to a later phase. This implementation does not add a checkout/cart or claim real-time inventory synchronisation. Stock states are retailer-reported and customers are prompted to confirm with the shop before travelling.


## Expanded platform phases

This project now includes a phased platform hub at `/phases`, a Phase 2 reservation/fulfilment request experience at `/reserve`, and Phase 3 merchant growth/plans at `/growth`.

### Phase 2 and 3 database migration
After applying `supabase/migrations/001_initial_schema.sql`, apply `supabase/migrations/002_phases_2_3.sql` in the Supabase SQL Editor. This adds reservation requests, local orders, order status events, merchant plans/subscriptions, promotions, city rollout status and audit logging with baseline RLS policies.

### Integration status — read before launch
- Reservation page currently demonstrates the customer request flow and clearly states that no inventory is locked. Connect it to the `reservations` table and implement retailer acceptance, expiry and stock reconciliation before calling it a live reservation service.
- Delivery dispatch is not connected to a courier provider. Add a provider contract/API and verified delivery coverage before accepting delivery orders.
- Payment processing is not enabled. Integrate a payment gateway using server-side order creation and signed webhooks; never collect card details directly or expose secret keys in browser variables.
- Subscription amounts on `/growth` are indicative planning prices from the business notes, not an active offer or charge.
- Sponsored placements must be labelled and approved; add campaign billing and reporting before activating paid boosts.
- City expansion schema is ready for multiple cities; each launch still requires verified local merchants and locality data.
- The database policies are a baseline. Have them reviewed and test with separate shopper, retailer and admin accounts before production.

## Install Clover on Android and iPhone

See [README-MOBILE.md](README-MOBILE.md) for the installable mobile web app, icons, website QR code, HTTPS deployment and optional native distribution requirements.

## Latest release
Read `README-VERIFIED-CATALOGUE.md` first for migration 007, real-store verification and WhatsApp callback configuration. Old demo catalogue instructions are superseded.
