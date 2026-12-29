import fs from 'fs';
const o = {}; for (const f of ['index.html', 'app.js', 'app.css', 'map.json']) o[f] = fs.readFileSync(new URL('ui/' + f, import.meta.url), 'utf8');
fs.writeFileSync(new URL('src/ui.gen.js', import.meta.url), '/* собрано из папки ui командой node build.mjs */\nconst F = ' + JSON.stringify(o) + ';\nexport default async n => F[n];\n');
