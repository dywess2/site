/* Проверка входа. Cloudflare Access подписывает каждый запрос, а Worker сам проверяет подпись,
   издателя, приложение, срок и адрес почты. Нет настроек или ключей: вход закрыт. */
const enc = new TextEncoder();
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(raw(s)));

let keys = new Map(), keysFor = '', keysAt = 0;
async function key(team, kid) {
  const t = Date.now();
  if (keysFor !== team) { keys = new Map(); keysAt = 0; }
  if (t - keysAt > 3600000 || (!keys.has(kid) && t - keysAt > 30000)) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error('certs');
    const m = new Map();
    for (const k of (await r.json()).keys || []) if (k.kty === 'RSA' && k.kid)
      m.set(k.kid, await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
    keys = m; keysFor = team; keysAt = t;
  }
  return keys.get(kid);
}

export async function who(req, env) {
  const team = (env.TEAM_DOMAIN || '').replace(/^https:\/\//, '').replace(/\/+$/, ''), aud = env.POLICY_AUD;
  const mails = (env.ALLOWED_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !aud || !mails.length) return { status: 503 };
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token || token.length > 8192) return { status: 403 };
  try {
    const [h, p, s, more] = token.split('.');
    if (!s || more !== undefined) return { status: 403 };
    const head = json(h);
    if (head.alg !== 'RS256' || typeof head.kid !== 'string') return { status: 403 };
    const k = await key(team, head.kid);
    if (!k || !(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, raw(s), enc.encode(h + '.' + p)))) return { status: 403 };
    const c = json(p), now = Date.now() / 1000;
    if (c.iss !== 'https://' + team || !(Array.isArray(c.aud) ? c.aud : [c.aud]).includes(aud)) return { status: 403 };
    if (typeof c.exp !== 'number' || c.exp <= now || (c.nbf !== undefined && !(c.nbf <= now + 30))) return { status: 403 };
    if (typeof c.email !== 'string' || !mails.includes(c.email.toLowerCase())) return { status: 403 };
    return { email: c.email };
  } catch (e) { console.log('access', e.message); return { status: 403 }; }
}
