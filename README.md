# Linkem Stores: iOS & Android app

A native shopping app for **linkemstores.com** (Odoo 19 Enterprise + Theme Prime), built with Expo / React Native. The same code builds both the App Store and the Google Play apps.

```
linkem-stores-app/
├── (repo root)     Mobile app (Expo SDK 58, Expo Router, TypeScript)
├── gateway/        Push-notification gateway (Node 20+, no dependencies, Dockerfile)
└── store-assets/   Store screenshots: iOS 6.9" (1290×2796) and Android phone (1080×1920)
```

---

## 1. What the app does

| Area | How it works |
|---|---|
| **Catalog** (~880 products, 27 categories, 60+ brands) | Read live from the store's public website routes. The full catalog is cached on the phone, so browsing, filters, sorting and search are instant and work offline. The cache refreshes every 30 minutes. |
| **Product pages** | Variant pickers (colour, storage…) use the site's own default selection and exclusions. Live price, discount, stock and "available for in-store pickup" come from Odoo's `get_combination_info`. Includes "Notify me" for out-of-stock items, share, wishlist and similar products. |
| **Bag & checkout** | The bag is kept on the phone. When the customer taps **Checkout**, the bag is written into the Odoo website cart and Odoo's own secure checkout opens in an in-app web view (address → delivery → payment → confirmation). This keeps Odoo's pricelists, promotions, delivery rules and payment providers exactly as they are on the website. |
| **Account** | Native sign-in through Odoo's `/web/login` form (CSRF-protected, no database name or API key in the app). Sign-up, password reset, account details and **account deletion** (required by Apple) use Odoo's portal pages. |
| **Orders** | Native order list (portal access rules apply). Order details and "Track your order" open Odoo's portal / `/track` pages. |
| **Arabic / RTL** | Full Arabic interface with a right-to-left layout. The language follows the device and can be switched in Account. Prices use Latin digits with "ج.م". |
| **Push notifications** | The app registers with the gateway. The marketing team sends offers from `/admin` on the gateway, with deep links such as `/product/6191` or `/list?offers=1`. |
| **Services** | 0% instalments, trade-in, loyalty, insurance and Apple at Work info screens, with call and email actions. |

**Tested against the live site (14 Dec 2026):** categories, full catalog, variant parsing (iPhone 17: 5 colours × 2 storage), live price and stock, cart clear / add / quantity, guest checkout redirect (`/shop/checkout` → `/shop/address`), and wrong-password sign-in. Push was tested end to end through Expo's push service.

---

## 2. Run it locally

```bash
# run in the repository root
npm install
npx expo start            # then press i (iOS simulator) or a (Android emulator)
```

Push notifications and the checkout web view need a **development build**, not Expo Go:

```bash
npx eas-cli@latest build --profile development --platform ios   # or android
```

Quality checks: `npm run typecheck` · `npx expo lint` · `npx expo-doctor` (all passing).

Configuration lives in `app/src/config.ts`. These environment variables override it (see `.env.example`):

- `EXPO_PUBLIC_ODOO_URL` (default `https://www.linkemstores.com`)
- `EXPO_PUBLIC_GATEWAY_URL` (the push gateway URL; leave empty to turn push off)

---

## 3. Deploy the push gateway

```bash
cd gateway
docker build -t linkem-push .
docker run -d -p 8080:8080 -v linkem-push:/data \
  -e ADMIN_TOKEN="$(openssl rand -hex 24)" linkem-push
```

Put it behind HTTPS at `https://push.linkemstores.com`. This URL is already set in `eas.json`; change it there if you use a different one. The marketing team opens `https://push.linkemstores.com/admin`, pastes the admin token and sends a notification. It can go to everyone, English users only or Arabic users only.

---

## 4. Publish to the App Store and Google Play

Publish under **Linkem's own developer accounts**. Apple requires a branded retail app, especially one that uses Apple trademarks as an Authorised Reseller, to be submitted by the business itself.

### One-time setup (Linkem)
1. **Apple Developer Program** (organisation, USD 99/year). Enrolment needs a D-U-N-S number for Linkem.
2. **Google Play Console** (organisation, USD 25 one-time). New organisation accounts need identity and business verification.
3. **Expo account** for Linkem (free tier is enough to start). Then:
   ```bash
   cd app
   npx eas-cli@latest login
   npx eas-cli@latest init        # writes the projectId into app.json
   ```
4. Confirm the app IDs in `app.json`: `com.linkemstores.app` (iOS bundle ID and Android package). **These cannot be changed after the first release.**

### Build & submit
```bash
npm run build:ios          # EAS creates certificates and profiles automatically
npm run build:android      # EAS creates and stores the upload keystore
npm run submit:ios         # uploads to App Store Connect / TestFlight
npm run submit:android     # uploads to the Play "internal" track as a draft
```
Before submitting, fill in the `REPLACE_…` values in `eas.json`, and add the Google Play service-account JSON at `app/secrets/play-service-account.json`. That file is git-ignored.

Later JavaScript-only changes can ship without store review: `npx eas-cli@latest update --channel production`.

### Store listing kit

**Name:** Linkem Stores · **Subtitle (iOS):** Apple Authorised Reseller Egypt
**Category:** Shopping · **Age rating:** 4+ / Everyone · **Price:** Free

**Short description (Play, 80 chars):**
Shop iPhone, Mac, iPad, AirPods & accessories from Linkem Stores in Egypt.

**Description (EN):**
Shop genuine Apple products and premium accessories from Linkem Stores, an Apple Authorised Reseller in Egypt. Browse iPhone, iPad, Mac, Apple Watch, AirPods and 800+ accessories from brands like Anker, PITAKA, Spigen, UAG and JBL. Check live prices and stock, choose your colour and storage, save favourites, and check out securely. Track your orders, discover the latest offers, and switch between English and Arabic at any time.

**Description (AR):**
تسوّق منتجات Apple الأصلية وأفضل الإكسسوارات من لينك إم ستورز، موزع Apple المعتمد في مصر. تصفّح آيفون وآيباد وماك وApple Watch وAirPods وأكثر من 800 إكسسوار من أشهر العلامات. اطّلع على الأسعار والتوفر لحظياً، واختر اللون والسعة، واحفظ المفضلة، وأتمم طلبك بأمان. تابع طلباتك واكتشف أحدث العروض، مع واجهة كاملة باللغتين العربية والإنجليزية.

**Keywords (iOS, 100 chars):** iphone,apple,egypt,mac,ipad,airpods,accessories,case,charger,linkem,watch,magsafe

**Screenshots:** `store-assets/ios-6.9in` (App Store) and `store-assets/android-phone` (Play). Play also needs a 1024×500 feature graphic, and Linkem's marketing team should design one.

**Privacy (App Store "nutrition label" / Play Data safety):**
- Contact info (name, email, phone, address): collected for account and order fulfilment. Linked to the user. Not used for tracking.
- Purchase history: for order history. Linked to the user.
- Device ID (push token): for notifications. Optional, can be turned off in the app.
- Payment card data is entered on the payment provider's page. The app does not collect or store it.
- No third-party advertising SDKs in the app. *Linkem should confirm this matches the tags (Google Analytics / Meta) running on its checkout pages, since those pages load inside the app.*
- Privacy policy URL: https://www.linkemstores.com/privacy-policy

**App Review notes (Apple):** Give Apple a **test customer account** (email and password) created in Odoo. Also state: "Physical goods only; payment is handled by Linkem's payment provider on the checkout page; account deletion is available under Account → Delete account."

---

## 5. Linkem IT checklist (Odoo admin)

1. **Create a test portal user** for App Review, with an address and one past order.
2. **Account deletion:** confirm that `/my/security` shows *Delete account* for portal users. Apple rejects apps without in-app deletion.
3. **Universal links (optional):** to open `linkemstores.com/shop/...` links directly in the app, serve `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` from Odoo. The values come from the EAS build (Team ID, SHA-256 fingerprint).
4. **Security fixes found while testing the live site. Recommended regardless of the app:**
   - Public JSON errors return full **Python tracebacks** (`"debug": "Traceback…"`) to anonymous visitors. This exposes server paths and module names. It usually means the database is running in a debug / dev mode: turn it off on production (Odoo.sh: production branch, no `--dev` flags).
   - `/theme_prime/get_products_data` accepts **any domain from anonymous users**. That could let someone probe non-public product fields, such as cost. Ask the Theme Prime vendor to whitelist the filterable fields. The app only filters on `id`, `public_categ_ids` and `dr_brand_value_id`.
5. **Theme or Odoo upgrades:** the app depends on these routes: `/theme_prime/get_products_data`, `/theme_prime/get_categories_list`, `/website_sale/get_combination_info`, `/shop/cart/add|clear|quantity`, `/shop/add/stock_notification`, `/web/login`, `/web/session/get_session_info`, `/web/dataset/call_kw` (sale.order). Re-test the app after any Theme Prime or Odoo major upgrade.

---

## 6. Known limits & next steps

- **Product names and descriptions are English only.** The website has no Arabic language installed. Install Arabic in Odoo and translate the products, and the app can request `ar_001` content.
- **Service copy** (instalments, trade-in, loyalty, insurance) is neutral placeholder text in `app/src/i18n/strings.ts` (`svc*` keys). Replace it with Linkem's real terms. Add a `path` in `app/src/content.ts` once each service has a web page.
- **iOS sign-up:** WKWebView keeps its cookies separate from native requests. After creating an account in the web view, the customer is asked to sign in once natively. This is handled automatically.
- **Wishlist** is stored on the device and not synced with the website wishlist.
- **Home banners** are a branded native hero card. Banner images can be added later as Odoo-managed content.
