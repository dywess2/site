/* api.dywess.com: приём событий и лайки. Наружу отдаётся только число лайков, статистику через этот адрес прочитать нельзя */
import { catalog } from './catalog.js';
import { rollup, trim, dayOf, hourOf, utcDay, NOW } from './rollup.js';
import { counts, mine, set, who, net, COST, LIKED } from './likes.js';
import { agent, isBot, source, lang, clean } from './visitor.js';

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const gapOk = v => v === null || int(v, 0, 90);
const flag = v => v === 0 || v === 1;
const ACTS = ['fav', 'share', 'copy', 'open'];

/* Возвращает проверенную пачку или null. Лишние поля отбрасываются, неизвестные типы событий не проходят */
export function check(b, cat) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  if (typeof b.i !== 'string' || !/^[0-9a-f]{16}$/.test(b.i) || !int(b.n, 0, 500)) return null;
  if (!flag(b.v) || !flag(b.p) || !gapOk(b.g) || !int(b.a, 0, 600)) return null;
  const c = b.c ?? [], e = b.e ?? [], m = b.m ?? 0, x = b.x ?? [];
  if (!Array.isArray(c) || c.length > 30 || !Array.isArray(e) || e.length > 40 || !int(m, 0, 20) || !Array.isArray(x) || x.length > 40) return null;
  const links = new Set(cat.links.map(x => x.id)), edits = new Set(cat.edits.map(x => x.id));
  const cc = [], ee = [], xx = [];
  for (const x of c) {
    if (!Array.isArray(x) || x.length !== 2 || typeof x[0] !== 'string' || !gapOk(x[1])) return null;
    if (links.has(x[0])) cc.push([x[0], x[1]]);
  }
  for (const x of e) {
    /* [эдит, вручную, десятые секунды, доля 0-20, прошлая доля, звук, на весь экран, повтор, gap] */
    if (!Array.isArray(x) || x.length !== 9 || typeof x[0] !== 'string') return null;
    if (!flag(x[1]) || !int(x[2], 0, 6000) || !int(x[3], -1, 20) || !int(x[4], -1, 20) || !int(x[5], 0, 20) || !int(x[6], 0, 20) || !flag(x[7]) || !gapOk(x[8])) return null;
    if (x[4] > x[3]) return null;
    if (edits.has(x[0])) ee.push(x);
  }
  for (const a of x) {
    /* [эдит, действие, сколько раз] */
    if (!Array.isArray(a) || a.length !== 3 || typeof a[0] !== 'string' || !ACTS.includes(a[1]) || !int(a[2], 1, 20)) return null;
    if (edits.has(a[0])) xx.push(a);
  }
  return { sid: b.i, seq: b.n, visit: b.v, view: b.p, gap: b.g, act: b.a, ev: cc.length || ee.length || xx.length || m ? JSON.stringify({ c: cc, m, e: ee, ...(xx.length ? { x: xx } : {}) }) : null };
}
const unknown = (b, cat) => Array.isArray(b?.e) && b.e.some(x => typeof x?.[0] === 'string' && !cat.edits.some(k => k.id === x[0]))
  || Array.isArray(b?.x) && b.x.some(x => typeof x?.[0] === 'string' && !cat.edits.some(k => k.id === x[0]))
  || Array.isArray(b?.c) && b.c.some(x => typeof x?.[0] === 'string' && !cat.links.some(k => k.id === x[0]));

async function body(req, MAX = 4096) {
  if (Number(req.headers.get('content-length') || 0) > MAX || !req.body) return null;
  const rd = req.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    if ((size += value.length) > MAX) { await rd.cancel(); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let p = 0;
  for (const x of parts) { all.set(x, p); p += x.length; }
  try { return JSON.parse(new TextDecoder().decode(all)); } catch { return null; }
}

let used = 0, usedAt = 0, fullUntil = 0;
/* Стоп до превышения бесплатного лимита: остаток записей нужен панели и сворачиванию */
async function room(env, spare = 0) {
  const t = Date.now();
  if (t < fullUntil) return false;
  if (t - usedAt > 60000) {
    usedAt = t;
    used = (await env.DB.prepare(`SELECT COALESCE((SELECT beacons FROM usage WHERE day=?1),0)+${COST}*${LIKED} n`).bind(utcDay(t)).first())?.n || 0;
  }
  return used < Number(env.MAX_BEACONS || 35000) + spare;
}

const LIKE_SPARE = 6000;   /* лайки продолжают работать, когда счётчик посещений уже остановлен */
async function likes(req, env, ctx, url, ok, head, say, ua, hash) {
  const json = (v, s = 200) => new Response(typeof v === 'string' ? v : JSON.stringify(v), { status: s, headers: { ...head, 'content-type': 'application/json; charset=utf-8' } });
  try {
    if (url.pathname === '/likes') return req.method === 'GET' ? json(await counts(env, ctx, url)) : say(405);
    if (req.method !== 'POST') return say(405);
    if (!ok || isBot(ua)) return say(403);
    const b = await body(req, 300), w = await who(b?.v);
    if (!w) return say(400);
    if (url.pathname === '/mine') return (await env.PER_IP.limit({ key: 'm' + hash })).success ? json({ mine: await mine(env, w) }) : say(429);
    if (typeof b.e !== 'string' || b.e.length > 60 || !flag(b.on)) return say(400);
    /* отдельный запас на сеть и на браузер: случайная очередь нажатий проходит, поток от скрипта нет */
    if (!(await env.PER_IP.limit({ key: 'l' + hash })).success || !(await env.PER_IP.limit({ key: 'w' + w })).success) return say(429);
    let cat = await catalog(env);
    if (!cat.edits.some(x => x.id === b.e)) cat = await catalog(env, true);
    if (!cat.edits.some(x => x.id === b.e)) return say(400);
    if (!(await room(env, LIKE_SPARE))) return say(503);
    const r = await set(env, w, b.e, b.on === 1, req.headers.get('cf-connecting-ip') || '');
    used += COST;
    ctx.waitUntil(caches.default.delete(new Request(url.origin + '/likes')).catch(() => {}));
    return json(r, b.on === 1 && !r.on ? 429 : 200);
  } catch (e) {
    if (/daily|limit|exceeded/i.test(e.message)) fullUntil = Date.now() + 300000;
    console.log('likes', e.message);
    return say(503);
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('origin');
    const ok = !!origin && env.ORIGINS.split(',').includes(origin);
    const head = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin', ...(ok ? { 'access-control-allow-origin': origin } : {}) };
    const say = s => new Response(null, { status: s, headers: head });
    if (url.hostname !== env.HOST) return say(404);
    if (url.pathname === '/health' && req.method === 'GET') return new Response('ok', { headers: head });
    const ua = req.headers.get('user-agent') || '', like = ['/likes', '/mine', '/like'].includes(url.pathname);
    if (url.pathname !== '/e' && !like) return say(404);
    if (!like && req.method !== 'POST') return say(405);
    if (!like && !ok) return say(403);
    if (!like && isBot(ua)) return say(204);
    /* Адрес нужен только ограничителю частоты и сразу превращается в хеш. В базу он не попадает */
    const ip = req.headers.get('cf-connecting-ip') || '';
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(utcDay(Date.now()) + '|' + net(ip))))].slice(0, 12).join('.');
    if (like) return likes(req, env, ctx, url, ok, head, say, ua, hash);
    if (!(await env.PER_IP.limit({ key: hash })).success || !(await env.TOTAL.limit({ key: 'all' })).success) return say(429);
    const b = await body(req);
    if (!b) return say(400);
    try {
      if (!(await room(env))) return say(204);
      let cat = await catalog(env);
      if (unknown(b, cat)) cat = await catalog(env, true);   /* на сайте появился новый эдит */
      const x = check(b, cat);
      if (!x) return say(400);
      const t = Date.now(), a = agent(ua, b.t === 1), u = Array.isArray(b.u) ? b.u : [];
      const country = /^[A-Z]{2}$/.test(req.cf?.country || '') ? req.cf.country : 'XX';
      const src = source(u[0], b.r, a.app), camp = [clean(u[1], 30), clean(u[2], 40)].filter(Boolean).join(' / ');
      await env.DB.prepare(`INSERT INTO inbox(sid,seq,ts,day,hour,visit,view,gap,act,country,device,os,browser,lang,source,camp,ev) VALUES(?1,?2,${NOW},?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16) ON CONFLICT DO NOTHING`)
        .bind(x.sid, x.seq, dayOf(t), hourOf(t), x.visit, x.view, x.gap, x.act, ...(x.visit ? [country, a.device, a.os, a.browser, lang(req.headers.get('accept-language')), src, camp ? src + ': ' + camp : null] : Array(7).fill(null)), x.ev).run();
      used++;
      return say(204);
    } catch (e) {
      if (/daily|limit|exceeded/i.test(e.message)) fullUntil = Date.now() + 300000;
      console.log('ingest', e.message);
      return say(503);
    }
  },
  async scheduled(ev, env) {
    if (ev.cron === env.CRON_TRIM) { await trim(env); return; }
    await catalog(env, true).catch(e => console.log(e.message));
    await rollup(env);
  },
};
