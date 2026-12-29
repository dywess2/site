/* Список эдитов и ссылок берётся из config.js основного сайта.
   Файл разбирается как текст и никогда не выполняется: чужой код не может попасть в панель. */
export function parseConfig(src) {
  let i = src.indexOf('window.SITE');
  i = src.indexOf('{', i);
  if (i < 0) throw new Error('config');
  const out = [];
  let depth = 0;
  const put = t => { if ((t === '}' || t === ']') && out.at(-1) === ',') out.pop(); out.push(t); };
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) throw new Error('comment'); i = e + 2; continue; }
    if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let s = ''; i++;
      while (src[i] !== c) {
        if (i >= src.length) throw new Error('string');
        if (src[i] === '\\') { const n = src[++i]; s += n === 'n' ? '\n' : n; i++; } else s += src[i++];
      }
      i++; put(JSON.stringify(s)); continue;
    }
    if ('{[}],:'.includes(c)) {
      put(c); i++;
      if (c === '{' || c === '[') depth++;
      if ((c === '}' || c === ']') && --depth === 0) return JSON.parse(out.join(''));
      continue;
    }
    const w = /^[\w$.+-]+/.exec(src.slice(i, i + 60));
    if (!w) throw new Error('symbol');
    i += w[0].length;
    if (/^(true|false|null)$/.test(w[0]) && !/^\s*:/.test(src.slice(i, i + 9))) put(w[0]);
    else if (/^[-+.\d]/.test(w[0])) put(String(Number(w[0])));
    else put(JSON.stringify(w[0]));
  }
  throw new Error('end');
}

const ru = v => v == null ? '' : typeof v === 'object' ? String(v.ru || v.en || '') : String(v);
export const slug = p => String(p || '').split(/[?#]/)[0].split('/').pop().replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 60);

export function toCatalog(site) {
  const edits = [], links = [];
  for (const w of site.works || []) {
    const id = slug(w.id || w.video);   /* постоянный номер эдита; без строки id берётся имя видео */
    if (!id || edits.some(e => e.id === id)) continue;
    edits.push({ id, name: ru(w.name), game: ru(w.game), poster: String(w.mini || w.poster || ''), cover: String(w.poster || ''), color: /^#[0-9a-f]{3,8}$/i.test(w.color) ? w.color : '', off: w.show === false });
  }
  for (const l of site.links || []) {
    const id = slug(l.icon);
    if (!id || links.some(e => e.id === id)) continue;
    links.push({ id, title: ru(l.title), note: ru(l.note), copy: !!l.copy, off: l.show === false });
  }
  return { edits, links };
}

/* Удалённые с сайта эдиты и ссылки остаются в списке, чтобы их старая статистика не потеряла имя */
const merge = (now, old) => now.concat((old || []).filter(o => !now.some(n => n.id === o.id)).map(o => ({ ...o, off: true })));

let mem = null, memAt = 0, tried = 0;
export async function catalog(env, fresh = false) {
  const t = Date.now();
  if (mem && t - memAt < 300000 && !(fresh && t - tried > 60000)) return mem;
  const row = await env.DB.prepare("SELECT v FROM meta WHERE k='catalog'").first();
  const old = row ? JSON.parse(row.v) : null;
  mem = old || { edits: [], links: [] }; memAt = t;
  if (fresh || !old) {
    tried = t;
    try {
      const r = await fetch(env.SITE + '/config.js?studio=' + Math.floor(t / 60000), { signal: AbortSignal.timeout(5000) });
      const text = r.ok ? await r.text() : '';
      if (text.length > 0 && text.length < 200000) {
        const c = toCatalog(parseConfig(text));
        if (c.edits.length || c.links.length) {
          mem = { edits: merge(c.edits, old?.edits), links: merge(c.links, old?.links) };
          const v = JSON.stringify(mem);
          if (v !== row?.v) await env.DB.prepare("INSERT INTO meta(k,v) VALUES('catalog',?1) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(v).run();
        }
      }
    } catch (e) { console.log('catalog', e.message); }
  }
  return mem;
}
