# dwsy. studio

Приватная панель статистики dywess.com. Панель: `admin.dywess.com`. Приём событий: `api.dywess.com`.

## Из чего состоит

| Папка или файл | Что это |
|---|---|
| `src/api.js` | Worker `dwsy-api`: принимает события, раз в 15 минут сворачивает их в итоги, раз в сутки удаляет старое |
| `src/likes.js` | Лайки внутри `dwsy-api`: общие счётчики, свои лайки, поставить и снять, защита от накрутки |
| `src/preview.js` | Пробная версия сайта на отдельном адресе со своей базой. Для работы не нужна |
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

## Обновление: лайки, избранное, «поделиться»

Для уже установленной панели. Порядок важен: сначала база, потом Worker, потом сайт.

1. `npx wrangler d1 migrations apply dwsy-studio --remote -c wrangler.api.jsonc` добавит таблицы из `0002_likes.sql`. Старые таблицы не меняются. Если первая миграция ставилась через API Cloudflare и wrangler хочет выполнить её снова, запусти только вторую: `npx wrangler d1 execute dwsy-studio --remote -c wrangler.api.jsonc --file migrations/0002_likes.sql`
2. `npm run deploy` обновит оба Worker. Новых адресов, ключей и платных функций не нужно.
3. Проверить: `https://api.dywess.com/likes` показывает `{"at":…,"n":{}}`.
4. Опубликовать файлы сайта в ветку `main`.

Откат: вернуть прошлую версию сайта, затем в Cloudflare у обоих Worker нажать Deployments, Rollback. Новые таблицы можно оставить, прошлой версии они не мешают.

### Как устроены лайки

- `GET /likes` отдаёт числа всех эдитов одним запросом и хранится в кеше 20 секунд. `POST /mine` отдаёт лайки этого браузера и не кешируется. `POST /like` ставит или снимает.
- Пара «браузер и эдит» уникальна в базе. Число меняют триггеры в одной операции с самим лайком, прислать своё число нельзя.
- В базе лежит отпечаток случайного номера браузера. IP не хранится: для защиты от накрутки на сутки остаётся его отпечаток с солью, которая меняется каждый день.
- Ограничения: 60 запросов в минуту с одной сети и с одного браузера, 60 новых лайков в день одному эдиту из одной сети (`LIKE_CAP`).

## Поменять почту для входа

Менять в двух местах: политика Access и секрет `ALLOWED_EMAILS`.

## Откат

- Отключить счётчик: убрать строку с `pulse.js` из `index.html`. Сайт станет таким, как был до панели.
- Вернуть прошлую версию панели: Cloudflare, Workers & Pages, `dwsy-studio`, Deployments, Rollback.
- Вернуть базу: `npx wrangler d1 time-travel restore dwsy-studio --timestamp=...`, на бесплатном тарифе за последние 7 дней.
- Убрать всё: удалить оба Worker, базу `dwsy-studio` и приложение в Access. Сайт на GitHub Pages от них не зависит.

## Бесплатные лимиты

Workers: 100 000 запросов в день и 10 мс процессора на запрос. D1: 100 000 записанных и 5 000 000 прочитанных строк в день, 500 МБ на базу. Обычное посещение это 3–4 запроса, лайк меняет до 6 строк и считается в общий запас. После 35 000 пачек за день (`MAX_BEACONS`) счётчик перестаёт писать до 05:00 по Ташкенту, чтобы панель продолжала открываться. Если лимит всё же кончился, Cloudflare отвечает ошибкой, сайт её не замечает, денег не списывают.

## Проверки

`npm test` проверяет приём событий, вход, подсчёты и лайки. Папку сайта задаёт переменная `SITE_DIR`.
