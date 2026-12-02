# Clover — approved product-first release

## Run on Windows
1. Extract the ZIP. Open its `clover-site` folder (the folder containing `package.json`) in VS Code.
2. Copy `.env.local` from your previous working Clover folder into this new folder. Do not share it. It should include `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Run `npm install`, then `npm run dev`. Open the local URL printed in the terminal. If another Clover server is running, stop it first.

## What changed
The home page redirects to `/catalogue.html`, the approved responsive HTML design with separate, local product image files. There are 57 illustrative products, covering all 29 public directory listings (16 clothing, 9 footwear, 4 accessory). The sample catalogue is not real inventory. It is never inserted into Supabase and cannot be reserved or ordered. Images are AI-generated and some sample styles are reused across suggested stores. Shops are public directory entries, not confirmed partners. Google Maps links provide external photos and directions; no Google billing needed.

The Verified stock toggle calls `/api/products` and renders approved retailer stock separately, with available variant checks and links to real product details. `/live` preserves the previous live discovery UI including city/radius controls. `/stores`, `/product/[id]`, `/saved`, `/profile`, `/orders`, `/reserve`, `/for-retailers`, `/dashboard`, `/admin`, `/download`, and existing integration routes are retained. Sample saved items remain local to the browser; verified saved products use their existing separate workflow. Visual search is a local reference preview, not a live matcher.

## Database
If migrations 001–007 already succeeded, do not rerun them. No new migrations are needed. The corrected first migration is included for new projects. Copy your existing environment file. Never commit keys.

## Installable app
Deploy on HTTPS and set `NEXT_PUBLIC_SITE_URL` to the public site origin. The homepage and `/download` show an install QR for a public HTTPS URL. Localhost QR is intentionally disabled. Android Chrome and iOS Safari can install the PWA; no signed APK/IPA is provided. App icon is aligned with the approved four-petal logo.

## Remaining production work
Real store/product data and branch photos must be verified by retailers; Google listing details are external links. Existing callback, payments and courier integration settings remain subject to provider configuration, approval and testing. No actual transactions or callbacks are enabled by this release. Consult the existing README files for details.
