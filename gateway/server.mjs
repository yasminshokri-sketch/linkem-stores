// Linkem Stores push gateway — zero dependencies, Node 20+.
//
//   POST   /devices            {token, platform, lang, partnerId}   (called by the app)
//   DELETE /devices/:token                                         (called by the app)
//   POST   /broadcast          {title, body, path?, lang?, partnerIds?}  Bearer ADMIN_TOKEN
//   GET    /admin              simple send form for the marketing team
//   GET    /health
//
// Tokens are kept in a JSON file (DATA_FILE). For more than ~50k devices,
// swap the store for Postgres/Redis; the HTTP contract stays the same.

import { createServer } from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { timingSafeEqual } from 'node:crypto';

const PORT = Number(process.env.PORT ?? 8080);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? '';
const DATA_FILE = process.env.DATA_FILE ?? './devices.json';
const EXPO_ACCESS_TOKEN = process.env.EXPO_ACCESS_TOKEN ?? ''; // optional, if "enhanced push security" is on in Expo
const TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/;

if (!ADMIN_TOKEN || ADMIN_TOKEN.length < 24) {
  console.error('Set ADMIN_TOKEN (at least 24 random characters).');
  process.exit(1);
}

/** @type {Map<string, {platform:string, lang:string, partnerId:number|null, updatedAt:string}>} */
let devices = new Map();
if (existsSync(DATA_FILE)) devices = new Map(Object.entries(JSON.parse(await readFile(DATA_FILE, 'utf8'))));

let saving = Promise.resolve();
const save = () =>
  (saving = saving.then(async () => {
    const tmp = `${DATA_FILE}.tmp`;
    await writeFile(tmp, JSON.stringify(Object.fromEntries(devices)));
    await rename(tmp, DATA_FILE);
  }));

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

const readJson = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 64 * 1024) reject(new Error('too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
  });

const isAdmin = (req) => {
  const given = Buffer.from((req.headers.authorization ?? '').replace(/^Bearer\s+/i, ''));
  const want = Buffer.from(ADMIN_TOKEN);
  return given.length === want.length && timingSafeEqual(given, want);
};

// Simple per-IP rate limit for the public device endpoints.
const hits = new Map();
const limited = (ip) => {
  const now = Date.now();
  const h = hits.get(ip)?.filter((t) => now - t < 60_000) ?? [];
  h.push(now);
  hits.set(ip, h);
  return h.length > 30;
};

async function pushToExpo(messages) {
  const tickets = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const r = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(chunk),
    });
    const json = await r.json();
    (json.data ?? []).forEach((ticket, j) => tickets.push({ to: chunk[j].to, ...ticket }));
  }
  // Forget devices whose app was uninstalled.
  let removed = 0;
  for (const t of tickets) {
    if (t.status === 'error' && t.details?.error === 'DeviceNotRegistered' && devices.delete(t.to)) removed++;
  }
  if (removed) await save();
  return { sent: tickets.filter((t) => t.status === 'ok').length, failed: tickets.filter((t) => t.status !== 'ok').length, removed };
}

const ADMIN_HTML = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Linkem push</title>
<style>body{font:15px system-ui;max-width:560px;margin:40px auto;padding:0 16px;color:#111}input,textarea,select{width:100%;padding:10px;margin:6px 0 14px;border:1px solid #ccc;border-radius:8px;font:inherit}button{background:#3093D1;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-weight:600}pre{background:#f5f5f7;padding:12px;border-radius:8px}</style>
<h2>Linkem Stores — send a notification</h2>
<label>Admin token<input id=k type=password></label>
<label>Audience<select id=l><option value="">Everyone</option><option value=en>English app users</option><option value=ar>Arabic app users</option></select></label>
<label>Title<input id=t maxlength=60 placeholder="New arrivals: iPhone 18 Pro"></label>
<label>Message<textarea id=b rows=3 maxlength=180 placeholder="Now available at Linkem Stores."></textarea></label>
<label>Open in app (optional)<input id=p placeholder="/list?offers=1  or  /product/6191"></label>
<button onclick="go()">Send</button><pre id=o></pre>
<script>async function go(){o.textContent='Sending…';const r=await fetch('broadcast',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+k.value},body:JSON.stringify({title:t.value,body:b.value,path:p.value||undefined,lang:l.value||undefined})});o.textContent=JSON.stringify(await r.json(),null,2)}</script>`;

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ?? req.socket.remoteAddress ?? '';
  try {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, devices: devices.size });
    if (req.method === 'GET' && url.pathname === '/admin') return send(res, 200, ADMIN_HTML, 'text/html; charset=utf-8');

    if (req.method === 'POST' && url.pathname === '/devices') {
      if (limited(ip)) return send(res, 429, { error: 'slow down' });
      const b = await readJson(req);
      if (!TOKEN_RE.test(b.token ?? '')) return send(res, 400, { error: 'invalid token' });
      devices.set(b.token, {
        platform: b.platform === 'ios' ? 'ios' : 'android',
        lang: b.lang === 'ar' ? 'ar' : 'en',
        partnerId: Number.isInteger(b.partnerId) ? b.partnerId : null,
        updatedAt: new Date().toISOString(),
      });
      await save();
      return send(res, 200, { ok: true });
    }

    if (req.method === 'DELETE' && url.pathname.startsWith('/devices/')) {
      if (limited(ip)) return send(res, 429, { error: 'slow down' });
      if (devices.delete(decodeURIComponent(url.pathname.slice('/devices/'.length)))) await save();
      return send(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/broadcast') {
      if (!isAdmin(req)) return send(res, 401, { error: 'unauthorized' });
      const b = await readJson(req);
      if (!b.title || !b.body) return send(res, 400, { error: 'title and body are required' });
      const targets = [...devices].filter(
        ([, d]) => (!b.lang || d.lang === b.lang) && (!Array.isArray(b.partnerIds) || b.partnerIds.includes(d.partnerId)),
      );
      const messages = targets.map(([to]) => ({
        to,
        title: String(b.title).slice(0, 100),
        body: String(b.body).slice(0, 240),
        sound: 'default',
        channelId: 'offers',
        data: typeof b.path === 'string' && b.path.startsWith('/') ? { path: b.path } : {},
      }));
      return send(res, 200, { targets: messages.length, ...(await pushToExpo(messages)) });
    }

    send(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e);
    send(res, 400, { error: 'bad request' });
  }
}).listen(PORT, () => console.log(`push gateway on :${PORT} (${devices.size} devices)`));
