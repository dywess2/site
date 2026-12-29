/* Пробная версия сайта на отдельном адресе: страницы из ветки GitHub, видео и картинки с dywess.com, лайки в отдельной базе.
   Настоящих лайков, статистики и dywess.com не касается. После публикации этот Worker и его базу можно удалить */
import api from './api.js';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (['/likes', '/mine', '/like'].includes(path)) return api.fetch(req, env, ctx);
    const file = /^\/([a-z0-9]+)\.(html|js|css)$/.exec(path);
    if (!file) return Response.redirect('https://dywess.com' + path, 302);
    const r = await fetch(`https://raw.githubusercontent.com/dywess2/site/${env.REF}${path}`, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!r.ok) return new Response('Нет такой страницы', { status: r.status });
    let t = await r.text();
    if (file[2] === 'html') t = t.replace('<script src="config.js', '<script>window.DWSY_API=location.origin</script>\n<script src="config.js').replace(/<script src="pulse\.js[^>]*><\/script>/, '').replace('</title>', '</title>\n<meta name="robots" content="noindex">');
    return new Response(t, { headers: { 'content-type': TYPES[file[2]], 'cache-control': 'no-cache', 'x-robots-tag': 'noindex' } });
  },
};
