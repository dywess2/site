/* Страницы панели для установки через API Cloudflare: Worker без них маленький.
   Файл берётся из базы, а в первый раз с GitHub. Содержимое сверяется с отпечатком SHA-256,
   который зашит в Worker: подменённый файл не откроется. */
import LIST from './ui.list.js';
const mem = {}, FROM = 'https://raw.githubusercontent.com/dywess2/site/studio/dist/ui/';
const sum = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
export default async (name, env) => {
  if (mem[name]) return mem[name];
  const hash = LIST[name], k = 'ui:' + name;
  const row = await env.DB.prepare('SELECT v FROM meta WHERE k=?1').bind(k).first().catch(() => null);
  if (row && await sum(row.v) === hash) return mem[name] = row.v;
  const r = await fetch(FROM + hash.slice(0, 16) + '-' + name, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(name + ' ' + r.status);
  const t = await r.text();
  if (await sum(t) !== hash) throw new Error(name + ' hash');
  mem[name] = t;
  await env.DB.prepare('INSERT INTO meta(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, t).run().catch(() => {});
  return t;
};
