# Clover — Supabase, public shop locations and storefront photos

## Connect the database
1. Open your authorised Supabase project dashboard (https://supabase.com/dashboard). For a new project, open SQL Editor and run files in `supabase/migrations/` one at a time in numerical order, 001 through 006. Stop on an error. Existing projects: run only migrations not already applied; back up and test in staging first. Migration 006 is transactional and expects valid existing coordinate pairs; correct any incomplete or invalid pairs before retrying.
2. Copy your Project URL and the publishable key (or legacy anon public key) from the Connect dialog. This project's environment variable is named `NEXT_PUBLIC_SUPABASE_ANON_KEY` and accepts either public key type. In PowerShell inside `clover-site`: `Copy-Item .env.example .env.local` (only if .env.local does not exist). Edit `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
```

Never put a service-role/secret key into a NEXT_PUBLIC variable, public repository, screenshots or chat. The service-role variable is not necessary for the shop directory. Keep optional provider integrations disabled until approved and verified. Configure Authentication > URL Configuration with your development and production site URLs and permitted email sign-in redirects. Restart Next.js after environment changes.
3. `npm install` then `npm run dev`; visit http://localhost:3000. If npm install fails, resolve that error before starting the app. Open `/api/stores?city=vellore` to confirm the `source` is `supabase`; an empty list is normal before you add real stores. Check SQL Editor/Table Editor for schema errors. The demo listings are not actual businesses.

## Add actual public storefronts
Use the Supabase Table Editor or your existing admin workflow to create a store, link its owner to an existing authenticated user, choose a locality from the live city, and set a unique slug. Verify and activate only real shops after checking business details. Admin account: sign in first, then use the project owner's SQL Editor to set the matching `profiles.role` to `admin` for that account's exact UUID, never via the public client. See README-LIVE-WORKFLOWS.md for account setup. Retailer accounts see only their owned shops in the settings UI.

## Map directions and photos
1. Visit `/dashboard/settings` as retailer or admin. Select the shop, enter the full public shop address and landmark.
2. Open Google Maps, find the actual storefront entrance, right click the pin (desktop) and copy the latitude and longitude. Paste separately; preview the pin to check it. An optional Google Place ID must match this exact store. Do not use a guessed coordinate or a private home address. The public direction button is disabled until the admin confirms the pin. Any retailer change to address or pin resets that confirmation. Admin can review and confirm in the same settings page.
3. Upload up to five real storefront/interior photos (JPEG/PNG/WebP, each <=5 MB) that you have permission to use. The first photo is the cover; change cover or remove a photo using the gallery controls. Removing a gallery URL does not delete the original public storage object; administrators can manage orphaned media in Storage after checking references. Do not upload personal/private content to this public bucket.
4. Visit `/stores` and `/store/<slug>` to view the photo gallery and public directions; product cards and details use the same confirmed coordinates. Stores can appear in the directory without listed products. Directions open Google Maps using standard Maps URLs, which require no paid Maps API key. Google Maps handles the user's origin/permissions and route, so Clover does not need to collect the user's location for this feature. Optional Place IDs may affect routing; verify the endpoint on a real device. Coordinates cannot guarantee the route reaches the entrance if the map is inaccurate.

## Known limits
No real shop photos, addresses or map pins were supplied; the app does not fabricate them. Demo shops are labelled and have no working directions. This is an implementation package, not a live connection to your Supabase account. No full build, physical-device test, live database migration or API test is claimed. Existing payments and courier staging limits are unchanged. See previous README files for the rest of the platform. Native APK/IPA builds remain outside this PWA release.
