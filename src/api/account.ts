import { absUrl, config } from '../config';
import type { CartLine, SessionUser } from '../store';
import { getHtml, OdooError, rpc } from './odoo';
import type { Order } from './types';

/* ---------- Cart sync ----------
 * Writes the device bag into the Odoo website cart right before checkout.
 * Clearing first makes the web checkout match the app bag exactly. */
export async function syncCartToOdoo(lines: CartLine[]) {
  await rpc('/shop/cart/clear', {});
  const warnings: string[] = [];
  for (const l of lines) {
    const r = await rpc<{ warning?: string; quantity?: number }>('/shop/cart/add', {
      product_template_id: l.templateId,
      product_id: l.productId,
      quantity: l.qty,
    });
    if (r?.warning) warnings.push(r.warning);
  }
  const qty = await rpc<number>('/shop/cart/quantity', {});
  return { qty, warnings };
}

/* ---------- Authentication ----------
 * Uses Odoo's own /web/login form (CSRF-protected), so no database name or
 * API key is needed in the app. The resulting session cookie is shared with
 * the checkout and "My account" web views. */
export type LoginResult = { ok: true; user: SessionUser } | { ok: false; reason: 'invalid' | 'extra_step' | 'network' };

export async function login(email: string, password: string): Promise<LoginResult> {
  try {
    const page = await getHtml('/web/login');
    const csrf = page.match(/name="csrf_token"\s+value="([^"]+)"/)?.[1];
    if (!csrf) throw new Error('csrf');
    const body = new URLSearchParams({ csrf_token: csrf, login: email.trim(), password, redirect: '/my' }).toString();
    const res = await fetch(absUrl('/web/login'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/html' },
      body,
    });
    const finalUrl = res.url || '';
    if (/\/web\/login\/totp|\/auth_totp|\/web\/login\/mfa/.test(finalUrl)) return { ok: false, reason: 'extra_step' };
    const user = await getSessionUser();
    if (user) return { ok: true, user };
    return { ok: false, reason: 'invalid' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const info = await rpc<any>('/web/session/get_session_info', {});
    if (!info?.uid) return null;
    return {
      uid: info.uid,
      name: info.name || info.partner_display_name || info.username,
      login: info.username,
      partnerId: info.partner_id,
    };
  } catch (e) {
    if (e instanceof OdooError) return null; // "Session expired" = guest
    throw e;
  }
}

export async function logout() {
  try {
    await rpc('/web/session/destroy', {});
  } catch {
    /* already signed out */
  }
}

/* ---------- Orders (customer portal access rules apply) ---------- */
export async function fetchOrders(): Promise<Order[]> {
  const rows = await rpc<any[]>('/web/dataset/call_kw/sale.order/search_read', {
    model: 'sale.order',
    method: 'search_read',
    args: [],
    kwargs: {
      domain: [['state', 'in', ['sale', 'done', 'sent', 'cancel']]],
      fields: ['name', 'date_order', 'state', 'amount_total', 'order_line', 'access_url'],
      order: 'date_order desc',
      limit: 50,
    },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    date: r.date_order,
    state: r.state,
    total: r.amount_total,
    itemCount: r.order_line?.length ?? 0,
    accessUrl: r.access_url || `${config.pages.orders}/${r.id}`,
  }));
}
