# dwsy. studio

Приватная панель статистики dywess.com. Панель: `admin.dywess.com`. Приём событий: `api.dywess.com`.

## Из чего состоит

| Папка или файл | Что это |
|---|---|
| `src/api.js` | Worker `dwsy-api`: принимает события, раз в 15 минут сворачивает их в итоги, раз в сутки удаляет старое |
| `src/admin.js`, `src/access.js` | Worker `dwsy-studio`: панель и проверка входа Cloudflare Access на сервере |
| `ui/` | Страницы панели. `node build.mjs` вкладывает их внутрь Worker |
| `migrations/` | Таблицы базы D1 `dwsy-studio` |
| `site/pulse.js` | Счётчик для сайта. Копия лежит в ветке `main` рядом с `app.js` |
| `wrangler.api.jsonc`, `wrangler.admin.jsonc` | Настройки публикации |
| `test/` | Проверки. Ничего не отправляют в интернет |

Паролей и ключей здесь нет. Почта для входа, адрес команды Access и номер приложения хранятся как секреты Worker `dwsy-studio` в Cloudflare: `ALLOWED_EMAILS`, `TEAM_DOMAIN`, `POLICY_AUD`. Без них панель закрыта для всех.

## Установка с компьютера

Нужен Node.js 22 или новее.

1. `npm install`
2. `npx wrangler login`, в браузере нажать Allow.
3. `npx wrangler d1 create dwsy-studio`, вписать полученный `database_id` вместо `D1_ID` в оба файла `wrangler.*.jsonc`.
4. `npx wrangler d1 migrations apply dwsy-studio --remote -c wrangler.api.jsonc`
5. Cloudflare Access: Zero Trust, Access controls, Applications, тип Self-hosted, адрес `admin.dywess.com` без пути, одна политика Allow с условием Emails и нужной почтой, вход One-time PIN. Скопировать Application Audience (AUD) Tag.
6. Секреты: `npx wrangler secret put TEAM_DOMAIN -c wrangler.admin.jsonc` (вида `команда.cloudflareaccess.com`), так же `POLICY_AUD` и `ALLOWED_EMAILS` (почты через запятую).
7. `npm run deploy`. Адреса `api` и `admin` создадутся сами. Записи основного домена не меняются.
8. Проверить: `https://api.dywess.com/health` отвечает `ok`, а `https://admin.dywess.com` в режиме инкогнито просит почту и код.
9. На сайте: файл `pulse.js` и строка `<script src="pulse.js?v=1" defer></script>` после `app.js`.

## Поменять почту для входа

Менять в двух местах: политика Access и секрет `ALLOWED_EMAILS`.

## Откат

- Отключить счётчик: убрать строку с `pulse.js` из `index.html`. Сайт станет таким, как был до панели.
- Вернуть прошлую версию панели: Cloudflare, Workers & Pages, `dwsy-studio`, Deployments, Rollback.
- Вернуть базу: `npx wrangler d1 time-travel restore dwsy-studio --timestamp=...`, на бесплатном тарифе за последние 7 дней.
- Убрать всё: удалить оба Worker, базу `dwsy-studio` и приложение в Access. Сайт на GitHub Pages от них не зависит.

## Бесплатные лимиты

Workers: 100 000 запросов в день и 10 мс процессора на запрос. D1: 100 000 записанных и 5 000 000 прочитанных строк в день, 500 МБ на базу. Обычное посещение это 2–3 запроса. После 35 000 пачек за день (`MAX_BEACONS`) счётчик перестаёт писать до 05:00 по Ташкенту, чтобы панель продолжала открываться. Если лимит всё же кончился, Cloudflare отвечает ошибкой, сайт её не замечает, денег не списывают.

## Проверки

`npm test` проверяет приём событий, вход и подсчёты. Папку сайта задаёт переменная `SITE_DIR`.
