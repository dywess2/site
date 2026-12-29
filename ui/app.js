(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#f1ebdf', SOFT = '#aaa397', LINE = '#2a2723', KEY = '#1c1a17', RED = '#d9655f', BG = '#080807', FONT = '500 12px Tight,Arial,sans-serif';

/* ---------- разметка ---------- */
const h = (tag, at, ...kids) => {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const k in at || {}) { const v = at[k]; if (v === null || v === undefined || v === false && !k.startsWith('aria-')) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'css') Object.assign(e.style, v); else e.setAttribute(k, v === true ? (k.startsWith('aria-') ? 'true' : '') : v); }
  for (const k of kids.flat(3)) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
};
/* Часть телефонов сама перекрашивает страницы, но не трогает canvas: цветные плашки рисуются на нём */
const paint = (color, cls = '') => { const c = h('canvas' + (cls && '.' + cls), { width: 2, height: 2, 'aria-hidden': 'true' }), x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 2, 2); return c; };
const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const [k, v] of [['d', d], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '1.6'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v); s.append(p); return s; };

/* ---------- числа и слова ---------- */
const nf = new Intl.NumberFormat('ru-RU'), cf = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
const num = v => v >= 100000 ? cf.format(v) : nf.format(Math.round(v)), pct = v => { const p = v * 100; return (p && p < 10 ? (Math.round(p * 10) / 10 || '<0,1') : Math.round(p)).toString().replace('.', ',') + '%'; };
const time = s => { s = Math.round(s); return s < 60 ? s + ' с' : Math.floor(s / 60) + ' мин' + (s % 60 ? ' ' + s % 60 + ' с' : ''); }, short = s => s < 60 ? (Math.round(s * 10) / 10).toString().replace('.', ',') + ' с' : time(s);
const word = (n, a, b, c) => { n = Math.abs(Math.round(n)) % 100; const d = n % 10; return n > 10 && n < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
const day = (s, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat('ru-RU', { ...o, timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z')).replace('.', '');
const span = (a, b) => a === b ? day(a, { day: 'numeric', month: 'long' }) : a.slice(0, 4) !== b.slice(0, 4) ? day(a, { day: 'numeric', month: 'short', year: 'numeric' }) + ' – ' + day(b, { day: 'numeric', month: 'short', year: 'numeric' }) : a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) + '–' + day(b) : day(a) + ' – ' + day(b);
const at = x => day(x.d) + (x.h !== undefined ? ', ' + String(x.h).padStart(2, '0') + ':00' : '');
const delta = (n, p) => { if (p === null || p === undefined) return h('span.dl', null, ''); if (!p) return h('span.dl', null, n ? 'раньше было 0' : 'без изменений'); const d = (n - p) / p; return h('span.dl' + (d > 0 ? '.up' : ''), null, Math.abs(d) < .005 ? 'без изменений' : (d > 0 ? '↑ ' : '↓ ') + pct(Math.abs(d)).replace('<', '')); };
const names = t => { try { const d = new Intl.DisplayNames(['ru'], { type: t }); return v => { try { const r = d.of(v); return r ? r[0].toUpperCase() + r.slice(1) : v; } catch { return v; } }; } catch { return v => v; } };
const region = names('region'), tongue = names('language'), country = v => v === 'XX' || v === 'T1' ? 'Не определена' : region(v);
const SRC = { tiktok: 'TikTok', telegram: 'Telegram', instagram: 'Instagram', discord: 'Discord', google: 'Google', direct: 'Прямые и неопределённые', facebook: 'Facebook' }, DEV = { mobile: 'Телефоны', desktop: 'Компьютеры', tablet: 'Планшеты' };
const said = { country, device: v => DEV[v] || v, lang: tongue, source: v => SRC[v] || v };

/* ---------- состояние ---------- */
const P = [['today', 'Сегодня'], ['yesterday', 'Вчера'], ['7', '7 дней'], ['30', '30 дней'], ['90', '90 дней'], ['all', 'Всё время'], ['range', 'Свои даты']];
const PAGES = { '': ['Главная', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], audience: ['Аудитория', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3.6 6 3.6 9s-.6 6-3.6 9c-3-3-3.6-6-3.6-9S9 6 12 3z'], edits: ['Эдиты', 'M3 5h18v14H3zM7 5v14M17 5v14M3 9.7h4M3 14.3h4M17 9.7h4M17 14.3h4'], reactions: ['Реакции', 'M12 20.2S3.6 15 3.6 8.9A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.4 2.5c0 6.1-8.4 11.3-8.4 11.3z'], socials: ['Соцсети', 'M10 14l4-4M11 7l2-2a4.2 4.2 0 0 1 6 6l-2 2M13 17l-2 2a4.2 4.2 0 0 1-6-6l2-2'], settings: ['Настройки', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.7v4.6M9 14.7v4.6'] };
let S = { settings: { period: '7', keep: 365 }, edits: [], links: [], online: 0, site: 'https://dywess.com' }, per = null, dates = null, metric = 'visits', sort = 'starts', react = 'added', link = null, turn = 0, loadedAt = 0, data = null, fits = [];
const pic = p => /^https:\/\/dywess\.com\//.test(S.site + '/' + p) ? S.site + '/' + p.replace(/^\/+/, '') : '';
const route = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
const query = () => 'p=' + per + (per === 'range' ? '&from=' + dates[0] + '&to=' + dates[1] : '');

class Stop extends Error {}
const api = async (path, body) => {
  let r;
  try { r = await fetch('/api/' + path, { redirect: 'manual', ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) }); } catch { throw new Stop('Нет связи с сервером. Проверь интернет.'); }
  if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403) throw new Stop('login');
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Stop(j?.error || 'Сервер ответил ошибкой. Попробуй ещё раз через минуту.');
  return j;
};
const note = e => {
  const n = $('#note'); n.hidden = !e; if (!e) return;
  const m = e instanceof Stop ? e.message : 'Панель не смогла показать данные.'; if (!(e instanceof Stop)) console.error(e);
  const text = m === 'login' ? 'Вход истёк. Войди снова, данные не потеряются.' : m === 'limit' ? 'Бесплатный дневной лимит базы исчерпан. Сайт работает как обычно, статистика вернётся в 05:00 по Ташкенту.' : m;
  n.replaceChildren(h('span', null, text), h('button.btn', { type: 'button', onclick: () => m === 'login' ? location.reload() : load(true) }, m === 'login' ? 'Войти снова' : 'Повторить'));
};

/* ---------- рисование ---------- */
const area = c => { const w = c.clientWidth, q = c.clientHeight, r = Math.min(devicePixelRatio || 1, 3); c.width = Math.max(1, w * r); c.height = Math.max(1, q * r); const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return [x, w, q]; };
const fit = f => { fits.push(f); return f; };
const tip = (html, x, y) => { const t = $('#tip'); if (!html) { t.hidden = true; return; } t.replaceChildren(...html); t.hidden = false; const w = t.offsetWidth, q = t.offsetHeight; t.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x + 16 + w > innerWidth ? x - w - 16 : x + 16)))}px,${Math.round(Math.max(8, Math.min(innerHeight - q - 8, y - q - 12)))}px)`; };
const nice = m => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)), k = m / p; return (k <= 2 ? 2 : k <= 4 ? 4 : k <= 6 ? 6 : k <= 8 ? 8 : 10) * p; };

/* График: линия, под ней растр точками, как на сайте; указатель это бегунок монтажной дорожки */
const chart = ({ pts, val, label, fmt, max, low, empty, xs, marks, extra }) => {
  const c = h('canvas', { tabindex: 0, role: 'img', 'aria-label': label }), box = h('figure.plot' + (low ? '.low' : ''), null, c), n = pts.length, v = pts.map(val), top = max || nice(Math.max(...v, 0)), part = !xs && !!data?.range?.partial;
  let on = -1, k = still ? 1 : 0, L = 44;
  if (!v.some(Boolean) && empty) box.append(h('div.empty', null, h('b', null, empty[0]), h('span', null, empty[1])));
  const draw = () => {
    const [x, w, q] = area(c), R = 14, T = 8, B = q - 26; x.font = FONT; L = Math.max(34, x.measureText(fmt(top)).width + 14);
    const X = i => n > 1 ? L + (w - L - R) * i / (n - 1) : (L + w - R) / 2, Y = u => B - (B - T) * Math.min(1, u / top) * k;
    x.textBaseline = 'middle'; x.fillStyle = SOFT;
    for (let i = 0; i <= 2; i++) { const y = Math.round(B - (B - T) * i / 2) + .5; x.strokeStyle = LINE; x.beginPath(); x.moveTo(L, y); x.lineTo(w - R, y); x.stroke(); x.textAlign = 'right'; x.fillText(fmt(top * i / 2), L - 10, y); }
    if (v.some(Boolean)) {
      const edge = px => { if (n < 2) return Math.abs(px - X(0)) < 14 ? Y(v[0]) : B; const f = (px - L) / (w - L - R) * (n - 1), i = Math.max(0, Math.min(n - 2, Math.floor(f))); return Y(v[i] + (v[i + 1] - v[i]) * (f - i)); };
      x.fillStyle = RED; x.beginPath(); const g = 7;
      for (let px = L + 3, a = 0; px < w - R; px += g, a++) { const y0 = edge(px); for (let y = B - 4 - (a & 1 ? g / 2 : 0); y > y0 + 4; y -= g) { const r = .7 + 1.5 * Math.max(0, 1 - (y - y0) / (B - T) * 1.3); x.moveTo(px + r, y); x.arc(px, y, r, 0, 6.3); } }
      x.globalAlpha = .6; x.fill(); x.globalAlpha = 1;
      x.strokeStyle = RED; x.lineWidth = 2; x.lineJoin = 'round'; const cut = part && n > 1 ? n - 1 : n; x.beginPath(); v.slice(0, cut).forEach((u, i) => i ? x.lineTo(X(i), Y(u)) : x.moveTo(X(i), Y(u))); x.stroke(); if (cut < n) { /* сегодня ещё не закончилось */ x.setLineDash([4, 5]); x.beginPath(); x.moveTo(X(n - 2), Y(v[n - 2])); x.lineTo(X(n - 1), Y(v[n - 1])); x.stroke(); x.setLineDash([]); } x.lineWidth = 1;
      if (n < 32 || marks) v.forEach((u, i) => { if (marks && !marks.includes(i) || n === 1 && !u) return; x.fillStyle = BG; x.beginPath(); x.arc(X(i), Y(u), 5, 0, 6.3); x.fill(); x.fillStyle = RED; x.beginPath(); x.arc(X(i), Y(u), 3.5, 0, 6.3); x.fill(); });
    }
    x.fillStyle = SOFT; const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - L) / 74))));
    if (xs) xs.forEach(([i, t]) => { x.textAlign = i === 0 ? 'left' : i === n - 1 ? 'right' : 'center'; x.fillText(t, X(i), q - 9); });
    else for (let i = n - 1; i >= 0; i -= step) { const p = pts[i], t = p.h !== undefined ? String(p.h).padStart(2, '0') + ':00' : day(p.d), half = x.measureText(t).width / 2; x.textAlign = 'center'; x.fillText(t, Math.max(half, Math.min(w - half, X(i))), q - 9); }
    if (on >= 0) { const px = Math.round(X(on)); x.fillStyle = INK; x.fillRect(px - 1, T - 6, 2, B - T + 6); x.beginPath(); x.moveTo(px - 6, T - 8); x.lineTo(px + 6, T - 8); x.lineTo(px, T); x.fill(); x.fillStyle = BG; x.beginPath(); x.arc(px, Y(v[on]), 6, 0, 6.3); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(px, Y(v[on]), 4, 0, 6.3); x.fill(); }
    c._x = X; c._y = Y;
  };
  const set = (i, px, py) => { if (i !== on) { on = i; draw(); } if (i < 0) return tip(); const b = c.getBoundingClientRect(); tip([h('b', null, fmt(v[i])), h('span', null, xs ? extra(i) : at(pts[i])), ...(!xs && extra ? [h('br'), h('span.soft', null, extra(i))] : [])], px ?? b.left + c._x(i), py ?? b.top + c._y(v[i])); };
  const near = e => { const b = c.getBoundingClientRect(), f = (e.clientX - b.left - L) / (b.width - L - 14); return Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))); };
  c.addEventListener('pointermove', e => n && set(near(e), e.clientX, e.clientY)); c.addEventListener('pointerdown', e => n && set(near(e), e.clientX, e.clientY)); c.addEventListener('pointerleave', () => set(-1)); c.addEventListener('blur', () => set(-1));
  c.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s && n) { e.preventDefault(); set(Math.max(0, Math.min(n - 1, on < 0 ? n - 1 : on + s))); } if (e.key === 'Escape') set(-1); });
  fit(draw); if (!still && data?.first) { const t0 = performance.now(), f = t => { if (!c.isConnected) return; k = 1 - (1 - Math.min(1, Math.max(0, (t - t0) / 700))) ** 3; draw(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } else k = 1;
  return box;
};
const spark = (v, max, cls = '') => { const c = h('canvas' + cls, { 'aria-hidden': 'true' }); fit(() => { const [x, w, q] = area(c), m = max || Math.max(...v, 1), n = v.length; x.strokeStyle = LINE; x.beginPath(); x.moveTo(0, q - .5); x.lineTo(w, q - .5); x.stroke(); if (!v.some(Boolean)) return; x.strokeStyle = RED; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); if (n < 2) { x.arc(w / 2, 4, 2, 0, 6.3); } else v.forEach((u, i) => { const X = 1 + (w - 2) * i / (n - 1), Y = q - 2 - (q - 5) * u / m; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }); return c; };
const table = (head, rows) => h('details.tab', null, h('summary', null, 'Показать таблицей'), h('div.scroll', { tabindex: 0 }, h('table', null, h('thead', null, h('tr', null, head.map(t => h('th', { scope: 'col' }, t)))), h('tbody', null, rows.map(r => h('tr', null, r.map(t => h('td', null, t))))))));
const none = (a, b) => h('div.none', null, h('b', null, a), b && h('span', null, b));
const bars = (rows, name, { lim = 8, all, wrap } = {}) => {
  if (!rows.length) return none('Пока пусто', 'Данные появятся после первых посещений.');
  const sum = all || rows.reduce((a, x) => a + x.n, 0), ul = h('ol.bars'), max = Math.max(...rows.map(x => x.n));
  const put = list => list.forEach(x => { const s = sum ? x.n / sum : 0, b = paint(RED, 'bar'); b.style.width = Math.max(1, x.n / max * 100) + '%'; const inner = [h('span', { title: name(x) }, name(x)), h('b', null, num(x.n)), h('i', null, pct(s))]; ul.append(h('li', { 'data-v': x.v ?? x.id }, wrap ? wrap(x, inner) : h('div', null, inner), b)); });
  put(rows.slice(0, lim)); const rest = rows.slice(lim), out = [ul];
  if (rest.length) { const b = h('button.more', { type: 'button', onclick: () => { put(rest); b.remove(); } }, 'Показать ещё ' + rest.length); out.push(b); }
  return h('div', null, out);
};
const roll = (e, to, fmt) => { if (still || !data?.first || !to) { e.textContent = fmt(to); return e; } const t0 = performance.now(), f = t => { const k = 1 - (1 - Math.min(1, Math.max(0, (t - t0) / 650))) ** 4; e.textContent = fmt(to * k); if (k < 1) requestAnimationFrame(f); }; e.textContent = fmt(0); requestAnimationFrame(f); return e; };
const editOf = id => S.edits.find(x => x.id === id) || { id, name: id, game: '', poster: '' }, linkOf = id => S.links.find(x => x.id === id) || { id, title: id, note: '' };
const thumb = (e, big) => { const p = pic(big && e.cover || e.poster || ''); return p ? h('img', { src: p, alt: '', loading: 'lazy', onerror: v => v.target.replaceWith(h('div.ph')) }) : h('div.ph'); };

/* ---------- главная ---------- */
const M = { visitors: ['Уникальные посетители', num], visits: ['Посещения', num], views: ['Просмотры страницы', num], avg: ['Активное время', time], clicks: ['Клики по ссылкам', num], plays: ['Просмотры эдитов', num] };
const views = {
  ''(d) {
    const hold = h('div'), sum = h('div.sum', { role: 'group', 'aria-label': 'Показатель на графике' });
    const show = () => { const [t, f] = M[metric]; hold.replaceChildren(chart({ pts: d.series, val: x => x[metric], label: t + ' за период. Стрелки влево и вправо показывают точки.', fmt: f, empty: ['Пока нет данных', 'Первые посещения dywess.com появятся здесь примерно через минуту.'], extra: i => metric === 'visits' ? num(d.series[i].visitors) + ' ' + word(d.series[i].visitors, 'посетитель', 'посетителя', 'посетителей') : null }),
      table([d.series[0]?.h !== undefined ? 'Час' : 'День', ...Object.values(M).map(x => x[0])], d.series.map(x => [at(x), ...Object.keys(M).map(k => M[k][1](x[k]))])));
      for (const b of sum.children) b.setAttribute('aria-pressed', b.dataset.k === metric); };
    for (const k in M) sum.append(h('button', { type: 'button', 'data-k': k, onclick: () => { metric = k; fits = fits.filter(f => f.keep); show(); fits.forEach(f => f()); } }, paint(RED), h('span', null, M[k][0]), roll(h('b'), d.now[k], M[k][1]), d.prev ? delta(d.now[k], d.prev[k]) : h('span.dl', null, 'за всё время')));
    show();
    return [sum, hold, h('div.cols', null,
      h('section', null, h('h2', null, 'Эдиты', h('a', { href: '#/edits' }, 'Все эдиты')), bars(d.edits, x => editOf(x.id).name, { all: d.now.plays, wrap: (x, i) => h('a.pic', { href: '#/edits/' + x.id }, thumb(editOf(x.id)), i) })),
      h('section', null, h('h2', null, 'Ссылки', h('a', { href: '#/socials' }, 'Все ссылки')), bars(d.links, x => linkOf(x.id).title, { all: d.now.clicks })),
      h('section', null, h('h2', null, 'Источники', h('a', { href: '#/audience' }, 'Аудитория')), bars(d.sources, x => said.source(x.v), { all: d.now.visits })),
      h('section', null, h('h2', null, 'Страны', h('a', { href: '#/audience' }, 'Карта')), bars(d.countries, x => country(x.v), { all: d.now.visits })))];
  },

  /* ---------- аудитория ---------- */
  audience(d) {
    const total = d.country.reduce((a, x) => a + x.n, 0), sec = (t, k, o, sub) => h('section', null, h('h2', null, t, sub && h('small', null, sub)), bars(d[k], x => (said[k] || (v => v))(x.v), o));
    const list = bars(d.country, x => country(x.v), { lim: 10 }), geo = map(d.country, total, list);
    return [h('div.cols.c2', null, geo, h('section', null, h('h2', null, 'Страны', total ? h('small', null, num(total) + ' ' + word(total, 'посещение', 'посещения', 'посещений')) : null), list)),
      h('div.cols', null, sec('Источники', 'source'), sec('Устройства', 'device'), sec('Системы', 'os'), sec('Браузеры', 'browser')),
      h('div.cols.c2', null, punch(d.week), sec('Языки', 'lang')),
      d.camp.length ? h('section', null, h('h2', null, 'Кампании', h('small', null, 'из UTM-меток')), bars(d.camp, x => x.v)) : null];
  },

  /* ---------- эдиты ---------- */
  edits(d) {
    const rows = S.edits.filter(e => !e.off || d.edits.some(x => x.id === e.id)).map(e => ({ e, ...(d.edits.find(x => x.id === e.id) || { starts: 0, manual: 0, auto: 0, viewers: 0, avg: 0, done: 0, replays: 0, sound: 0, full: 0, likes: 0, hold: Array(21).fill(0) }) }));
    const list = h('div'), by = [['starts', 'Популярные'], ['done', 'Досматривают'], ['manual', 'Выбирают сами']], chips = h('div.chips', { role: 'group', 'aria-label': 'Сортировка' });
    const show = () => { rows.sort((a, b) => b[sort] - a[sort] || b.starts - a.starts); list.replaceChildren(...rows.map(x => h('article.ed', null, h('a', { href: '#/edits/' + x.e.id }, thumb(x.e), h('div', null, h('h3', null, x.e.name), h('span.soft', null, x.e.game + (x.e.off ? ' · снят с сайта' : ''))), h('div.k', null, spark(x.hold, 1), h('span', null, 'удержание')), stats(x))))); for (const b of chips.children) b.setAttribute('aria-pressed', b.dataset.k === sort); fits.forEach(f => f()); };
    for (const [k, t] of by) chips.append(h('button', { type: 'button', 'data-k': k, onclick: () => { sort = k; fits = []; show(); } }, t));
    fits = []; show();
    return [h('div.sort', null, chips, h('p.soft', null, 'Только просмотры на dywess.com. Цифры TikTok сюда не входят.')), rows.length ? list : none('Список эдитов ещё не загружен', 'Панель возьмёт его с сайта в течение нескольких минут.')];
  },
  edit(d, id) {
    const e = editOf(id), f = paint(e.color || RED);
    return [h('a.back', { href: '#/edits' }, '← Все эдиты'), h('section.hero', null, h('div.frame', null, f, thumb(e, true)), h('div', null, h('h2', null, e.name), h('p.soft', null, e.game), stats(d, d.prev))),
      h('section', null, h('h2', null, 'Удержание', h('small', null, 'сколько зрителей досмотрели до этого места')), chart({ pts: d.hold.map((v, i) => ({ v, i })), val: x => x.v, max: 1, fmt: pct, label: 'Удержание зрителей по ходу ролика', marks: [5, 10, 15, 20], xs: [[0, 'начало'], [5, '25%'], [10, '50%'], [15, '75%'], [20, '100%']], extra: i => 'досмотрели до ' + i * 5 + '%', empty: ['Этот эдит ещё не смотрели', 'График появится после первого просмотра за выбранный период.'] }),
        h('dl.q', null, [5, 10, 15, 20].map(i => h('div', null, h('b', null, pct(d.hold[i])), h('span.soft', null, 'дошли до ' + i * 5 + '%'))))),
      h('section', null, h('h2', null, 'Запуски по дням'), chart({ pts: d.series, val: x => x.starts, fmt: num, low: true, label: 'Запуски по дням', extra: i => 'выбрали сами: ' + num(d.series[i].manual), empty: ['Запусков нет', 'За выбранный период этот эдит не включали.'] }), table(['День', 'Запуски', 'Выбрали сами'], d.series.map(x => [at(x), num(x.starts), num(x.manual)])))];
  },

  /* ---------- реакции ---------- */
  reactions(d) {
    const R = { added: 'Новые лайки', removed: 'Снятые лайки', fav: 'В избранное', share: 'Нажали «поделиться»', copy: 'Ссылка скопирована', open: 'По прямой ссылке', sound: 'Включили звук', full: 'На весь экран' }, col = { added: 'likes' };
    const rate = (a, b) => b ? Math.min(1, a / b) : 0, hold = h('div'), sum = h('div.sum.s8', { role: 'group', 'aria-label': 'Показатель на графике' }), top = h('div');
    const rows = S.edits.filter(e => !e.off || d.edits.some(x => x.id === e.id)).map(e => ({ e, likes: 0, added: 0, removed: 0, fav: 0, share: 0, copy: 0, open: 0, sound: 0, full: 0, people: 0, viewers: 0, ...d.edits.find(x => x.id === e.id) }));
    const show = () => { hold.replaceChildren(chart({ pts: d.series, val: x => x[react], fmt: num, low: true, label: R[react] + ' по дням. Стрелки влево и вправо показывают точки.', extra: i => react === 'added' ? 'сняли: ' + num(d.series[i].removed) : null, empty: ['За этот период пусто', 'График появится после первых нажатий на сайте.'] }), table(['День', ...Object.values(R)], d.series.map(x => [at(x), ...Object.keys(R).map(k => num(x[k]))])));
      const k = col[react] || react, best = rows.filter(x => x[k]).sort((a, b) => b[k] - a[k]).map(x => ({ ...x, n: x[k] }));
      top.replaceChildren(h('h2', null, k === 'likes' ? 'Рейтинг по лайкам' : R[react], h('small', null, k === 'likes' ? 'действующие лайки сейчас, за всё время' : 'за выбранный период')), best.length ? bars(best, x => x.e.name, { lim: 12, wrap: (x, i) => h('a.pic', { href: '#/edits/' + x.e.id }, thumb(x.e), i) }) : none('Пока пусто', 'Эдиты появятся здесь после первых нажатий на сайте.'));
      for (const b of sum.children) b.setAttribute('aria-pressed', b.dataset.k === react); };
    for (const k in R) sum.append(h('button', { type: 'button', 'data-k': k, onclick: () => { react = k; fits = fits.filter(f => f.keep); show(); fits.forEach(f => f()); } }, paint(RED), h('span', { title: R[k] }, R[k]), roll(h('b'), d.now[k], num), d.prev ? delta(d.now[k], d.prev[k]) : null));
    show();
    const liked = rows.filter(x => x.viewers).sort((a, b) => rate(b.people, b.viewers) - rate(a.people, a.viewers));
    return [h('div.facts', null, h('div', null, roll(h('b'), d.total, num), h('span.soft', null, word(d.total, 'действующий лайк', 'действующих лайка', 'действующих лайков') + ' на всех эдитах')), h('div', null, h('b', null, pct(rate(d.people, d.visitors))), h('span.soft', null, 'посетителей за период поставили лайк: ' + num(d.people) + ' из ' + num(d.visitors)))),
      sum, hold, h('div.cols.c2', null, h('section', null, top),
      h('section', null, h('h2', null, 'Доля зрителей с лайком', h('small', null, 'за период')), liked.length ? h('ol.bars', null, liked.map(x => { const b = paint(RED, 'bar'), v = rate(x.people, x.viewers); b.style.width = Math.max(.5, v * 100) + '%'; return h('li', null, h('div', null, h('span', null, x.e.name), h('b', null, pct(v)), h('i', null, num(x.people))), b); })) : none('Пока пусто', 'Доля появится, когда эдиты посмотрят.'))),
      h('p.soft', { css: { marginTop: '22px', maxWidth: '74ch' } }, 'Лайки на dywess.com, цифры TikTok сюда не входят. Один лайк на браузер и эдит: без регистрации нельзя точно знать, что это один человек. «Поделиться» значит, что кнопку нажали. Отправили ли ссылку, отсюда не видно.')];
  },

  /* ---------- соцсети ---------- */
  socials(d) {
    const got = id => d.links.find(x => x.id === id) || { id, n: 0, people: 0, prev: d.gone.find(x => x.id === id)?.n ?? (d.links[0] ? (d.links[0].prev === null ? null : 0) : null), series: d.slots.map(() => 0) };
    const rows = S.links.filter(l => !l.off || d.links.some(x => x.id === l.id)).map(l => ({ l, ...got(l.id) })).sort((a, b) => b.n - a.n), hold = h('div'), list = h('div.so');
    if (link && !rows.some(x => x.id === link)) link = null;
    const name = l => l.title + (l.id === 'telegram' && l.note ? ' ' + l.note : '');
    const show = () => { const x = rows.find(r => r.id === link), v = x ? x.series : d.slots.map((_, i) => rows.reduce((a, r) => a + r.series[i], 0)); hold.replaceChildren(h('h2', null, x ? name(x.l) : 'Все клики', x ? h('a', { href: '#/socials', onclick: e => { e.preventDefault(); pick(link); } }, 'Показать все') : h('small', null, 'нажми на ссылку, чтобы увидеть её график')), chart({ pts: d.slots.map((s, i) => ({ ...s, v: v[i] })), val: p => p.v, fmt: num, low: true, label: 'Клики за период', empty: ['Кликов пока нет', 'Они появятся здесь примерно через минуту после нажатия на сайте.'] })); for (const b of list.children) b.setAttribute('aria-pressed', b.dataset.id === link); };
    const pick = id => { link = link === id ? null : id; fits = fits.filter(f => f.keep); show(); fits.forEach(f => f()); };
    rows.forEach((x, i) => list.append(h('button', { type: 'button', 'data-id': x.id, onclick: () => pick(x.id) }, h('span.n', null, i + 1), h('div', null, h('h3', null, x.l.title), h('span', null, x.l.copy ? 'скопировали: ' + num(d.copies) : x.l.note || '\u00a0')), h('div.g', null, spark(x.series, 0, '.sp')),
      h('div.v.c', null, h('b', null, num(x.n)), h('span', null, word(x.n, 'клик', 'клика', 'кликов'))),
      h('div.rest', null, h('div.v', null, h('b', null, num(x.people)), h('span', null, word(x.people, 'человек', 'человека', 'человек'))), h('div.v', null, h('b', null, pct(d.visitors ? Math.min(1, x.people / d.visitors) : 0)), h('span', null, 'конверсия')), h('div.v', null, h('b', null, pct(d.clicks ? x.n / d.clicks : 0)), h('span', null, 'всех кликов'))), delta(x.n, x.prev))));
    show(); return [hold, list, h('p.soft', { css: { marginTop: '18px', maxWidth: '70ch' } }, 'Клик значит, что человек нажал кнопку на сайте. Подписался ли он, отсюда не видно. Конверсия: сколько процентов посетителей нажали кнопку хотя бы раз.')];
  },

  /* ---------- настройки ---------- */
  settings(d) {
    const say = h('p.said', { role: 'status' }), off = h('button.btn', { type: 'button' }), info = h('p'), self = h('p.said', { role: 'status' });
    let mine = false; try { mine = localStorage.pulseOff === '1'; } catch {}
    const mark = () => { off.textContent = mine ? 'Считать мои посещения' : 'Не считать мои посещения'; info.textContent = mine ? 'Посещения dywess.com из этого браузера не считаются.' : 'Сейчас твои посещения из этого браузера считаются вместе с остальными.'; };
    off.onclick = () => { const go = mine ? 'on' : 'off', w = open(S.site + '/#pulse-' + go, 'dwsy-pulse', 'width=420,height=560'); if (!w) { self.textContent = 'Браузер не дал открыть окно. Разреши всплывающие окна для этой страницы и нажми ещё раз.'; return; } self.textContent = 'Открываю сайт…'; let ok = false;
      const got = e => { if (e.origin !== S.site || e.source !== w || e.data?.pulse !== go) return; ok = true; removeEventListener('message', got); mine = go === 'off'; try { localStorage.pulseOff = mine ? '1' : '0'; } catch {} w.close(); mark(); self.textContent = mine ? 'Готово, этот браузер исключён.' : 'Готово, посещения снова считаются.'; }; addEventListener('message', got); setTimeout(() => { if (!ok) { removeEventListener('message', got); self.textContent = 'Сайт не ответил. Закрой открывшееся окно и попробуй ещё раз.'; } }, 15000); };
    mark();
    const pick = (label, list, v) => h('select.field', { 'aria-label': label }, list.map(([k, t]) => h('option', { value: k, selected: String(k) === String(v) }, t)));
    const s = d.settings, p = pick('Период по умолчанию', P.slice(0, 6), s.period), k = pick('Срок хранения', [[30, '30 дней'], [90, '90 дней'], [180, 'Полгода'], [365, 'Год'], [730, 'Два года'], [0, 'Без срока']], s.keep), sure = h('div.row', { hidden: true }), age = v => v || Infinity;
    const save = async () => { sure.hidden = true; say.textContent = 'Сохраняю…'; try { S.settings = await api('settings', { period: p.value, keep: +k.value }); say.textContent = 'Сохранено.'; } catch (e) { say.textContent = ''; k.value = S.settings.keep; p.value = S.settings.period; note(e); } };
    p.onchange = save; k.onchange = () => { say.textContent = ''; if (age(+k.value) < age(S.settings.keep)) { sure.replaceChildren(h('span', null, 'Статистика старше этого срока удалится навсегда.'), h('button.btn', { type: 'button', onclick: save }, 'Удалить старое'), h('button.btn', { type: 'button', onclick: () => { k.value = S.settings.keep; sure.hidden = true; } }, 'Оставить как было')); sure.hidden = false; } else save(); };
    const u = d.rows.find(x => x.day === d.day) || { beacons: 0, panel: 0, reads: 0, writes: 0 }, U = [['Запросы за сегодня', u.beacons + u.panel, d.limits.requests, num], ['Записи в базу', u.writes, d.limits.writes, num], ['Чтение базы', u.reads, d.limits.reads, num], ['Место в базе', d.size, d.limits.size, v => (v / 1048576).toFixed(1).replace('.', ',') + ' МБ']];
    const dl = (kind, t) => h('button.btn', { type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { const r = await fetch('/api/export?kind=' + kind + '&' + query(), { redirect: 'manual' }); if (!r.ok) throw new Stop(r.type === 'opaqueredirect' || r.status === 403 ? 'login' : (await r.json().catch(() => ({}))).error || 'Файл не собрался. Попробуй ещё раз через минуту.'); const l = h('a', { href: URL.createObjectURL(await r.blob()), download: /filename="([^"]+)"/.exec(r.headers.get('content-disposition'))?.[1] || kind + '.csv' }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 10000); note(); } catch (x) { note(x instanceof Stop ? x : new Stop('Нет связи с сервером. Проверь интернет.')); } b.disabled = false; } }, t);
    const block = (t, ...x) => h('section.set', null, h('h2', null, t), h('div', null, x));
    return [block('Мои посещения', info, h('div.row', null, off), self, h('p', null, 'Включай отдельно в каждом браузере, откуда заходишь на сайт. Встроенные браузеры TikTok и Telegram считаются отдельными, их отсюда исключить нельзя.')),
      block('Период и хранение', h('div.row', null, h('label', null, 'Открывать панель с периодом'), p), h('div.row', null, h('label', null, 'Хранить статистику'), k), sure, say),
      block('Скачать в CSV', h('p', null, 'За период, выбранный на других страницах: ', h('strong', null, per === 'range' ? span(...dates) : P.find(x => x[0] === per)[1].toLowerCase()), '. Файл открывается в Excel и Google Таблицах.'), h('div.row', null, dl('overview', 'Посещаемость'), dl('audience', 'Аудитория'), dl('edits', 'Эдиты'), dl('reactions', 'Реакции'), dl('socials', 'Соцсети'))),
      block('Бесплатные лимиты', h('ul.use', null, U.map(([t, v, m, f]) => { const b = paint(v / m > .8 ? INK : RED); b.style.width = Math.min(100, v / m * 100) + '%'; return h('li', null, h('span', null, t), h('span.soft', null, f(v) + ' из ' + f(m)), h('div.tr', null, b)); })), h('p', null, `Цифры приблизительные, сбрасываются в 05:00 по Ташкенту. После ${num(d.cap)} пачек событий за день счётчик сам перестаёт записывать новые до следующего дня. Сайт при этом работает, а денег никто не спишет: платный тариф не подключён.`)),
      block('Как считается', h('p', null, h('strong', null, 'Уникальные посетители. '), 'Номер посетителю не присваивается. Браузер помнит у себя дату прошлого визита и сообщает только «был столько-то дней назад» или «впервые». Поэтому один человек за любой период до 90 дней считается один раз.'), h('p', null, h('strong', null, 'Где это неточно. '), 'Другой браузер, очистка данных или режим инкогнито дают нового посетителя. Для Европы и браузеров с запретом слежки на устройстве ничего не сохраняется, там каждый заход считается новым.'), h('p', null, h('strong', null, 'Посещение. '), 'Один заход на сайт. Обновление страницы в течение 30 минут не создаёт новое.'), h('p', null, h('strong', null, 'Активное время. '), 'Идёт, пока вкладка открыта на экране и человек что-то трогал за последние 5 минут.'), h('p', null, h('strong', null, 'Просмотр эдита. '), 'Засчитывается после секунды воспроизведения. Процент досмотра растёт только от сыгранных кусков, перемотка его не увеличивает.'), h('p', null, h('strong', null, 'Лайки. '), 'Когда человек ставит первый лайк, его браузер придумывает случайный номер. В базе лежит только отпечаток этого номера, поэтому второй раз лайкнуть тот же эдит из того же браузера нельзя. Другой браузер или очистка данных считаются новым человеком. Срок хранения на действующие лайки не влияет.'), h('p', null, h('strong', null, 'Источник. '), 'Берётся из UTM-метки, прошлой страницы или браузера приложения. Если ничего этого нет, посещение попадает в «Прямые и неопределённые».'), h('p', null, h('strong', null, 'Не хранится. '), 'IP-адреса, точное место, имена, почта, отпечатки устройств.')),
      block('Вход', h('p', null, S.email || ''), h('div.row', null, h('a.btn', { href: '/cdn-cgi/access/logout' }, 'Выйти из панели')))];
  },
};
const stats = (x, prev) => h('div.st', null, [['starts', 'запуски', num], ['manual', 'выбрали сами', num], ['auto', 'автозапуск', num], ['viewers', 'зрители', num], ['avg', 'среднее время', short], ['done', 'досмотрели', pct], ['replays', 'повторно', num], ['sound', 'включили звук', num], ['full', 'на весь экран', num], ['likes', 'лайки сейчас', num]].map(([k, t, f]) => h('div', null, h('b', null, f(x[k])), h('span', null, t), prev && !['viewers', 'likes'].includes(k) ? delta(x[k], prev[k]) : null)));

/* ---------- карта мира ---------- */
let world = null;
const map = (rows, total, list) => {
  const c = h('canvas', { role: 'img', 'aria-label': 'Карта мира: чем ярче страна, тем больше посещений. Те же цифры в списке стран.' }), box = h('section.map', null, h('h2', null, 'Карта'), c), n = Object.fromEntries(rows.map(x => [x.v, x.n])), max = Math.max(...rows.filter(x => x.v !== 'XX').map(x => x.n), 1);
  let paths = null, z = 1, ox = 0, oy = 0, on = null, drag = null;
  const mix = t => { const a = [40, 37, 33], b = [226, 96, 90], q = .22 + .78 * Math.sqrt(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * q))})`; };
  const draw = () => { const [x, w, q] = area(c); if (!paths) return; const k = w / 1000 * z; c._k = k; ox = Math.min(0, Math.max(w - w * z, ox)); oy = Math.min(0, Math.max(q - 480 * k, oy)); x.translate(ox, oy); x.scale(k, k); x.lineWidth = .7 / k; x.strokeStyle = BG;
    for (const [id, p] of paths) { x.fillStyle = n[id] ? mix(n[id] / max) : '#24211d'; x.fill(p); x.stroke(p); }
    for (const id in world.dots) if (n[id]) { x.fillStyle = mix(n[id] / max); x.beginPath(); x.arc(...world.dots[id], 3.4 / Math.sqrt(z), 0, 6.3); x.fill(); x.stroke(); }
    const p = on && paths.find(v => v[0] === on); if (p) { x.strokeStyle = INK; x.lineWidth = 1.6 / k; x.stroke(p[1]); } };
  const find = e => { if (!paths) return null; const b = c.getBoundingClientRect(), X = (e.clientX - b.left - ox) / c._k, Y = (e.clientY - b.top - oy) / c._k, x = c.getContext('2d'); for (const id in world.dots) if (n[id] && Math.hypot(X - world.dots[id][0], Y - world.dots[id][1]) < 7) return id; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const r = paths.find(p => x.isPointInPath(p[1], X, Y)); x.restore(); return r ? r[0] : null; };
  const pick = (id, e) => { if (id !== on) { on = id; draw(); for (const li of list.querySelectorAll('li')) li.classList.toggle('hot', li.dataset.v === id); } if (!id || !e || id[0] === '_') return tip(); tip([h('b', null, country(id)), h('span', null, n[id] ? num(n[id]) + ' · ' + pct(n[id] / total) : 'посещений нет')], e.clientX, e.clientY); };
  c.addEventListener('pointermove', e => { if (drag) { ox = drag[2] + e.clientX - drag[0]; oy = drag[3] + e.clientY - drag[1]; draw(); return; } pick(find(e), e); }); c.addEventListener('pointerdown', e => { pick(find(e), e); if (z > 1) { drag = [e.clientX, e.clientY, ox, oy]; c.setPointerCapture(e.pointerId); } }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { drag = null; }); c.addEventListener('pointerleave', () => pick(null));
  list.addEventListener('pointerover', e => { const li = e.target.closest('li'); on = li ? li.dataset.v : null; draw(); }); list.addEventListener('pointerleave', () => { on = null; draw(); });
  const zoom = f => { const w = c.clientWidth, q = c.clientHeight, was = z; z = Math.max(1, Math.min(8, z * f)); const r = z / was; ox = w / 2 - (w / 2 - ox) * r; oy = q / 2 - (q / 2 - oy) * r; box.classList.toggle('zoomed', z > 1); draw(); };
  const sc = h('canvas'); box.append(h('div.scale', null, 'меньше', sc, 'больше', h('div.zoom', null, h('button', { type: 'button', 'aria-label': 'Отдалить карту', onclick: () => zoom(1 / 1.7) }, '−'), h('button', { type: 'button', 'aria-label': 'Приблизить карту', onclick: () => zoom(1.7) }, '+')))); fit(() => { const [x, w, q] = area(sc); for (let i = 0; i < w; i++) { x.fillStyle = mix(i / w); x.fillRect(i, 0, 1, q); } });
  fit(draw); (async () => { try { world ||= await fetch('/map.json').then(r => r.json()); paths = Object.entries(world.c).map(([k, v]) => { const p = new Path2D(), m = new DOMMatrix([.2, 0, 0, .2, 0, 0]); for (const r of v.split('|')) p.addPath(new Path2D(r), m); return [k, p]; }); draw(); } catch { box.append(h('p.soft', null, 'Карта не загрузилась, цифры есть в списке стран.')); } })();
  return box;
};

/* ---------- часы и дни недели: размер точки это число посещений ---------- */
const WD = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const punch = w => {
  const c = h('canvas', { role: 'img', 'aria-label': 'Посещения по часам и дням недели' }), max = Math.max(...w.flat(), 1), hrs = [...Array(24).keys()].map(i => w.reduce((a, d) => a + d[i], 0)), ds = w.map(d => d.reduce((a, b) => a + b, 0)), any = ds.some(Boolean); let on = null, G = null;
  const draw = () => { const [x, W, H] = area(c), L = 28, R = Math.min(120, W * .16), T = 58, B = H - 24, cw = (W - L - R) / 24, ch = (B - T) / 7; G = { L, T, cw, ch }; x.font = FONT; x.textBaseline = 'middle';
    const hm = Math.max(...hrs, 1), dm = Math.max(...ds, 1);
    hrs.forEach((v, i) => { x.fillStyle = on && on[1] === i ? INK : '#6d675d'; const q = v / hm * 44; x.fillRect(L + i * cw + cw * .18, T - 8 - q, cw * .64, Math.max(q, 1)); });
    ds.forEach((v, i) => { x.fillStyle = on && on[0] === i ? INK : '#6d675d'; const q = v / dm * (R - 14); x.fillRect(W - R + 10, T + i * ch + ch * .25, Math.max(q, 1), ch * .5); });
    x.fillStyle = SOFT; WD.forEach((t, i) => { x.textAlign = 'left'; x.fillText(t, 0, T + ch * (i + .5)); }); for (let i = 0; i < 24; i += W < 520 ? 6 : 3) { x.textAlign = 'center'; x.fillText(i + ':00', Math.max(16, L + cw * (i + .5)), H - 8); }
    w.forEach((d, j) => d.forEach((v, i) => { const X = L + cw * (i + .5), Y = T + ch * (j + .5), r = v ? 2 + (Math.min(cw, ch) / 2 - 2.5) * Math.sqrt(v / max) : 1; x.fillStyle = v ? RED : '#38352f'; if (on && on[0] === j && on[1] === i) x.fillStyle = INK; x.beginPath(); x.arc(X, Y, Math.max(1, r), 0, 6.3); x.fill(); })); };
  const move = e => { const b = c.getBoundingClientRect(), i = Math.floor((e.clientX - b.left - G.L) / G.cw), j = Math.floor((e.clientY - b.top - G.T) / G.ch), ok = i >= 0 && i < 24 && j >= 0 && j < 7; on = ok ? [j, i] : null; draw(); ok ? tip([h('b', null, num(w[j][i])), h('span', null, `${WD[j]}, ${i}:00–${i + 1}:00`)], e.clientX, e.clientY) : tip(); };
  c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move); c.addEventListener('pointerleave', () => { on = null; draw(); tip(); }); fit(draw);
  const best = hrs.indexOf(Math.max(...hrs)), bd = ds.indexOf(Math.max(...ds));
  return h('section.punch', null, h('h2', null, 'Когда заходят', h('small', null, any ? `чаще всего в ${best}:00 и в ${['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'][bd]}` : 'время Ташкента')), c, table(['Час', ...WD, 'Всего'], hrs.map((v, i) => [i + ':00', ...w.map(d => num(d[i])), num(v)])));
};

/* ---------- каркас ---------- */
const menu = () => { const [a] = route(); $('#menu').replaceChildren(...Object.entries(PAGES).map(([k, [t, d]]) => h('a', { href: '#/' + k, 'aria-current': k === (a || '') ? 'page' : null }, paint(RED), icon(d), h('span', null, t)))); };
const period = () => {
  const box = $('#period'), [a] = route(); if (a === 'settings') return box.replaceChildren();
  const chips = h('div.chips', { role: 'group', 'aria-label': 'Период' }, P.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': per === k, onclick: () => { if (k === 'range') { box.querySelector('.dates') ? box.querySelector('.dates').remove() : box.append(form()); return; } per = k; keep(); period(); load(); } }, t)));
  const today = new Date(Date.now() + 18e6).toISOString().slice(0, 10);
  const form = () => { const f = h('input.field', { type: 'date', max: today, value: dates?.[0] || today }), t = h('input.field', { type: 'date', max: today, value: dates?.[1] || today }), er = h('p.said', { role: 'alert' }); return h('div.dates', null, h('label', null, 'С какого дня', f), h('label', null, 'По какой день', t), h('button.btn', { type: 'button', onclick: () => { if (!f.value || !t.value || f.value > t.value) { er.textContent = 'Первая дата должна быть раньше второй.'; return; } dates = [f.value, t.value]; per = 'range'; keep(); period(); load(); } }, 'Показать даты'), er); };
  box.replaceChildren(chips); if (per === 'range') box.append(form());
  const b = chips.querySelector('[aria-pressed=true]'); if (b) chips.scrollLeft = b.offsetLeft - chips.clientWidth / 2 + b.clientWidth / 2;
};
const keep = () => { try { sessionStorage.per = JSON.stringify([per, dates]); } catch {} };
const live = n => { S.online = n; const e = $('#live'); e.classList.toggle('on', n > 0); const dot = paint(n ? RED : '#57514a', 'dot'), x = dot.getContext('2d'); dot.width = dot.height = 27; x.fillStyle = n ? RED : '#57514a'; x.beginPath(); x.arc(13.5, 13.5, 13, 0, 6.3); x.fill(); e.replaceChildren(h('b', null, dot, '≈ ' + num(n)), h('span', null, 'онлайн'), h('span.long', null, h('br'), 'Приблизительно: активные за последние 5 минут')); e.title = 'Приблизительно: активные посещения за последние 5 минут'; };
const when = () => { const w = $('#when'), [a] = route(); if (a === 'settings') { w.textContent = ''; return; } const r = data?.range; if (!r) { w.textContent = '\u00a0'; return; } const s = Math.max(0, Math.round((Date.now() - data.at) / 1000)); w.textContent = span(r.from, r.to) + (r.p !== 'all' && !['audience', 'edits', 'reactions'].includes(a) ? ', сравнение с ' + span(r.pfrom, r.pto) + (r.partial ? ' к этому же часу' : '') : '') + ' · обновлено ' + (s < 60 ? 'только что' : Math.floor(s / 60) + ' мин назад'); };
const redraw = () => { for (const f of fits) f(); };

const load = async quiet => {
  const me = ++turn, [a = '', id] = route(), key = PAGES[a] ? a : '', name = key === 'edits' && id ? 'edit' : key, box = $('#page');
  if (quiet !== true) { $('#title').textContent = name === 'edit' ? 'Эдит' : PAGES[key][0]; document.title = (name === 'edit' ? editOf(id).name : PAGES[key][0]) + ' · dwsy. studio'; box.classList.add('wait'); tip(); }
  try {
    const d = await api(name === 'settings' ? 'usage' : (name || 'overview') + '?' + query() + (name === 'edit' ? '&id=' + encodeURIComponent(id) : ''));
    if (me !== turn) return; d.first = quiet !== true; data = d; loadedAt = Date.now(); fits = [];
    const open = quiet === true && [...box.querySelectorAll('details')].map(x => x.open), nodes = views[name](d, id).filter(Boolean);
    for (const f of fits) f.keep = false; box.replaceChildren(...nodes);
    if (open) box.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; });
    box.classList.remove('wait', 'new'); box.dataset.v = name || 'home'; if (d.first) { box.offsetWidth; box.classList.add('new'); } redraw(); note();
  } catch (e) { if (me !== turn) return; box.classList.remove('wait'); if (quiet !== true) box.replaceChildren(); note(e); }
  when();
};
const go = () => { menu(); period(); data = null; when(); load(); scrollTo(0, 0); };

/* логотип с сайта рисуется на canvas */
const logo = new Image(); logo.onload = () => { const c = $('#logo'), [x, w, q] = area(c); x.drawImage(logo, 0, 0, w, q); }; logo.src = S.site + '/assets/dwsy.svg';
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(redraw, 80); });
addEventListener('hashchange', () => { if (location.hash === '#main') return; go(); $('#main').focus({ preventScroll: true }); });
addEventListener('scroll', () => tip(), { passive: true });
const age = () => ({ today: 60, yesterday: 120, 7: 60, 30: 180, 90: 600, all: 600, range: 300 })[per] * 1000;
const busy = () => { const e = document.activeElement; return route()[0] === 'settings' || e && $('#page').contains(e) && e.matches('canvas') || !$('#tip').hidden; };
setInterval(() => { if (document.hidden || !per) return; when(); if (Date.now() - loadedAt > age() && !busy()) { loadedAt = Date.now(); load(true); } }, 10000);
let seen = 0; const beat = async () => { if (document.hidden || Date.now() - seen < 25000) return; seen = Date.now(); try { live((await api('live')).online); } catch {} };
setInterval(beat, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { beat(); if (per && Date.now() - loadedAt > age() && !busy()) load(true); } });
(async () => {
  menu(); $('#title').textContent = (PAGES[route()[0]] || PAGES[''])[0]; $('#page').append(h('div.sk', { css: { height: '420px' } }));
  try { S = { ...S, ...(await api('start')) }; seen = Date.now(); live(S.online); } catch (e) { $('#page').replaceChildren(); note(e); if (e.message === 'login') return; }
  try { [per, dates] = JSON.parse(sessionStorage.per); } catch {} if (!P.some(x => x[0] === per) || per === 'range' && !dates) per = S.settings.period; go(); document.fonts?.ready.then(redraw);
})();
})();
