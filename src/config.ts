/**
 * Central configuration. Values can be overridden at build time with
 * EXPO_PUBLIC_* environment variables (see .env.example and eas.json).
 */
export const config = {
  /** Odoo website the app talks to. Native apps call it directly (no CORS). */
  odooUrl: (process.env.EXPO_PUBLIC_ODOO_URL ?? 'https://www.linkemstores.com').replace(/\/$/, ''),
  /** Public site used for share links and web pages opened in the app. */
  siteUrl: 'https://www.linkemstores.com',
  /** Optional push gateway (see /gateway). Leave empty to disable push registration. */
  gatewayUrl: (process.env.EXPO_PUBLIC_GATEWAY_URL ?? '').replace(/\/$/, ''),
  /** Browser preview build that runs on a bundled catalog snapshot (never set for store builds). */
  preview: process.env.EXPO_PUBLIC_PREVIEW === '1',
  currencySymbol: { en: 'LE', ar: 'ج.م' },
  /** Catalog cache lifetime on the device. Product pages always re-check live price & stock. */
  catalogTtlMs: 30 * 60 * 1000,
  store: {
    name: 'Linkem Stores',
    address: '6 Mohamed Ezzat St, Heliopolis, Cairo, Egypt',
    phones: ['+20 2 2414 9900', '+20 2 2414 9800'],
    email: 'info@linkemstores.com',
    mapsQuery: 'Linkem Stores 6 Mohamed Ezzat St Heliopolis Cairo',
  },
  pages: {
    track: '/track',
    offers: '/offers',
    contact: '/contactus',
    privacy: '/privacy-policy',
    returns: '/refund-return-exchange-policy',
    shipping: '/shipping-delivery-policy',
    signup: '/web/signup',
    resetPassword: '/web/reset_password',
    myAccount: '/my/account',
    security: '/my/security',
    orders: '/my/orders',
    cart: '/shop/cart',
    checkout: '/shop/checkout',
  },
} as const;

export const absUrl = (path: string) =>
  /^(https?:|blob:|data:|\.\/)/.test(path) ? path : `${config.odooUrl}${path.startsWith('/') ? '' : '/'}${path}`;

/** Pages opened in the in-app web view always use the real site (keeps the login cookie domain consistent). */
export const siteUrl = (path: string) =>
  path.startsWith('http') ? path : `${config.siteUrl}${path.startsWith('/') ? '' : '/'}${path}`;
