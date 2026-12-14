import { absUrl } from '../config';

export class OdooError extends Error {
  constructor(
    message: string,
    public code?: number,
    public kind?: string,
  ) {
    super(message);
  }
}

let rpcId = 1;

/**
 * Calls an Odoo JSON-RPC route on the website. Native fetch keeps the Odoo
 * `session_id` cookie automatically, and shares it with the checkout web view,
 * so the cart and login carry over between native screens and web pages.
 */
export async function rpc<T>(route: string, params: Record<string, unknown> = {}, timeoutMs = 30000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(absUrl(route), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'call', id: rpcId++, params }),
      signal: controller.signal,
    });
    if (!res.ok) throw new OdooError(`HTTP ${res.status}`, res.status, 'http');
    const data = await res.json();
    if (data.error) {
      // Never surface Odoo debug tracebacks to customers.
      throw new OdooError(data.error.data?.message ?? data.error.message ?? 'Odoo error', data.error.code, data.error.data?.name);
    }
    return data.result as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function getHtml(path: string): Promise<string> {
  const res = await fetch(absUrl(path), { credentials: 'include', headers: { Accept: 'text/html' } });
  if (!res.ok) throw new OdooError(`HTTP ${res.status}`, res.status, 'http');
  return res.text();
}

export function decodeEntities(s: string) {
  return s
    .replace(/&#34;|&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;| /g, ' ')
    .replace(/&amp;/g, '&');
}

/** Converts Odoo HTML descriptions to readable plain text paragraphs. */
export function htmlToText(html: string | false | null | undefined) {
  if (!html) return '';
  return decodeEntities(
    html
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}
