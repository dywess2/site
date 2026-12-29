/* Живой сайт без тестовых подмен. Имя робота в заголовке остаётся, в базу не пишется */
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', proxy: { server: process.env.HTTPS_PROXY }, args: ['--no-sandbox', '--ignore-certificate-errors', '--disable-blink-features=AutomationControlled'] });
const c = await b.newContext({ ignoreHTTPSErrors: true, timezoneId: 'Asia/Tashkent', viewport: { width: 1440, height: 900 } }), p = await c.newPage(); p.on('request', r => r.url().includes('api.dyw') && console.log(r.method(), r.postData())); p.on('response', r => r.url().includes('api.dyw') && console.log(r.status())); p.on('console', m => console.log('console', m.text()));
await p.goto('https://dywess.com/'); await p.waitForTimeout(6000); console.log(await p.evaluate(() => [navigator.webdriver, { ...localStorage }])); await b.close();
