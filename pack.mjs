/* Сборка для установки через API Cloudflare: маленькие Worker в dist/, страницы панели в dist/ui/ с отпечатком в имени */
import { build } from 'esbuild'; import fs from 'fs'; import { createHash } from 'crypto';
const sha = t => createHash('sha256').update(t).digest('hex'), min = (e, o = {}) => build({ entryPoints: [e], minify: true, write: false, target: 'es2022', charset: 'utf8', ...o }).then(r => r.outputFiles[0].text);
const ui = { 'app.js': await min('ui/app.js'), 'app.css': await min('ui/app.css') }; for (const f of ['index.html', 'map.json']) ui[f] = fs.readFileSync('ui/' + f, 'utf8');
for (const d of ['ui', 'api', 'admin', 'preview']) fs.mkdirSync('dist/' + d, { recursive: true });
for (const f in ui) fs.writeFileSync(`dist/ui/${sha(ui[f]).slice(0, 16)}-${f}`, ui[f]);
fs.writeFileSync('src/ui.list.js', 'export default ' + JSON.stringify(Object.fromEntries(Object.entries(ui).map(([k, v]) => [k, sha(v)])), null, 2) + ';\n');
for (const n of ['api', 'admin', 'preview']) { const t = await min(`src/${n}.js`, { bundle: true, format: 'esm', plugins: [{ name: 'ui', setup(b) { b.onResolve({ filter: /ui\.gen\.js$/ }, () => ({ path: process.cwd() + '/src/ui.remote.js' })); } }] }); fs.writeFileSync(`dist/${n}/${n}.js`, t); fs.writeFileSync(`dist/${n}/sha256.txt`, sha(t) + '\n'); console.log(n, Buffer.byteLength(t), sha(t)); }
