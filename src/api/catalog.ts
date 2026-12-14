import AsyncStorage from '@react-native-async-storage/async-storage';
import { absUrl, config } from '../config';
import { decodeEntities, getHtml, htmlToText, rpc } from './odoo';
import type { Availability, Brand, Category, ProductDetail, ProductSummary, VariantAttribute } from './types';

/*
 * Catalog data comes from public, read-only website routes that the Linkem
 * storefront already uses (Odoo 19 + Theme Prime):
 *   /theme_prime/get_products_data      product cards (published products only)
 *   /theme_prime/get_categories_list    eCommerce categories
 *   /website_sale/get_combination_info  live price / stock for a variant
 * Nothing here needs an API key, so no secret ships inside the app.
 */

type RawProduct = {
  id: number;
  name: string;
  website_url: string;
  price_raw: number;
  list_price_raw: number;
  has_discounted_price: boolean;
  img_medium: string;
  img_large?: string;
  public_categ_ids?: number[];
  dr_brand_value_id?: [number, string] | false;
  create_date?: string;
  lk_promo_note?: string | false;
  lk_promo_cash_only?: boolean;
  itr_hide_add_to_cart?: boolean;
  description_ecommerce?: string | false;
  product_template_image_ids?: number[];
};

const LIST_FIELDS = ['public_categ_ids', 'dr_brand_value_id', 'create_date'];

const brandName = (v: RawProduct['dr_brand_value_id']) =>
  v ? v[1].replace(/^Brands?:\s*/i, '').trim() : undefined;

function toSummary(p: RawProduct): ProductSummary {
  const price = p.price_raw;
  const listPrice = Math.max(p.list_price_raw, price);
  return {
    id: p.id,
    name: p.name,
    price,
    listPrice,
    onSale: p.has_discounted_price || listPrice - price > 0.01,
    image: absUrl(p.img_medium),
    imageLarge: absUrl(p.img_large || p.img_medium.replace('image_512', 'image_1024')),
    url: p.website_url,
    categoryIds: p.public_categ_ids ?? [],
    brandId: p.dr_brand_value_id ? p.dr_brand_value_id[0] : undefined,
    brandName: brandName(p.dr_brand_value_id),
    createdAt: p.create_date,
    promoNote: p.lk_promo_note || undefined,
    cashOnly: !!p.lk_promo_cash_only,
    hideAddToCart: !!p.itr_hide_add_to_cart,
  };
}

async function queryProducts(domain: unknown[], opts: { limit?: number; order?: string; fields?: string[] } = {}) {
  const res = await rpc<{ products: RawProduct[] }>(
    '/theme_prime/get_products_data',
    { domain, limit: opts.limit ?? 40, order: opts.order, fields: opts.fields ?? LIST_FIELDS },
    60000,
  );
  return res.products ?? [];
}

/* ---------- Full catalog (≈900 products, ~130 KB gzipped) ----------
 * Loaded once, cached on the device, refreshed in the background. All
 * browsing, filtering, sorting and search then runs instantly on-device. */
const CATALOG_KEY = 'lk-catalog-v1';
type CatalogCache = { at: number; products: ProductSummary[] };

export async function loadCachedCatalog(): Promise<CatalogCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CATALOG_KEY);
    return raw ? (JSON.parse(raw) as CatalogCache) : null;
  } catch {
    return null;
  }
}

export async function fetchCatalog(): Promise<ProductSummary[]> {
  const raw = await queryProducts([], { limit: 5000, order: 'website_sequence asc, id desc' });
  const products = raw.map(toSummary);
  AsyncStorage.setItem(CATALOG_KEY, JSON.stringify({ at: Date.now(), products } satisfies CatalogCache)).catch(() => {});
  return products;
}

export const isCatalogFresh = (c: CatalogCache | null) => !!c && Date.now() - c.at < config.catalogTtlMs;

/** First page for a category or brand, shown while the full catalog loads on first launch. */
export async function fetchQuickList(opts: { categoryId?: number; brandId?: number }) {
  const domain: unknown[] = [];
  if (opts.categoryId) domain.push(['public_categ_ids', 'child_of', opts.categoryId]);
  if (opts.brandId) domain.push(['dr_brand_value_id', '=', opts.brandId]);
  return (await queryProducts(domain, { limit: 40, order: 'website_sequence asc, id desc' })).map(toSummary);
}

/** Small targeted query used for the first screen while the full catalog loads. */
export async function fetchNewArrivals(limit = 12) {
  return (await queryProducts([], { limit, order: 'create_date desc' })).map(toSummary);
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await rpc<{ categories: any[] }>('/theme_prime/get_categories_list', {});
  return (res.categories ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    parentId: c.parent_id ? (Array.isArray(c.parent_id) ? c.parent_id[0] : c.parent_id) : null,
    childIds: c.child_id ?? [],
    image: absUrl(String(c.img_small).replace('image_128', 'image_512')),
    cover: c.dr_category_sidebar_cover ? absUrl(c.dr_category_sidebar_cover) : undefined,
  }));
}

export function brandsFrom(products: ProductSummary[]): Brand[] {
  const map = new Map<number, Brand>();
  for (const p of products) {
    if (!p.brandId || !p.brandName) continue;
    const b = map.get(p.brandId) ?? { id: p.brandId, name: p.brandName, count: 0 };
    b.count++;
    map.set(p.brandId, b);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

/** All category ids under (and including) a root, for "child_of" style filtering. */
export function descendantIds(categories: Category[], rootId: number): Set<number> {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out = new Set<number>();
  const walk = (id: number) => {
    if (out.has(id)) return;
    out.add(id);
    byId.get(id)?.childIds.forEach(walk);
    categories.filter((c) => c.parentId === id).forEach((c) => walk(c.id));
  };
  walk(rootId);
  return out;
}

export type SortKey = 'featured' | 'newest' | 'priceAsc' | 'priceDesc' | 'name';
export function sortProducts(list: ProductSummary[], sort: SortKey) {
  const a = [...list];
  switch (sort) {
    case 'newest':
      return a.sort((x, y) => (y.createdAt ?? '').localeCompare(x.createdAt ?? '') || y.id - x.id);
    case 'priceAsc':
      return a.sort((x, y) => x.price - y.price);
    case 'priceDesc':
      return a.sort((x, y) => y.price - x.price);
    case 'name':
      return a.sort((x, y) => x.name.localeCompare(y.name));
    default:
      return a;
  }
}

/** Forgiving multi-word search over name and brand. */
export function searchProducts(list: ProductSummary[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list
    .map((p) => {
      const hay = `${p.name} ${p.brandName ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return null;
      const score = (p.name.toLowerCase().startsWith(words[0]) ? 2 : 0) + (p.brandName?.toLowerCase() === words[0] ? 1 : 0);
      return { p, score };
    })
    .filter((x): x is { p: ProductSummary; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

/* ---------- Product detail ---------- */
export async function fetchProductDetail(id: number): Promise<ProductDetail> {
  const [raw] = await queryProducts([['id', '=', id]], {
    limit: 1,
    fields: [...LIST_FIELDS, 'description_ecommerce', 'product_template_image_ids'],
  });
  if (!raw) throw new Error('Product not found');
  const summary = toSummary(raw);
  const gallery = [
    summary.imageLarge,
    ...(raw.product_template_image_ids ?? []).map((i) => absUrl(`/web/image/product.image/${i}/image_1024`)),
  ];

  // Variant choices are read from the product page itself (the same inputs
  // Odoo's configurator renders), keeping the site's value order and default.
  const attributes: VariantAttribute[] = [];
  const fixedValueIds: number[] = [];
  const defaults: Record<string, number> = {};
  let exclusions: Record<string, number[]> = {};
  try {
    const html = await getHtml(raw.website_url);
    const ex = html.match(/data-attribute-exclusions="([^"]*)"/);
    if (ex) exclusions = JSON.parse(decodeEntities(ex[1])).exclusions ?? {};
    const groups = new Map<string, { id: number; name: string }[]>();
    const seen = new Set<number>();
    for (const tag of html.match(/<(input|option)\b[^>]*data-value-id="\d+"[^>]*>/g) ?? []) {
      const attr = (k: string) => tag.match(new RegExp(`${k}="([^"]*)"`))?.[1];
      const id = Number(attr('data-value-id'));
      const attrName = decodeEntities(attr('data-attribute-name') ?? '');
      if (!id || !attrName || seen.has(id)) continue;
      seen.add(id);
      if (!groups.has(attrName)) groups.set(attrName, []);
      groups.get(attrName)!.push({ id, name: decodeEntities(attr('data-value-name') ?? attr('title') ?? String(id)) });
      if (/\b(checked|selected)\b/.test(tag)) defaults[attrName] = id;
    }
    for (const [name, values] of groups) {
      if (/^brands?$/i.test(name) || values.length === 1) fixedValueIds.push(values[0].id);
      else attributes.push({ name, values });
    }
  } catch {
    // Product page unavailable: fall back to the default variant.
  }

  return { ...summary, description: htmlToText(raw.description_ecommerce), gallery, attributes, fixedValueIds, defaults, exclusions };
}

export async function fetchAvailability(templateId: number, combination: number[]): Promise<Availability> {
  const r = await rpc<any>('/website_sale/get_combination_info', {
    product_template_id: templateId,
    product_id: false,
    combination,
    add_qty: 1,
  });
  const price = Number(r.price);
  const listPrice = Math.max(Number(r.list_price), price);
  const freeQty = Number(r.free_qty ?? 0);
  const tracked = r.is_storable !== false;
  return {
    productId: r.product_id || false,
    displayName: r.display_name,
    possible: !!r.is_combination_possible,
    price,
    listPrice,
    onSale: !!r.has_discounted_price || listPrice - price > 0.01,
    freeQty,
    inStock: !tracked || r.allow_out_of_stock_order || (r.delivery_stock_data?.in_stock ?? freeQty > 0),
    inStoreStock: !!r.in_store_stock_data?.in_stock,
    allowOutOfStock: !!r.allow_out_of_stock_order,
    hasStockNotification: !!r.has_stock_notification,
    promoNote: r.lk_promo_note || undefined,
    cashOnly: !!r.lk_promo_cash_only,
    image: r.product_id
      ? config.preview
        ? r.image_url
        : absUrl(`/web/image/product.product/${r.product_id}/image_1024`)
      : undefined,
  };
}

export async function requestStockNotification(productId: number, email: string) {
  await rpc('/shop/add/stock_notification', { email, product_id: productId });
}
