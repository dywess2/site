/* Лайки. Клиент сообщает только «поставить» или «снять», число всегда считает база.
   GET /likes  общие счётчики всех эдитов одним запросом, хранятся в кеше 20 секунд
   POST /mine  какие эдиты лайкнул этот браузер, в кеш не попадает
   POST /like  поставить или снять */
import { dayOf, utcDay, NOW } from './rollup.js';

const hex = async (s, n = 16) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, n).map(x => x.toString(16).padStart(2, '0')).join('');
export const who = v => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v) ? hex('like|' + v) : null;
/* у IPv6 одному человеку принадлежит целая сеть /64 */
export const net = ip => { if (!ip.includes(':')) return ip; const [a, b = ''] = ip.split('::'), l = a.split(':').filter(Boolean), r = b.split(':').filter(Boolean); return (ip.includes('::') ? [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r] : l).slice(0, 4).join(':'); };

const FRESH = 20;
export async function counts(env, ctx, url) {
  const key = new Request(url.origin + '/likes'), box = caches.default, hit = await box.match(key).catch(() => null);
  if (hit) return hit.text();
  const r = await env.DB.prepare(`SELECT ${NOW} at, (SELECT json_group_object(edit, n) FROM like_counts) v`).first();
  const text = `{"at":${r.at},"n":${r.v || '{}'}}`;
  ctx.waitUntil(box.put(key, new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + FRESH } })).catch(() => {}));
  return text;
}
export const mine = async (env, w) => (await env.DB.prepare('SELECT edit FROM likes WHERE who=?1').bind(w).all()).results.map(x => x.edit);

let salt = null;
async function saltOf(env, day) {
  if (salt?.day === day) return salt.v;
  const v = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  const r = await env.DB.batch([env.DB.prepare('INSERT INTO like_salt(day,v) VALUES(?1,?2) ON CONFLICT(day) DO NOTHING').bind(day, v), env.DB.prepare('SELECT v FROM like_salt WHERE day=?1').bind(day)]);
  salt = { day, v: r[1].results[0].v };
  return salt.v;
}

/* Расход бесплатного лимита: лайк меняет до 6 строк, обычная пачка событий 2. Счёт по дню UTC, как у Cloudflare */
export const COST = 3;
export const LIKED = '(SELECT COALESCE(SUM(added+removed),0) FROM like_days WHERE day>=?1)';

/* Одна транзакция. Повтор запроса ничего не меняет: пара браузер+эдит уникальна в базе */
export async function set(env, w, edit, on, ip) {
  const t = Date.now(), day = dayOf(t), see = env.DB.prepare(`SELECT ${NOW} at, COALESCE((SELECT n FROM like_counts WHERE edit=?2),0) n, EXISTS(SELECT 1 FROM likes WHERE who=?1 AND edit=?2) yes`).bind(w, edit);
  let r;
  if (on) {
    const k = await hex([await saltOf(env, day), net(ip), edit].join('|'), 12);
    r = await env.DB.batch([
      env.DB.prepare(`INSERT INTO likes(who,edit,day,ts) SELECT ?1,?2,?3,?4 WHERE COALESCE((SELECT n FROM like_guard WHERE day=?3 AND k=?5),0) < ?6 ON CONFLICT(who,edit) DO NOTHING`).bind(w, edit, day, t, k, Number(env.LIKE_CAP || 60)),
      env.DB.prepare('INSERT INTO like_guard(day,k,n) SELECT ?1,?2,1 WHERE changes()>0 ON CONFLICT(day,k) DO UPDATE SET n=n+1').bind(day, k), see]);
  } else r = await env.DB.batch([env.DB.prepare('DELETE FROM likes WHERE who=?1 AND edit=?2').bind(w, edit), see]);
  const x = r.at(-1).results[0];
  return { on: !!x.yes, n: x.n, at: x.at };
}
