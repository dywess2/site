var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/catalog.js
function parseConfig(src) {
  let i = src.indexOf("window.SITE");
  i = src.indexOf("{", i);
  if (i < 0) throw new Error("config");
  const out = [];
  let depth = 0;
  const put = /* @__PURE__ */ __name((t) => {
    if ((t === "}" || t === "]") && out.at(-1) === ",") out.pop();
    out.push(t);
  }, "put");
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {
      const e = src.indexOf("*/", i + 2);
      if (e < 0) throw new Error("comment");
      i = e + 2;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      const e = src.indexOf("\n", i);
      i = e < 0 ? src.length : e;
      continue;
    }
    if (c === "'" || c === '"' || c === "`") {
      let s = "";
      i++;
      while (src[i] !== c) {
        if (i >= src.length) throw new Error("string");
        if (src[i] === "\\") {
          const n = src[++i];
          s += n === "n" ? "\n" : n;
          i++;
        } else s += src[i++];
      }
      i++;
      put(JSON.stringify(s));
      continue;
    }
    if ("{[}],:".includes(c)) {
      put(c);
      i++;
      if (c === "{" || c === "[") depth++;
      if ((c === "}" || c === "]") && --depth === 0) return JSON.parse(out.join(""));
      continue;
    }
    const w = /^[\w$.+-]+/.exec(src.slice(i, i + 60));
    if (!w) throw new Error("symbol");
    i += w[0].length;
    if (/^(true|false|null)$/.test(w[0]) && !/^\s*:/.test(src.slice(i, i + 9))) put(w[0]);
    else if (/^[-+.\d]/.test(w[0])) put(String(Number(w[0])));
    else put(JSON.stringify(w[0]));
  }
  throw new Error("end");
}
__name(parseConfig, "parseConfig");
var ru = /* @__PURE__ */ __name((v) => v == null ? "" : typeof v === "object" ? String(v.ru || v.en || "") : String(v), "ru");
var slug = /* @__PURE__ */ __name((p) => String(p || "").split(/[?#]/)[0].split("/").pop().replace(/\.\w+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 60), "slug");
function toCatalog(site) {
  const edits = [], links = [];
  for (const w of site.works || []) {
    const id = slug(w.video);
    if (!id || edits.some((e) => e.id === id)) continue;
    edits.push({ id, name: ru(w.name), game: ru(w.game), poster: String(w.mini || w.poster || ""), cover: String(w.poster || ""), color: /^#[0-9a-f]{3,8}$/i.test(w.color) ? w.color : "", off: w.show === false });
  }
  for (const l of site.links || []) {
    const id = slug(l.icon);
    if (!id || links.some((e) => e.id === id)) continue;
    links.push({ id, title: ru(l.title), note: ru(l.note), copy: !!l.copy, off: l.show === false });
  }
  return { edits, links };
}
__name(toCatalog, "toCatalog");
var merge = /* @__PURE__ */ __name((now, old) => now.concat((old || []).filter((o) => !now.some((n) => n.id === o.id)).map((o) => ({ ...o, off: true }))), "merge");
var mem = null;
var memAt = 0;
var tried = 0;
async function catalog(env, fresh = false) {
  const t = Date.now();
  if (mem && t - memAt < 3e5 && !(fresh && t - tried > 6e4)) return mem;
  const row = await env.DB.prepare("SELECT v FROM meta WHERE k='catalog'").first();
  const old = row ? JSON.parse(row.v) : null;
  mem = old || { edits: [], links: [] };
  memAt = t;
  if (fresh || !old) {
    tried = t;
    try {
      const r = await fetch(env.SITE + "/config.js?studio=" + Math.floor(t / 6e4), { signal: AbortSignal.timeout(5e3) });
      const text = r.ok ? await r.text() : "";
      if (text.length > 0 && text.length < 2e5) {
        const c = toCatalog(parseConfig(text));
        if (c.edits.length || c.links.length) {
          mem = { edits: merge(c.edits, old?.edits), links: merge(c.links, old?.links) };
          const v = JSON.stringify(mem);
          if (v !== row?.v) await env.DB.prepare("INSERT INTO meta(k,v) VALUES('catalog',?1) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(v).run();
        }
      }
    } catch (e) {
      console.log("catalog", e.message);
    }
  }
  return mem;
}
__name(catalog, "catalog");

// src/rollup.js
var TZ = 5 * 36e5;
var DAY = 864e5;
var dayOf = /* @__PURE__ */ __name((t) => Math.floor((t + TZ) / DAY), "dayOf");
var hourOf = /* @__PURE__ */ __name((t) => Math.floor((t + TZ) % DAY / 36e5), "hourOf");
var utcDay = /* @__PURE__ */ __name((t) => Math.floor(t / DAY), "utcDay");
var NOW = "CAST(unixepoch('subsec')*1000 AS INTEGER)";
var WIN = "i.ts >= (SELECT prev FROM state) AND i.ts < (SELECT cut FROM state)";
var H = [...Array(21).keys()];
var DIMS = ["country", "device", "os", "browser", "lang", "source", "camp"];
var E = `x AS (SELECT i.day, i.hour, json_extract(j.value,'$[0]') id, json_extract(j.value,'$[1]') man, json_extract(j.value,'$[2]') t, json_extract(j.value,'$[3]') c,
 json_extract(j.value,'$[4]') pc, json_extract(j.value,'$[5]') snd, json_extract(j.value,'$[6]') ful, json_extract(j.value,'$[7]') rep, json_extract(j.value,'$[8]') gap
 FROM inbox i, json_each(i.ev,'$.e') j WHERE i.ev IS NOT NULL AND ${WIN})`;
var L = `x AS (SELECT i.day, i.hour, json_extract(j.value,'$[0]') id, json_extract(j.value,'$[1]') gap FROM inbox i, json_each(i.ev,'$.c') j WHERE i.ev IS NOT NULL AND ${WIN})`;
var UQ = "ON CONFLICT(k,day,hour,gap) DO UPDATE SET n=n+excluded.n";
var SQL = [
  `UPDATE state SET prev=cut, cut=MAX(cut, ${NOW})`,
  `INSERT INTO hourly(day,hour,visits,views,act,clicks,copies) SELECT day,hour,SUM(visit),SUM(view),SUM(act),SUM(COALESCE(json_array_length(ev,'$.c'),0)),SUM(COALESCE(json_extract(ev,'$.m'),0))
   FROM inbox i WHERE ${WIN} GROUP BY day,hour
   ON CONFLICT(day,hour) DO UPDATE SET visits=visits+excluded.visits,views=views+excluded.views,act=act+excluded.act,clicks=clicks+excluded.clicks,copies=copies+excluded.copies`,
  `INSERT INTO hourly(day,hour,plays) WITH ${E} SELECT day,hour,COUNT(*) FROM x WHERE c>=0 AND pc<0 GROUP BY day,hour ON CONFLICT(day,hour) DO UPDATE SET plays=plays+excluded.plays`,
  ...DIMS.map((d) => `INSERT INTO dims(d,day,v,n) SELECT '${d}',day,${d},COUNT(*) c FROM inbox i WHERE visit=1 AND ${d} IS NOT NULL AND ${WIN} GROUP BY day,${d} ORDER BY c DESC LIMIT 250
   ON CONFLICT(d,day,v) DO UPDATE SET n=n+excluded.n`),
  `INSERT INTO uq SELECT 's',day,hour,gap,COUNT(*) FROM inbox i WHERE gap IS NOT NULL AND ${WIN} GROUP BY day,hour,gap ${UQ}`,
  `INSERT INTO uq WITH ${L} SELECT 'l:'||id,day,hour,gap,COUNT(*) FROM x WHERE gap IS NOT NULL GROUP BY id,day,hour,gap ${UQ}`,
  `INSERT INTO uq WITH ${E} SELECT 'e:'||id,day,hour,gap,COUNT(*) FROM x WHERE gap IS NOT NULL AND c>=0 AND pc<0 GROUP BY id,day,hour,gap ${UQ}`,
  `INSERT INTO links WITH ${L} SELECT day,hour,id,COUNT(*) FROM x WHERE true GROUP BY day,hour,id ON CONFLICT(day,hour,id) DO UPDATE SET n=n+excluded.n`,
  `INSERT INTO edits(id,day,starts,manual,replays,tenths,sound,full,${H.map((h) => "h" + h)}) WITH ${E}
   SELECT id,day,SUM(c>=0 AND pc<0),SUM(c>=0 AND pc<0 AND man=1),SUM(c>=0 AND pc<0 AND rep=1),SUM(t),SUM(snd),SUM(ful),${H.map((h) => `SUM(c=${h})-SUM(pc=${h})`)} FROM x WHERE true GROUP BY id,day
   ON CONFLICT(id,day) DO UPDATE SET ${["starts", "manual", "replays", "tenths", "sound", "full", ...H.map((h) => "h" + h)].map((k) => `${k}=${k}+excluded.${k}`)}`
];
var extra = { reads: 0, writes: 0, panel: 0 };
var spend = /* @__PURE__ */ __name((r, panel = 0) => {
  for (const x of [].concat(r)) {
    extra.reads += x?.meta?.rows_read || 0;
    extra.writes += x?.meta?.rows_written || 0;
  }
  extra.panel += panel;
}, "spend");
var last = 0;
async function rollup(env, every = 0) {
  const t = Date.now();
  if (every) {
    if (t - last < every) return;
    const s = await env.DB.prepare("SELECT cut, (SELECT COUNT(*) FROM (SELECT 1 FROM inbox LIMIT 1)) busy FROM state").first();
    if (t - s.cut < every || !s.busy) {
      last = Math.max(s.cut, t - every + 5e3);
      return;
    }
  }
  last = t;
  const u = extra;
  extra = { reads: 0, writes: 0, panel: 0 };
  try {
    const r = await env.DB.batch([
      ...SQL.map((q) => env.DB.prepare(q)),
      env.DB.prepare(`INSERT INTO usage(day,beacons,panel,reads,writes) SELECT ?1,COUNT(*),?2,?3,?4+COUNT(*)*2 FROM inbox i WHERE ${WIN}
        ON CONFLICT(day) DO UPDATE SET beacons=beacons+excluded.beacons,panel=panel+excluded.panel,reads=reads+excluded.reads,writes=writes+excluded.writes`).bind(utcDay(t), u.panel, u.reads, u.writes),
      env.DB.prepare("DELETE FROM inbox WHERE ts < (SELECT cut FROM state) - 360000")
    ]);
    const del = r.pop();
    spend(r);
    extra.reads += del?.meta?.rows_read || 0;
  } catch (e) {
    extra.reads += u.reads;
    extra.writes += u.writes;
    extra.panel += u.panel;
    throw e;
  }
}
__name(rollup, "rollup");
async function settings(env) {
  const r = await env.DB.prepare("SELECT v FROM meta WHERE k='settings'").first();
  return { period: "7", keep: 365, ...r ? JSON.parse(r.v) : {} };
}
__name(settings, "settings");
async function trim(env) {
  const { keep } = await settings(env);
  const now = Date.now(), q = [env.DB.prepare("DELETE FROM usage WHERE day < ?1").bind(utcDay(now) - 60)];
  if (keep > 0) for (const t of ["hourly", "links", "edits", "dims", "uq"]) q.push(env.DB.prepare(`DELETE FROM ${t} WHERE day <= ?1`).bind(dayOf(now) - keep));
  spend(await env.DB.batch(q));
}
__name(trim, "trim");

// src/visitor.js
var BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|curl|wget|python|axios|node-fetch|okhttp|go-http|java\/|monitor|uptime/i;
var isBot = /* @__PURE__ */ __name((ua) => !ua || ua.length < 20 || BOT.test(ua), "isBot");
function agent(ua, touch) {
  const ipad = /iPad/.test(ua) || /Macintosh/.test(ua) && touch;
  const os = ipad ? "iPadOS" : /iPhone|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Macintosh|Mac OS X/.test(ua) ? "macOS" : /Linux|X11/.test(ua) ? "Linux" : "\u0414\u0440\u0443\u0433\u0430\u044F";
  const device = ipad || /Android/.test(ua) && !/Mobile/.test(ua) ? "tablet" : /Android|iPhone|iPod|Mobile/.test(ua) ? "mobile" : "desktop";
  const app = /musical_ly|bytedance|bytelocale|trill|aweme|tiktok/i.test(ua) ? "tiktok" : /Instagram/.test(ua) ? "instagram" : /Telegram/i.test(ua) ? "telegram" : /Discord/i.test(ua) ? "discord" : /FBAN|FBAV/.test(ua) ? "facebook" : "";
  const browser = app ? { tiktok: "TikTok", instagram: "Instagram", telegram: "Telegram", discord: "Discord", facebook: "Facebook" }[app] : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /YaBrowser/.test(ua) ? "\u042F\u043D\u0434\u0435\u043A\u0441 \u0411\u0440\u0430\u0443\u0437\u0435\u0440" : /Edg(e|A|iOS)?\//.test(ua) ? "Edge" : /OPR\/|Opera|OPT\//.test(ua) ? "Opera" : /UCBrowser/.test(ua) ? "UC Browser" : /MiuiBrowser/.test(ua) ? "Mi Browser" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /; wv\)/.test(ua) ? "\u0412\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0439 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435" : /CriOS|Chrome|Chromium/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "\u0414\u0440\u0443\u0433\u043E\u0439";
  return { os, device, browser, app };
}
__name(agent, "agent");
var NAMES = [
  ["tiktok", /(^|\.)tiktok(v|cdn)?\.com$|^(tiktok|tt)$|musically|ugc\.trill/],
  ["telegram", /(^|\.)(t\.me|telegram\.(org|me))$|^(telegram|tg)$|org\.telegram/],
  ["instagram", /(^|\.)instagram\.com$|^(instagram|ig|insta)$|com\.instagram/],
  ["discord", /(^|\.)(discord(app)?\.(com|gg)|discord\.gg)$|^discord$|com\.discord/],
  ["google", /(^|\.)google\.[a-z.]{2,6}$|^google$|com\.google\.android\.(googlequicksearchbox|gm)/]
];
var known = /* @__PURE__ */ __name((v) => NAMES.find((n) => n[1].test(v))?.[0], "known");
var clean = /* @__PURE__ */ __name((v, n = 60) => typeof v === "string" ? v.toLowerCase().trim().replace(/[^\p{L}\p{N}._ -]+/gu, "").slice(0, n).trim() : "", "clean");
function source(utm, ref, app) {
  utm = clean(utm);
  ref = clean(ref);
  if (utm) return known(utm) || utm;
  if (ref) return known(ref) || (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(ref) ? ref.replace(/^www\./, "") : app || "direct");
  return app || "direct";
}
__name(source, "source");
var lang = /* @__PURE__ */ __name((h) => /^([a-z]{2,3})\b/i.exec(h || "")?.[1].toLowerCase() || null, "lang");

// src/api.js
var MAX = 4096;
var int = /* @__PURE__ */ __name((v, a, b) => Number.isInteger(v) && v >= a && v <= b, "int");
var gapOk = /* @__PURE__ */ __name((v) => v === null || int(v, 0, 90), "gapOk");
var flag = /* @__PURE__ */ __name((v) => v === 0 || v === 1, "flag");
function check(b, cat) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  if (typeof b.i !== "string" || !/^[0-9a-f]{16}$/.test(b.i) || !int(b.n, 0, 500)) return null;
  if (!flag(b.v) || !flag(b.p) || !gapOk(b.g) || !int(b.a, 0, 600)) return null;
  const c = b.c ?? [], e = b.e ?? [], m = b.m ?? 0;
  if (!Array.isArray(c) || c.length > 30 || !Array.isArray(e) || e.length > 40 || !int(m, 0, 20)) return null;
  const links = new Set(cat.links.map((x) => x.id)), edits = new Set(cat.edits.map((x) => x.id));
  const cc = [], ee = [];
  for (const x of c) {
    if (!Array.isArray(x) || x.length !== 2 || typeof x[0] !== "string" || !gapOk(x[1])) return null;
    if (links.has(x[0])) cc.push([x[0], x[1]]);
  }
  for (const x of e) {
    if (!Array.isArray(x) || x.length !== 9 || typeof x[0] !== "string") return null;
    if (!flag(x[1]) || !int(x[2], 0, 6e3) || !int(x[3], -1, 20) || !int(x[4], -1, 20) || !int(x[5], 0, 20) || !int(x[6], 0, 20) || !flag(x[7]) || !gapOk(x[8])) return null;
    if (x[4] > x[3]) return null;
    if (edits.has(x[0])) ee.push(x);
  }
  return { sid: b.i, seq: b.n, visit: b.v, view: b.p, gap: b.g, act: b.a, ev: cc.length || ee.length || m ? JSON.stringify({ c: cc, m, e: ee }) : null };
}
__name(check, "check");
var unknown = /* @__PURE__ */ __name((b, cat) => Array.isArray(b?.e) && b.e.some((x) => typeof x?.[0] === "string" && !cat.edits.some((k) => k.id === x[0])) || Array.isArray(b?.c) && b.c.some((x) => typeof x?.[0] === "string" && !cat.links.some((k) => k.id === x[0])), "unknown");
async function body(req) {
  if (Number(req.headers.get("content-length") || 0) > MAX || !req.body) return null;
  const rd = req.body.getReader(), parts = [];
  let size = 0;
  for (; ; ) {
    const { done, value } = await rd.read();
    if (done) break;
    if ((size += value.length) > MAX) {
      await rd.cancel();
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let p = 0;
  for (const x of parts) {
    all.set(x, p);
    p += x.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(all));
  } catch {
    return null;
  }
}
__name(body, "body");
var used = 0;
var usedAt = 0;
var fullUntil = 0;
async function room(env) {
  const t = Date.now();
  if (t < fullUntil) return false;
  if (t - usedAt > 6e4) {
    usedAt = t;
    used = (await env.DB.prepare("SELECT beacons n FROM usage WHERE day=?1").bind(utcDay(t)).first())?.n || 0;
  }
  return used < Number(env.MAX_BEACONS || 35e3);
}
__name(room, "room");
var api_default = {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("origin");
    const ok = !!origin && env.ORIGINS.split(",").includes(origin);
    const head = { "cache-control": "no-store", "x-content-type-options": "nosniff", vary: "origin", ...ok ? { "access-control-allow-origin": origin } : {} };
    const say = /* @__PURE__ */ __name((s) => new Response(null, { status: s, headers: head }), "say");
    if (url.hostname !== env.HOST) return say(404);
    if (url.pathname === "/health" && req.method === "GET") return new Response("ok", { headers: head });
    if (url.pathname !== "/e") return say(404);
    if (req.method !== "POST") return say(405);
    if (!ok) return say(403);
    const ua = req.headers.get("user-agent") || "";
    if (isBot(ua)) return say(204);
    const ip = req.headers.get("cf-connecting-ip") || "";
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(utcDay(Date.now()) + "|" + ip)))].slice(0, 12).join(".");
    if (!(await env.PER_IP.limit({ key: hash })).success || !(await env.TOTAL.limit({ key: "all" })).success) return say(429);
    const b = await body(req);
    if (!b) return say(400);
    try {
      if (!await room(env)) return say(204);
      let cat = await catalog(env);
      if (unknown(b, cat)) cat = await catalog(env, true);
      const x = check(b, cat);
      if (!x) return say(400);
      const t = Date.now(), a = agent(ua, b.t === 1), u = Array.isArray(b.u) ? b.u : [];
      const country = /^[A-Z]{2}$/.test(req.cf?.country || "") ? req.cf.country : "XX";
      const src = source(u[0], b.r, a.app), camp = [clean(u[1], 30), clean(u[2], 40)].filter(Boolean).join(" / ");
      await env.DB.prepare(`INSERT INTO inbox(sid,seq,ts,day,hour,visit,view,gap,act,country,device,os,browser,lang,source,camp,ev) VALUES(?1,?2,${NOW},?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16) ON CONFLICT DO NOTHING`).bind(x.sid, x.seq, dayOf(t), hourOf(t), x.visit, x.view, x.gap, x.act, ...x.visit ? [country, a.device, a.os, a.browser, lang(req.headers.get("accept-language")), src, camp ? src + ": " + camp : null] : Array(7).fill(null), x.ev).run();
      used++;
      return say(204);
    } catch (e) {
      if (/daily|limit|exceeded/i.test(e.message)) fullUntil = Date.now() + 3e5;
      console.log("ingest", e.message);
      return say(503);
    }
  },
  async scheduled(ev, env) {
    if (ev.cron === env.CRON_TRIM) {
      await trim(env);
      return;
    }
    await catalog(env, true).catch((e) => console.log(e.message));
    await rollup(env);
  }
};
export {
  check,
  api_default as default
};
//# sourceMappingURL=api.js.map
