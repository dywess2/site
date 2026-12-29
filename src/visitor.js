/* Что можно честно узнать из заголовков запроса. Сам User-Agent никуда не записывается */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|curl|wget|python|axios|node-fetch|okhttp|go-http|java\/|monitor|uptime/i;
export const isBot = ua => !ua || ua.length < 20 || BOT.test(ua.replace(/cubot/ig, ''))  /* CUBOT это марка телефонов */;

export function agent(ua, touch) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch);
  const os = ipad ? 'iPadOS' : /iPhone|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Macintosh|Mac OS X/.test(ua) ? 'macOS' : /Linux|X11/.test(ua) ? 'Linux' : 'Другая';
  const device = ipad || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /Android|iPhone|iPod|Mobile/.test(ua) ? 'mobile' : 'desktop';
  const app = /musical_ly|bytedance|bytelocale|trill|aweme|tiktok/i.test(ua) ? 'tiktok' : /Instagram/.test(ua) ? 'instagram' : /Telegram/i.test(ua) ? 'telegram' : /Discord/i.test(ua) ? 'discord' : /FBAN|FBAV/.test(ua) ? 'facebook' : '';
  const browser = app ? { tiktok: 'TikTok', instagram: 'Instagram', telegram: 'Telegram', discord: 'Discord', facebook: 'Facebook' }[app]
    : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /YaBrowser/.test(ua) ? 'Яндекс Браузер' : /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|Opera|OPT\//.test(ua) ? 'Opera'
    : /UCBrowser/.test(ua) ? 'UC Browser' : /MiuiBrowser/.test(ua) ? 'Mi Browser' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /; wv\)/.test(ua) ? 'Встроенный в приложение' : /CriOS|Chrome|Chromium/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Другой';
  return { os, device, browser, app };
}

const NAMES = [['tiktok', /(^|\.)tiktok(v|cdn)?\.com$|^(tiktok|tt)$|musically|ugc\.trill/], ['telegram', /(^|\.)(t\.me|telegram\.(org|me))$|^(telegram|tg)$|org\.telegram/], ['instagram', /(^|\.)instagram\.com$|^(instagram|ig|insta)$|com\.instagram/],
  ['discord', /(^|\.)(discord(app)?\.(com|gg)|discord\.gg)$|^discord$|com\.discord/], ['google', /(^|\.)google\.[a-z.]{2,6}$|^google$|com\.google\.android\.(googlequicksearchbox|gm)/]];
const known = v => NAMES.find(n => n[1].test(v))?.[0];
export const clean = (v, n = 60) => typeof v === 'string' ? v.toLowerCase().trim().replace(/[^\p{L}\p{N}._ -]+/gu, '').slice(0, n).trim() : '';

/* Порядок: UTM-метка, потом адрес предыдущей страницы, потом браузер приложения. Ничего нет: direct */
export function source(utm, ref, app) {
  utm = clean(utm); ref = clean(ref);
  if (utm) return known(utm) || utm;
  if (ref) return known(ref) || (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(ref) ? ref.replace(/^www\./, '') : app || 'direct');
  return app || 'direct';
}
export const lang = h => /^([a-z]{2,3})\b/i.exec(h || '')?.[1].toLowerCase() || null;
