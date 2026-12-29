/* Карта мира из Natural Earth (общественное достояние) */
import { feature } from 'topojson-client'; import { geoNaturalEarth1, geoPath } from 'd3-geo'; import iso from 'i18n-iso-countries'; import fs from 'fs';
const t = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json')), f = feature(t, t.objects.countries).features.filter(x => x.id !== '010');
const p = geoNaturalEarth1().fitSize([1000, 480], { type: 'FeatureCollection', features: f }), g = geoPath(p).digits(1), o = {};
for (const x of f) { const id = iso.numericToAlpha2(x.id) || '_' + x.properties.name; o[id] = (o[id] || '') + g(x); }
/* точки для маленьких стран, которых нет на контуре */
const small = { SG: [103.8, 1.35], HK: [114.2, 22.3], BH: [50.6, 26], MV: [73.5, 4.2], MT: [14.4, 35.9], MU: [57.5, -20.3], MO: [113.5, 22.2] }, dots = {};
for (const k in small) dots[k] = p(small[k]).map(v => +v.toFixed(1));
/* короче запись: целые шаги от точки к точке в пятых долях единицы */
for (const k in o) o[k] = o[k].split('M').filter(Boolean).map(r => { let x = 0, y = 0; return r.replace('Z', '').split('L').map(q => q.split(',').map(v => Math.round(v * 5))).map(([a, b], i) => { const d = [a - x, b - y]; x = a; y = b; return i && !d[0] && !d[1] ? '' : (i ? '' : 'm') + d[0] + (d[1] < 0 ? '' : ' ') + d[1] + (i ? '' : 'l'); }).filter(Boolean).join(' ').replace(/ -/g, '-') + 'z'; }).join('|');
fs.writeFileSync('ui/map.json', JSON.stringify({ w: 1000, h: 480, c: o, dots })); console.log(Object.keys(o).filter(k => k[0] === '_'), fs.statSync('ui/map.json').size);
