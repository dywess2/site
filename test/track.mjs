import { chromium } from 'playwright-core'; import assert from 'assert';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP *.dywess.com:443 127.0.0.1:8443, MAP dywess.com:443 127.0.0.1:8443', '--ignore-certificate-errors', '--user-agent=Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 400, height: 860 }, hasTouch: true, isMobile: true, timezoneId: process.env.TZN || 'Asia/Jakarta', locale: 'id-ID', userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
await c.addInitScript(() => { window.PULSE_TEST = 'https://api.dywess.com/e'; });
const p = await c.newPage(), log = [], err = []; p.on('pageerror', e => err.push(e.message)); p.on('request', r => { if (r.url().endsWith('/e')) log.push(r.postData()); });
const wait = s => p.waitForTimeout(s * 1000);
await p.goto('https://dywess.com/?utm_source=tiktok'); await wait(5);
await p.click('.snd'); await wait(1);
await p.click('#tk button:nth-child(5)'); await wait(4);
/* перемотка в конец не должна дать досмотр */
const k = await p.locator('#sk').boundingBox(); await p.mouse.click(k.x + k.width * .9, k.y + 20); await wait(1);
await p.click('nav [data-id=email]'); await wait(2);
await p.evaluate(() => document.querySelector('nav [data-id=telegram]').addEventListener('click', e => e.preventDefault())); await p.click('nav [data-id=telegram]'); await wait(2);
await p.click('#ca button:last-child'); await wait(3); await p.click('.vx'); await wait(1);
await p.reload(); await wait(3); await p.goto('about:blank'); await wait(1);
for (const x of log) console.log(x); console.log('ошибки:', err); await b.close();
