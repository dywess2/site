/* Локальная копия Cloudflare: оба Worker, общая база, поддельный издатель ключей Access. В интернет не ходит */
import { Miniflare, Response } from 'miniflare'; import * as jose from 'jose'; import fs from 'fs';
export const TEAM = 'test-team.cloudflareaccess.com', AUD = 'aud-test', ME = 'owner@example.com';
export const keys = await jose.generateKeyPair('RS256', { extractable: true }), other = await jose.generateKeyPair('RS256');
const jwk = { ...(await jose.exportJWK(keys.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
export const site = { config: fs.readFileSync(process.env.SITE_DIR + '/config.js', 'utf8'), down: false };
export const token = ({ aud = [AUD], iss = 'https://' + TEAM, exp = '1h', email = ME, kid = 'k1', key = keys.privateKey } = {}) => new jose.SignJWT({ email, type: 'app' }).setProtectedHeader({ alg: 'RS256', kid }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);
/* триггеры содержат «;» внутри, поэтому режем с учётом BEGIN … END */
export const parts = q => { const o = []; let b = ''; for (const l of q.replace(/--.*$/gm, '').split('\n')) { b += l + '\n'; if (/;\s*$/.test(l) && (!/\bBEGIN\b/.test(b) || /^END;/.test(l.trim()))) { if (b.trim() !== ';') o.push(b.trim().replace(/;$/, '')); b = ''; } } return o.filter(x => x.trim()); };
export async function world(opt = {}) {
  const base = { modules: true, compatibilityDate: '2026-07-01', cachePersist: false, d1Databases: { DB: 'studio' }, outboundService: r => { const u = new URL(r.url); if (u.hostname === TEAM && u.pathname === '/cdn-cgi/access/certs') return Response.json({ keys: [jwk] }); if (u.hostname === 'raw.githubusercontent.com') { const f = 'dist/ui/' + u.pathname.split('/').pop(); return fs.existsSync(f) ? new Response(site.tamper ? 'alert(1)' : fs.readFileSync(f, 'utf8')) : new Response('', { status: 404 }); } if (u.hostname === 'dywess.com' && !site.down) return new Response(site.config); return new Response('no', { status: 502 }); } };
  const mf = new Miniflare({ workers: [
    { ...base, name: 'api', scriptPath: 'dist/api/api.js', routes: ['api.dywess.com/*'], ratelimits: { PER_IP: { namespace_id: '1', simple: { limit: opt.limit || 1e6, period: 60 } }, TOTAL: { namespace_id: '2', simple: { limit: 1e6, period: 60 } } }, bindings: { ...(opt.cap ? { LIKE_CAP: String(opt.cap) } : {}), HOST: 'api.dywess.com', SITE: 'https://dywess.com', ORIGINS: 'https://dywess.com', MAX_BEACONS: String(opt.max || 35000), CRON_TRIM: '20 19 * * *' } },
    { ...base, name: 'admin', scriptPath: 'dist/admin/admin.js', routes: ['admin.dywess.com/*'], bindings: { HOST: 'admin.dywess.com', SITE: 'https://dywess.com', ...(opt.bare ? {} : { TEAM_DOMAIN: TEAM, POLICY_AUD: AUD, ALLOWED_EMAILS: ME }) } }] });
  const db = await mf.getD1Database('DB', 'api');
  for (const f of fs.readdirSync('migrations').sort()) for (const s of parts(fs.readFileSync('migrations/' + f, 'utf8'))) await db.prepare(s).run();
  return { mf, db };
}
