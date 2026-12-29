/* admin.dywess.com: панель. Ни один адрес, даже картинка, не отдаётся без проверки входа */
import { who } from './access.js';
import { catalog } from './catalog.js';
import { COST } from './likes.js';
import { rollup, settings, spend, trim, dayOf, hourOf, utcDay, NOW } from './rollup.js';
import UI from './ui.gen.js';

const SAFE = {
  'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow',
  'strict-transport-security': 'max-age=31536000', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https://dywess.com; font-src https://dywess.com; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const out = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...SAFE, 'content-type': 'application/json; charset=utf-8' } });
const iso = d => new Date(d * 86400000).toISOString().slice(0, 10);
const num = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(Date.parse(s)) && iso(Date.parse(s) / 86400000) === s ? Date.parse(s) / 86400000 : null;
class Bad extends Error {}

async function range(env, q) {
  const now = Date.now(), today = dayOf(now), p = q.get('p') || '7';
  let a, b = today;
  if (p === 'today') a = today;
  else if (p === 'yesterday') a = b = today - 1;
  else if (['7', '30', '90'].includes(p)) a = today - p + 1;
  else if (p === 'all') { const r = await env.DB.prepare('SELECT MIN(day) d FROM hourly').run(); spend(r); a = Math.min(r.results[0].d ?? today, today); }
  else if (p === 'range') { a = num(q.get('from')); b = num(q.get('to')); if (a === null || b === null || a > b) throw new Bad('Проверь даты: начало должно быть раньше конца.'); b = Math.min(b, today); a = Math.max(Math.min(a, b), today - 3650); }
  else throw new Bad('Неизвестный период.');
  const n = b - a + 1, h = b === today ? hourOf(now) : 23;
  /* прошлый период той же длины; если текущий ещё идёт, последний день обрезается по этому же часу */
  return { p, a, b, n, h, today, hour: hourOf(now), pa: a - n, pb: b - n, prev: p !== 'all', from: iso(a), to: iso(b), pfrom: iso(a - n), pto: iso(b - n) };
}
const all = async (env, list) => { const r = await env.DB.batch(list.map(([s, ...b]) => env.DB.prepare(s).bind(...b))); spend(r); return r.map(x => x.results); };

/* Уникальные за период: визит считается, если прошлый был до начала периода или его не было вовсе */
const UNIQ = 'day BETWEEN ?1 AND ?2 AND (gap=0 OR day-gap<?1) AND NOT (day=?2 AND hour>?3)';
const CUT = 'day BETWEEN ?1 AND ?2 AND NOT (day=?2 AND hour>?3)';
const SUMS = `SELECT COALESCE(SUM(visits),0) visits,COALESCE(SUM(views),0) views,COALESCE(SUM(act),0) act,COALESCE(SUM(clicks),0) clicks,COALESCE(SUM(copies),0) copies,COALESCE(SUM(plays),0) plays FROM hourly WHERE ${CUT}`;
const online = async env => (await all(env, [[`SELECT COUNT(DISTINCT sid) n FROM inbox WHERE ts > ${NOW}-300000`]]))[0][0].n;

const totals = (s, u) => ({ ...s, visitors: u.n || 0, avg: s.visits ? s.act / s.visits : 0 });
async function overview(env, r) {
  const cur = [r.a, r.b, r.h], pre = [r.pa, r.pb, r.h], hourly = r.n <= 2, g = hourly ? 'day,hour' : 'day';
  const [s, u, ps, pu, rows, urows, src, geo, links, edits] = await all(env, [
    [SUMS, ...cur], [`SELECT SUM(n) n FROM uq WHERE k='s' AND ${UNIQ}`, ...cur],
    [SUMS, ...pre], [`SELECT SUM(n) n FROM uq WHERE k='s' AND ${UNIQ}`, ...pre],
    [`SELECT day${hourly ? ',hour' : ''},SUM(visits) visits,SUM(views) views,SUM(act) act,SUM(clicks) clicks,SUM(plays) plays FROM hourly WHERE day BETWEEN ?1 AND ?2 GROUP BY ${g}`, r.a, r.b],
    [`SELECT day${hourly ? ',hour' : ''},SUM(n) n FROM uq WHERE k='s' AND day BETWEEN ?1 AND ?2 GROUP BY ${g}`, r.a, r.b],
    ["SELECT v,SUM(n) n FROM dims WHERE d='source' AND day BETWEEN ?1 AND ?2 GROUP BY v ORDER BY n DESC LIMIT 5", r.a, r.b],
    ["SELECT v,SUM(n) n FROM dims WHERE d='country' AND day BETWEEN ?1 AND ?2 GROUP BY v ORDER BY n DESC LIMIT 5", r.a, r.b],
    ['SELECT id,SUM(n) n FROM links WHERE day BETWEEN ?1 AND ?2 GROUP BY id ORDER BY n DESC LIMIT 5', r.a, r.b],
    ['SELECT id,SUM(starts) n FROM edits WHERE day BETWEEN ?1 AND ?2 GROUP BY id ORDER BY n DESC LIMIT 5', r.a, r.b],
  ]);
  const at = new Map(), slot = x => { const k = x.day * 24 + (hourly ? x.hour : 0); if (!at.has(k)) at.set(k, { visits: 0, visitors: 0, views: 0, act: 0, clicks: 0, plays: 0 }); return at.get(k); };
  for (const x of rows) Object.assign(slot(x), { visits: x.visits, views: x.views, act: x.act, clicks: x.clicks, plays: x.plays });
  for (const x of urows) slot(x).visitors = x.n;
  const series = [];
  for (let d = r.a; d <= r.b; d++) for (let h = 0; h < (hourly ? 24 : 1); h++) {
    if (hourly && d === r.today && h > r.hour) continue;
    const x = at.get(d * 24 + h) || { visits: 0, visitors: 0, views: 0, act: 0, clicks: 0, plays: 0 };
    series.push({ d: iso(d), ...(hourly ? { h } : {}), ...x, avg: x.visits ? x.act / x.visits : 0 });
  }
  return { now: totals(s[0], u[0]), prev: r.prev ? totals(ps[0], pu[0]) : null, series, sources: src, countries: geo, links, edits };
}

async function audience(env, r) {
  const [rows, hours] = await all(env, [
    ['SELECT d,v,SUM(n) n FROM dims WHERE day BETWEEN ?1 AND ?2 GROUP BY d,v ORDER BY n DESC LIMIT 600', r.a, r.b],
    ['SELECT day,hour,visits n FROM hourly WHERE day BETWEEN ?1 AND ?2 AND visits>0', r.a, r.b],
  ]);
  const o = { country: [], device: [], os: [], browser: [], lang: [], source: [], camp: [] };
  for (const x of rows) o[x.d]?.push({ v: x.v, n: x.n });
  /* неделя с понедельника; день 0 это четверг 1 января 1970 */
  const week = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const x of hours) week[(x.day + 3) % 7][x.hour] += x.n;
  return { ...o, week };
}

const HS = [...Array(21).keys()];
const COLS = 'SUM(starts) starts,SUM(manual) manual,SUM(replays) replays,SUM(tenths) tenths,SUM(sound) sound,SUM("full") "full",' + HS.map(h => `SUM(h${h}) h${h}`);
const shape = x => {
  const h = HS.map(i => x['h' + i] || 0), n = x.starts || 0, hold = HS.map(i => n ? Math.min(1, h.slice(i).reduce((a, b) => a + b, 0) / n) : 0);
  return { starts: n, manual: x.manual || 0, auto: n - (x.manual || 0), replays: x.replays || 0, avg: n ? x.tenths / 10 / n : 0, sound: x.sound || 0, full: x.full || 0, hold, done: hold[20] };
};
async function edits(env, r) {
  const [rows, u, lk] = await all(env, [
    [`SELECT id,${COLS} FROM edits WHERE day BETWEEN ?1 AND ?2 GROUP BY id`, r.a, r.b],
    [`SELECT substr(k,3) id,SUM(n) n FROM uq WHERE k>='e:' AND k<'e;' AND ${UNIQ} GROUP BY k`, r.a, r.b, r.h],
    ['SELECT edit id,n FROM like_counts'],
  ]);
  return { edits: rows.map(x => ({ id: x.id, ...shape(x), likes: lk.find(y => y.id === x.id)?.n || 0, viewers: u.find(y => y.id === x.id)?.n || 0 })) };
}
async function edit(env, r, id) {
  const [rows, u, days, pre, lk] = await all(env, [
    [`SELECT ${COLS} FROM edits WHERE id=?3 AND day BETWEEN ?1 AND ?2`, r.a, r.b, id],
    [`SELECT SUM(n) n FROM uq WHERE k=?4 AND ${UNIQ}`, r.a, r.b, r.h, 'e:' + id],
    ['SELECT day,starts,manual FROM edits WHERE id=?3 AND day BETWEEN ?1 AND ?2', r.a, r.b, id],
    [`SELECT ${COLS} FROM edits WHERE id=?3 AND day BETWEEN ?1 AND ?2`, r.pa, r.pb, id],
    ['SELECT n FROM like_counts WHERE edit=?1', id],
  ]);
  const series = [];
  for (let d = r.a; d <= r.b; d++) { const x = days.find(y => y.day === d); series.push({ d: iso(d), starts: x?.starts || 0, manual: x?.manual || 0 }); }
  /* по эдитам нет почасовых цифр, поэтому сравниваем только завершённые периоды */
  return { ...shape(rows[0]), viewers: u[0].n || 0, likes: lk[0]?.n || 0, prev: r.prev && r.b < r.today ? shape(pre[0]) : null, series };
}

async function socials(env, r) {
  const cur = [r.a, r.b, r.h], pre = [r.pa, r.pb, r.h], hourly = r.n <= 2;
  const [n, pn, u, site, sum, rows] = await all(env, [
    [`SELECT id,SUM(n) n FROM links WHERE ${CUT} GROUP BY id`, ...cur], [`SELECT id,SUM(n) n FROM links WHERE ${CUT} GROUP BY id`, ...pre],
    [`SELECT substr(k,3) id,SUM(n) n FROM uq WHERE k>='l:' AND k<'l;' AND ${UNIQ} GROUP BY k`, ...cur],
    [`SELECT SUM(n) n FROM uq WHERE k='s' AND ${UNIQ}`, ...cur], [SUMS, ...cur],
    [`SELECT day,${hourly ? 'hour' : '0 hour'},id,SUM(n) n FROM links WHERE day BETWEEN ?1 AND ?2 GROUP BY day,${hourly ? 'hour,' : ''}id`, r.a, r.b],
  ]);
  const slots = [];
  for (let d = r.a; d <= r.b; d++) for (let h = 0; h < (hourly ? 24 : 1); h++) if (!(hourly && d === r.today && h > r.hour)) slots.push([d, h]);
  const pos = new Map(slots.map(([d, h], i) => [d * 24 + h, i])), by = {};
  for (const x of rows) { const i = pos.get(x.day * 24 + x.hour); if (i !== undefined) (by[x.id] ||= Array(slots.length).fill(0))[i] = x.n; }
  return { links: n.map(x => ({ id: x.id, n: x.n, people: u.find(y => y.id === x.id)?.n || 0, prev: r.prev ? pn.find(y => y.id === x.id)?.n || 0 : null, series: by[x.id] })),
    gone: r.prev ? pn.filter(x => !n.some(y => y.id === x.id)) : [], visitors: site[0].n || 0, clicks: sum[0].clicks, copies: sum[0].copies, slots: slots.map(([d, h]) => hourly ? { d: iso(d), h } : { d: iso(d) }) };
}

/* Реакции: лайки прямо из таблиц лайков, остальное из событий сайта. По дням, без часов */
const LK = "SELECT edit id,SUM(added) added,SUM(removed) removed FROM like_days WHERE day BETWEEN ?1 AND ?2 GROUP BY edit";
const AC = 'SELECT edit id,k,SUM(n) n FROM acts WHERE day BETWEEN ?1 AND ?2 GROUP BY edit,k';
const PL = 'SELECT id,SUM(sound) sound,SUM("full") "full" FROM edits WHERE day BETWEEN ?1 AND ?2 GROUP BY id';
const KEYS = ['added', 'removed', 'fav', 'share', 'copy', 'open', 'sound', 'full'];
const blank = () => Object.fromEntries(KEYS.map(k => [k, 0]));
const gather = (lk, ac, pl) => { const m = new Map(), of = id => { if (!m.has(id)) m.set(id, blank()); return m.get(id); }; for (const x of lk) Object.assign(of(x.id), { added: x.added, removed: x.removed }); for (const x of ac) if (KEYS.includes(x.k)) of(x.id)[x.k] = x.n; for (const x of pl) Object.assign(of(x.id), { sound: x.sound, full: x.full }); return m; };
const add = m => { const o = blank(); for (const x of m.values()) for (const k of KEYS) o[k] += x[k]; return o; };
async function reactions(env, r) {
  const [total, lk, ac, pl, plk, pac, ppl, dl, da, dp, ppl2, people, site, viewers] = await all(env, [
    ['SELECT edit id,n FROM like_counts'], [LK, r.a, r.b], [AC, r.a, r.b], [PL, r.a, r.b], [LK, r.pa, r.pb], [AC, r.pa, r.pb], [PL, r.pa, r.pb],
    ['SELECT day,SUM(added) added,SUM(removed) removed FROM like_days WHERE day BETWEEN ?1 AND ?2 GROUP BY day', r.a, r.b],
    ['SELECT day,k,SUM(n) n FROM acts WHERE day BETWEEN ?1 AND ?2 GROUP BY day,k', r.a, r.b],
    ['SELECT day,SUM(sound) sound,SUM("full") "full" FROM edits WHERE day BETWEEN ?1 AND ?2 GROUP BY day', r.a, r.b],
    ['SELECT edit id,COUNT(*) n FROM likes WHERE day BETWEEN ?1 AND ?2 GROUP BY edit', r.a, r.b],
    ['SELECT COUNT(DISTINCT who) n FROM likes WHERE day BETWEEN ?1 AND ?2', r.a, r.b],
    [`SELECT SUM(n) n FROM uq WHERE k='s' AND ${UNIQ}`, r.a, r.b, r.h],
    [`SELECT substr(k,3) id,SUM(n) n FROM uq WHERE k>='e:' AND k<'e;' AND ${UNIQ} GROUP BY k`, r.a, r.b, r.h],
  ]);
  const now = gather(lk, ac, pl), num = (list, id) => list.find(x => x.id === id)?.n || 0, series = [];
  for (const x of total) if (!now.has(x.id)) now.set(x.id, blank());
  for (let d = r.a; d <= r.b; d++) series.push({ d: iso(d), ...blank(), ...(({ day, ...x }) => x)(dl.find(x => x.day === d) || {}), ...Object.fromEntries(da.filter(x => x.day === d && KEYS.includes(x.k)).map(x => [x.k, x.n])), ...(({ day, ...x }) => x)(dp.find(x => x.day === d) || {}) });
  return { total: total.reduce((a, x) => a + x.n, 0), now: add(now), prev: r.prev && r.b < r.today ? add(gather(plk, pac, ppl)) : null, people: people[0].n, visitors: site[0].n || 0, series,
    edits: [...now].map(([id, x]) => ({ id, ...x, likes: num(total, id), people: num(ppl2, id), viewers: num(viewers, id) })) };
}
const share = (a, b) => b ? Math.min(1, a / b) : 0;

/* CSV открывается в Excel двойным нажатием: разделитель «;», кодировка с меткой */
const cell = v => { v = typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
async function csv(env, r, kind, cat) {
  let t;
  const edit = id => cat.edits.find(x => x.id === id), link = id => cat.links.find(x => x.id === id);
  if (kind === 'overview') {
    const o = await overview(env, r);
    t = [['Дата', ...(r.n <= 2 ? ['Час'] : []), r.n <= 2 ? 'Новые за день посетители' : 'Посетители за день', 'Посещения', 'Просмотры страницы', 'Среднее активное время, с', 'Клики', 'Просмотры эдитов'], ...o.series.map(x => [x.d, ...(r.n <= 2 ? [x.h] : []), x.visitors, x.visits, x.views, x.avg, x.clicks, x.plays])];
  } else if (kind === 'audience') {
    const o = await audience(env, r), N = { country: 'Страна', device: 'Устройство', os: 'Система', browser: 'Браузер', lang: 'Язык', source: 'Источник', camp: 'Кампания' };
    t = [['Раздел', 'Значение', 'Посещения']];
    for (const k in N) for (const x of o[k]) t.push([N[k], x.v, x.n]);
    o.week.forEach((w, d) => w.forEach((n, h) => n && t.push(['День и час', ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][d] + ' ' + h + ':00', n])));
  } else if (kind === 'edits') {
    t = [['Эдит', 'Игра', 'Запуски', 'Выбрали сами', 'Автоматически', 'Уникальные зрители', 'Среднее время, с', 'Дошли до 25%', 'До 50%', 'До 75%', 'До 100%', 'Повторные', 'Включили звук', 'На весь экран'],
      ...(await edits(env, r)).edits.map(x => [edit(x.id)?.name || x.id, edit(x.id)?.game || '', x.starts, x.manual, x.auto, x.viewers, x.avg, x.hold[5], x.hold[10], x.hold[15], x.done, x.replays, x.sound, x.full])];
  } else if (kind === 'socials') {
    const o = await socials(env, r);
    t = [['Ссылка', 'Клики', 'Уникальные', 'Конверсия', 'Доля кликов'], ...o.links.map(x => [link(x.id) ? [link(x.id).title, link(x.id).note].filter(Boolean).join(' ') : x.id, x.n, x.people, o.visitors ? x.people / o.visitors : 0, o.clicks ? x.n / o.clicks : 0]), ['Почта скопирована', o.copies, '', '', '']];
  } else if (kind === 'reactions') {
    const o = await reactions(env, r);
    t = [['Эдит', 'Игра', 'Лайки сейчас', 'Новые лайки', 'Снятые лайки', 'Доля зрителей с лайком', 'В избранное', 'Нажали «поделиться»', 'Ссылка скопирована', 'Открыли по прямой ссылке', 'Включили звук', 'На весь экран'],
      ...o.edits.sort((a, b) => b.likes - a.likes).map(x => [edit(x.id)?.name || x.id, edit(x.id)?.game || '', x.likes, x.added, x.removed, share(x.people, x.viewers), x.fav, x.share, x.copy, x.open, x.sound, x.full])];
  } else throw new Bad('Неизвестный отчёт.');
  return new Response('\ufeff' + t.map(x => x.map(cell).join(';')).join('\r\n') + '\r\n', { headers: { ...SAFE, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="dwsy-${kind}-${r.from}-${r.to}.csv"` } });
}

async function usage(env) {
  /* лайки идут мимо пачек событий, поэтому добавляются к расходу отдельно */
  const r = await env.DB.prepare(`SELECT day,beacons+COALESCE((SELECT SUM(added+removed) FROM like_days l WHERE l.day=usage.day),0) beacons,panel,reads,writes+${COST * 2}*COALESCE((SELECT SUM(added+removed) FROM like_days l WHERE l.day=usage.day),0) writes FROM usage WHERE day>?1 ORDER BY day`).bind(utcDay(Date.now()) - 14).run();
  spend(r);
  return { day: utcDay(Date.now()), rows: r.results.map(x => ({ ...x, d: iso(x.day) })), size: r.meta?.size_after || 0, cap: Number(env.MAX_BEACONS || 35000), limits: { requests: 100000, reads: 5000000, writes: 100000, size: 500 * 1048576 } };
}

/* Готовый ответ живёт в памяти: чем длиннее период, тем реже база перечитывается */
const memo = new Map();
const ttl = n => n <= 2 ? 25000 : n <= 7 ? 55000 : n <= 31 ? 180000 : 600000;
async function cached(id, ms, make) {
  const t = Date.now(), m = memo.get(id);
  if (m && t - m.t < ms) return m.v;
  const v = await make();
  if (memo.size > 60) memo.clear();
  memo.set(id, { t, v });
  return v;
}
const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/app.css': ['app.css', 'text/css'], '/map.json': ['map.json', 'application/json'] };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname, q = url.searchParams;
    if (url.hostname !== env.HOST) return new Response(null, { status: 404, headers: SAFE });
    const me = await who(req, env);
    if (!me.email) return new Response(me.status === 503 ? 'Вход ещё не настроен.' : 'Нет доступа.', { status: me.status, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    if (FILES[path] && req.method === 'GET') {
      const page = await UI(FILES[path][0], env).catch(e => console.log('ui', e.message));
      return page ? new Response(page, { headers: { ...SAFE, 'content-type': FILES[path][1] + '; charset=utf-8' } }) : new Response('Страница панели не загрузилась. Обнови через минуту.', { status: 503, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (!path.startsWith('/api/')) return new Response(null, { status: 404, headers: SAFE });
    spend([], 1);
    try {
      if (req.method === 'POST' && path === '/api/settings') {
        if (req.headers.get('origin') !== 'https://' + env.HOST || !/^application\/json/.test(req.headers.get('content-type') || '')) return out({ error: 'Запрос отклонён.' }, 403);
        const text = await req.text(), b = text.length < 500 ? JSON.parse(text) : null;
        if (!['today', 'yesterday', '7', '30', '90', 'all'].includes(b?.period) || ![0, 30, 90, 180, 365, 730].includes(b?.keep)) return out({ error: 'Такое значение нельзя сохранить.' }, 400);
        const v = { period: b.period, keep: b.keep }, old = await settings(env);
        spend(await env.DB.prepare("INSERT INTO meta(k,v) VALUES('settings',?1) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(v)).run());
        if (v.keep !== old.keep) { await trim(env); memo.clear(); }
        return out(v);
      }
      if (req.method !== 'GET') return out({ error: 'Так нельзя.' }, 405);
      const name = path.slice(5);
      if (name === 'start') { const [s, c, n] = [await settings(env), await catalog(env), await online(env)]; return out({ settings: s, ...c, online: n, email: me.email, site: env.SITE }); }
      if (name === 'live') return out({ online: await online(env) });
      if (name === 'usage') return out({ ...(await usage(env)), settings: await settings(env) });
      await rollup(env, 45000);
      const r = await range(env, q), id = [name, r.a, r.b, r.p, q.get('id'), q.get('kind')].join('|'), t = ttl(r.n);
      const job = { overview: () => overview(env, r), audience: () => audience(env, r), edits: () => edits(env, r), socials: () => socials(env, r), reactions: () => reactions(env, r), edit: () => edit(env, r, String(q.get('id')).slice(0, 60)) }[name];
      if (name === 'export') return await csv(env, r, q.get('kind'), await catalog(env, true));
      if (!job) return out({ error: 'Не найдено.' }, 404);
      const v = await cached(id, t, async () => ({ ...(await job()), at: Date.now() }));
      return out({ ...v, range: { from: r.from, to: r.to, pfrom: r.pfrom, pto: r.pto, n: r.n, partial: r.b === r.today, p: r.p } });
    } catch (e) {
      if (e instanceof Bad) return out({ error: e.message }, 400);
      console.log('panel', path, e.message);
      if (/daily|limit|exceeded/i.test(e.message)) return out({ error: 'limit' }, 503);
      return out({ error: 'База сейчас не ответила. Попробуй ещё раз через минуту.' }, 500);
    }
  },
};
