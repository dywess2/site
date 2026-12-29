/* Сворачивает входящие пачки в итоги. Всё одной транзакцией: пачка попадает в итоги ровно один раз.
   Считает сама база, поэтому Worker укладывается в 10 мс процессора бесплатного тарифа. */
const TZ = 5 * 3600000, DAY = 86400000;
export const dayOf = t => Math.floor((t + TZ) / DAY);
export const hourOf = t => Math.floor(((t + TZ) % DAY) / 3600000);
export const utcDay = t => Math.floor(t / DAY);
export const NOW = "CAST(unixepoch('subsec')*1000 AS INTEGER)";
const WIN = 'i.ts >= (SELECT prev FROM state) AND i.ts < (SELECT cut FROM state)';
const H = [...Array(21).keys()];
const DIMS = ['country', 'device', 'os', 'browser', 'lang', 'source', 'camp'];
const E = `x AS (SELECT i.day, i.hour, json_extract(j.value,'$[0]') id, json_extract(j.value,'$[1]') man, json_extract(j.value,'$[2]') t, json_extract(j.value,'$[3]') c,
 json_extract(j.value,'$[4]') pc, json_extract(j.value,'$[5]') snd, json_extract(j.value,'$[6]') ful, json_extract(j.value,'$[7]') rep, json_extract(j.value,'$[8]') gap
 FROM inbox i, json_each(i.ev,'$.e') j WHERE i.ev IS NOT NULL AND ${WIN})`;
const L = `x AS (SELECT i.day, i.hour, json_extract(j.value,'$[0]') id, json_extract(j.value,'$[1]') gap FROM inbox i, json_each(i.ev,'$.c') j WHERE i.ev IS NOT NULL AND ${WIN})`;
const UQ = 'ON CONFLICT(k,day,hour,gap) DO UPDATE SET n=n+excluded.n';

const SQL = [
  `UPDATE state SET prev=cut, cut=MAX(cut, ${NOW})`,
  `INSERT INTO hourly(day,hour,visits,views,act,clicks,copies) SELECT day,hour,SUM(visit),SUM(view),SUM(act),SUM(COALESCE(json_array_length(ev,'$.c'),0)),SUM(COALESCE(json_extract(ev,'$.m'),0))
   FROM inbox i WHERE ${WIN} GROUP BY day,hour
   ON CONFLICT(day,hour) DO UPDATE SET visits=visits+excluded.visits,views=views+excluded.views,act=act+excluded.act,clicks=clicks+excluded.clicks,copies=copies+excluded.copies`,
  `INSERT INTO hourly(day,hour,plays) WITH ${E} SELECT day,hour,COUNT(*) FROM x WHERE c>=0 AND pc<0 GROUP BY day,hour ON CONFLICT(day,hour) DO UPDATE SET plays=plays+excluded.plays`,
  ...DIMS.map(d => `INSERT INTO dims(d,day,v,n) SELECT '${d}',day,${d},COUNT(*) c FROM inbox i WHERE visit=1 AND ${d} IS NOT NULL AND ${WIN} GROUP BY day,${d} ORDER BY c DESC LIMIT 250
   ON CONFLICT(d,day,v) DO UPDATE SET n=n+excluded.n`),
  `INSERT INTO uq SELECT 's',day,hour,gap,COUNT(*) FROM inbox i WHERE gap IS NOT NULL AND ${WIN} GROUP BY day,hour,gap ${UQ}`,
  `INSERT INTO uq WITH ${L} SELECT 'l:'||id,day,hour,gap,COUNT(*) FROM x WHERE gap IS NOT NULL GROUP BY id,day,hour,gap ${UQ}`,
  `INSERT INTO uq WITH ${E} SELECT 'e:'||id,day,hour,gap,COUNT(*) FROM x WHERE gap IS NOT NULL AND c>=0 AND pc<0 GROUP BY id,day,hour,gap ${UQ}`,
  `INSERT INTO links WITH ${L} SELECT day,hour,id,COUNT(*) FROM x WHERE true GROUP BY day,hour,id ON CONFLICT(day,hour,id) DO UPDATE SET n=n+excluded.n`,
  `INSERT INTO edits(id,day,starts,manual,replays,tenths,sound,full,${H.map(h => 'h' + h)}) WITH ${E}
   SELECT id,day,SUM(c>=0 AND pc<0),SUM(c>=0 AND pc<0 AND man=1),SUM(c>=0 AND pc<0 AND rep=1),SUM(t),SUM(snd),SUM(ful),${H.map(h => `SUM(c=${h})-SUM(pc=${h})`)} FROM x WHERE true GROUP BY id,day
   ON CONFLICT(id,day) DO UPDATE SET ${['starts', 'manual', 'replays', 'tenths', 'sound', 'full', ...H.map(h => 'h' + h)].map(k => `${k}=${k}+excluded.${k}`)}`,
  `INSERT INTO acts(day,edit,k,n) SELECT i.day,json_extract(j.value,'$[0]') e,json_extract(j.value,'$[1]') a,SUM(json_extract(j.value,'$[2]')) FROM inbox i, json_each(i.ev,'$.x') j WHERE i.ev IS NOT NULL AND ${WIN} GROUP BY i.day,e,a
   ON CONFLICT(day,edit,k) DO UPDATE SET n=n+excluded.n`,
];

let extra = { reads: 0, writes: 0, panel: 0 };
export const spend = (r, panel = 0) => { for (const x of [].concat(r)) { extra.reads += x?.meta?.rows_read || 0; extra.writes += x?.meta?.rows_written || 0; } extra.panel += panel; };

let last = 0;
/* every: не чаще чем раз в столько мс */
export async function rollup(env, every = 0) {
  const t = Date.now();
  if (every) {
    if (t - last < every) return;
    const s = await env.DB.prepare('SELECT cut, (SELECT COUNT(*) FROM (SELECT 1 FROM inbox LIMIT 1)) busy FROM state').first();
    if (t - s.cut < every || !s.busy) { last = Math.max(s.cut, t - every + 5000); return; }
  }
  last = t;
  const u = extra; extra = { reads: 0, writes: 0, panel: 0 };
  try {
    const r = await env.DB.batch([...SQL.map(q => env.DB.prepare(q)),
      env.DB.prepare(`INSERT INTO usage(day,beacons,panel,reads,writes) SELECT ?1,COUNT(*),?2,?3,?4+COUNT(*)*2 FROM inbox i WHERE ${WIN}
        ON CONFLICT(day) DO UPDATE SET beacons=beacons+excluded.beacons,panel=panel+excluded.panel,reads=reads+excluded.reads,writes=writes+excluded.writes`).bind(utcDay(t), u.panel, u.reads, u.writes),
      env.DB.prepare('DELETE FROM inbox WHERE ts < (SELECT cut FROM state) - 360000')]);
    const del = r.pop();
    spend(r); extra.reads += del?.meta?.rows_read || 0;   /* удаление уже учтено в COUNT(*)*2 */
  } catch (e) { extra.reads += u.reads; extra.writes += u.writes; extra.panel += u.panel; throw e; }
}

export async function settings(env) {
  const r = await env.DB.prepare("SELECT v FROM meta WHERE k='settings'").first();
  return { period: '7', keep: 365, ...(r ? JSON.parse(r.v) : {}) };
}

/* Удаляет дни старше срока хранения. 0 значит хранить всё */
export async function trim(env) {
  const { keep } = await settings(env);
  const now = Date.now(), q = [env.DB.prepare('DELETE FROM usage WHERE day < ?1').bind(utcDay(now) - 60),
    env.DB.prepare('DELETE FROM like_guard WHERE day < ?1').bind(dayOf(now) - 1), env.DB.prepare('DELETE FROM like_salt WHERE day < ?1').bind(dayOf(now) - 1)];
  if (keep > 0) for (const t of ['hourly', 'links', 'edits', 'dims', 'uq', 'like_days', 'acts']) q.push(env.DB.prepare(`DELETE FROM ${t} WHERE day <= ?1`).bind(dayOf(now) - keep));
  spend(await env.DB.batch(q));
}
