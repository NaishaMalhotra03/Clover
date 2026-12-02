# Clover: no Google billing needed for shop discovery

Use the existing Supabase project. All seven previously applied migrations remain unchanged in purpose; migration 001 now includes the two SQL compatibility fixes. Do not rerun migrations on an already configured database.

Copy your existing `.env.local` from your old clover-site folder to the new one (do not share it). Keep your Supabase URL and public key. No Google key is required. Run `npm install`, then `npm run dev` in the new clover-site folder.

Home discovery now displays the 29 curated Vellore directory entries alongside approved products, with name/category search. Product-specific size/price/locality/distance controls do not filter public directory entries. The shop directory is distinct from inventory, and does not imply live stock or a business partnership. Both home and /stores link to exact Google Maps Place IDs for directions and photos, without using the paid Places API. The optional existing API route is retained for future configuration, but the directory no longer calls it. Brand-name text tiles are used instead of fabricated photos. Approved retailer photos appear automatically when a verified Clover shop has the same Google Place ID and has uploaded a photo. Use the existing retailer settings and admin approval workflow for real photos. No new photos or exact addresses have been collected in this update. The public directory entries and map links are inherited from the previous release; business status and exact entrance locations have not been independently rechecked.

No new dependencies. Mobile PWA shares these pages. Existing external integrations remain conditional on authorized provider configuration. Full build/live Supabase testing is still required.
