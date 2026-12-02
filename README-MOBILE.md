# Clover mobile app — Android & iPhone

This release adds an installable Progressive Web App (PWA) to the complete Integration Staging website. It shares the existing pages, Supabase backend, authentication and commerce logic. It is not a signed native APK, AAB or IPA. No live provider integration is activated by this update.

## 1. Run locally (Windows / macOS / Linux)

Extract the ZIP, open `clover-site` in VS Code, and use its terminal:

```sh
npm install
npm run dev
```

Open http://localhost:3000/download or select **Get the app** in the website navigation. The service worker is deliberately disabled in development so old assets cannot interfere with hot reload. To test the production service worker locally, use `npm run build` then `npm start`. A phone's localhost means the phone itself, not your PC.

## 2. Deploy for real phone installs

Deploy the same Next.js project to an HTTPS host, e.g. Vercel. Configure the existing Supabase variables and migrations in the preceding READMEs for live data. Leave `NEXT_PUBLIC_SITE_URL` blank to use the deployed origin, or set it to the exact canonical **public HTTPS** origin (e.g. your own domain). Redeploy after editing public environment variables. Never put service-role or provider secrets in public variables.

On the home page, the **Get the app** section generates a QR code locally. It uses the configured public HTTPS origin or the current browser origin plus `/download`; no external QR service is used. Local HTTP URLs intentionally show instructions instead of a misleading cross-device QR. The QR destination must be reachable by your customers; this code cannot publish a domain automatically.

### Android

Scan the QR from a second device or open `/download` in Chrome on the phone. Press **Install Clover** if the install event is offered, or choose Install app / Add to Home screen from the browser menu. Launch Clover from its new launcher icon.

### iPhone / iPad

Scan the QR or open `/download` in Safari. Tap Share, Add to Home Screen, enable Open as Web App if available, then tap Add. Open the installed app from its icon. The Android install prompt is not relied on for iOS.

Browser-specific support and labels vary. Installed web apps require a compatible browser. Internet remains necessary for live stock, orders and transactions; there is an offline fallback and connectivity indicator, not offline checkout. Existing browser-local demo state can be different between browser and installed app, especially on iOS; live accounts use the backend. A site that is running only on a PC is not a public app download.

## 3. Branding and mobile experience

- `public/icons/clover.svg`: vector cobalt-and-white Clover C mark, shared by website and app.
- Standard 192px and 512px PNGs; opaque Android maskable variants; 180px Apple touch icon; 1024px opaque store icon; favicon.
- `public/manifest.webmanifest`: app name, scope, standalone launch, icons and supported shortcuts.
- `public/sw.js`: network-first page navigation, static offline screen; never caches API/auth/customer records or mutations.
- `components/mobile-app.tsx`: install prompt handling, platform instructions, QR, online/offline status and customer bottom navigation.
- `/download`: installation hub. Optional actual native distribution links appear only when `NEXT_PUBLIC_ANDROID_APP_URL` / `NEXT_PUBLIC_IOS_APP_URL` are set to HTTPS URLs. Do not set these to placeholders.

## 4. Optional native store distribution (separate release process)

A PWA is immediately installable after HTTPS deployment. For an actual Play Store package, a qualified release operator can evaluate packaging the deployed PWA as an Android Trusted Web Activity (e.g. Android Bubblewrap or PWABuilder), use Clover's 512px and maskable artwork, choose the actual unique package ID, establish Digital Asset Links ownership, sign the package and test on real devices. For iOS App Store distribution a proper signed native build and Apple's review are necessary; a bare website wrapper may fail minimum functionality review. Do not imply native approval or offer an IPA until those steps are complete. The 1024px icon is supplied for use in a subsequent native project. No APK/AAB/IPA or native build project is included in this ZIP. Account registration, distribution and business services must be handled by eligible authorized operators.

References:
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing
- https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios

## 5. Verification

Run `node tests/mobile-checks.cjs` for manifest dimensions, install route, QR matrix and offline caching policy checks. Build using `npm run build` after dependency installation. Check the manifest, service worker and install eligibility in browser developer tools. Then scan the deployed QR on actual Android and iOS devices, install the PWA, verify the icon, app launcher, safe-area layout and navigation. Test account sign-in, live catalogue and reservations with authorized staging accounts. Confirm that the offline fallback never claims an order succeeded. Validate all previous payment and courier integration limitations from `README-INTEGRATIONS.md` before commercial use.

Validation in this environment: QR round-trip decode, icon dimensions, manifest files, URL validation, TypeScript syntax-only checks, existing demo workflow tests and ZIP integrity. Full dependency installation/build and physical device installation were not verified here.
