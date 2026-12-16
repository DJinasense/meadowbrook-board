// Vercel serverless function: appends one row to the private visit log
// (public.visit_log, admin-readable only). The site calls it once per screen.
//
// IP and place come from Vercel's request headers. Bots, static-asset paths and
// malformed requests are dropped. Rows older than 90 days are purged: roughly
// 1 request in 50 triggers a purge (a daily pg_cron job does it too, if present).
//
// Env vars (Vercel project settings):
//   SUPABASE_SERVICE_ROLE_KEY   required. NEVER give it a VITE_ prefix.
//   VITE_SUPABASE_URL           already set for the frontend build

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const BOT_UA = /bot|crawl|spider|slurp|scrape|fetch|preview|monitor|uptime|headless|lighthouse|facebookexternalhit|whatsapp|curl|wget|python-requests|axios|go-http|java\//i;
const ASSET_PATH = /\.[a-z0-9]{2,5}$/i;

const clip = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);
const header = (req, name) => {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v;
};
function decode(v) {
  if (!v) return null;
  try { return decodeURIComponent(v); } catch { return v; }
}

async function rest(path, init) {
  return fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!SUPABASE_URL || !SERVICE_KEY) return res.status(200).json({ skipped: 'not configured' });

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  const path = typeof body.path === 'string' ? body.path : '';
  if (!path.startsWith('/') || path.length > 300 || ASSET_PATH.test(path)) {
    return res.status(200).json({ skipped: 'path' });
  }

  const ua = header(req, 'user-agent') || '';
  if (!ua || BOT_UA.test(ua)) return res.status(200).json({ skipped: 'bot' });

  const forwarded = header(req, 'x-forwarded-for');
  const ip = clip(header(req, 'x-real-ip') || (forwarded ? forwarded.split(',')[0].trim() : ''), 64);

  const row = {
    path: clip(path, 300),
    ip,
    country: clip(header(req, 'x-vercel-ip-country'), 8),
    region: clip(decode(header(req, 'x-vercel-ip-country-region')), 64),
    city: clip(decode(header(req, 'x-vercel-ip-city')), 96),
    user_agent: clip(ua, 400),
    referrer: clip(body.referrer, 500),
  };

  const ins = await rest('/rest/v1/visit_log', { method: 'POST', body: JSON.stringify(row), headers: { Prefer: 'return=minimal' } });
  if (!ins.ok) return res.status(200).json({ skipped: 'insert failed' });

  if (Math.random() < 0.02) {
    await rest('/rest/v1/rpc/purge_old_visits', { method: 'POST', body: '{}' }).catch(() => {});
  }
  return res.status(200).json({ ok: true });
}

function safeParse(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
