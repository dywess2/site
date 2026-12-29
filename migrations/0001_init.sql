-- dwsy. studio: база статистики.
-- День здесь это номер дня по Ташкенту: floor((unix-время + 5 часов) / сутки).
-- IP, идентификаторы посетителей и User-Agent в базе не хранятся.

-- Входящие пачки событий. Живут несколько минут: нужны, чтобы посчитать онлайн и отсеять повторы.
CREATE TABLE inbox (
  sid TEXT NOT NULL,               -- случайный номер посещения, живёт до закрытия вкладки
  seq INTEGER NOT NULL,            -- номер пачки внутри посещения
  ts INTEGER NOT NULL, day INTEGER NOT NULL, hour INTEGER NOT NULL,
  visit INTEGER NOT NULL, view INTEGER NOT NULL,
  gap INTEGER,                     -- NULL не первый визит за день, 0 новый посетитель, N был N дней назад
  act INTEGER NOT NULL,            -- активные секунды
  country TEXT, device TEXT, os TEXT, browser TEXT, lang TEXT, source TEXT, camp TEXT,
  ev TEXT,                         -- клики и просмотры эдитов, JSON
  PRIMARY KEY (sid, seq)
) WITHOUT ROWID;

-- Итоги по часам
CREATE TABLE hourly (
  day INTEGER NOT NULL, hour INTEGER NOT NULL,
  visits INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0, act INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0, copies INTEGER NOT NULL DEFAULT 0, plays INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, hour)
) WITHOUT ROWID;

-- Страны, устройства, системы, браузеры, языки, источники, кампании
CREATE TABLE dims (
  d TEXT NOT NULL, day INTEGER NOT NULL, v TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (d, day, v)
) WITHOUT ROWID;

-- Уникальные: k это s (сайт), l:ссылка или e:эдит; gap как в inbox
CREATE TABLE uq (
  k TEXT NOT NULL, day INTEGER NOT NULL, hour INTEGER NOT NULL, gap INTEGER NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (k, day, hour, gap)
) WITHOUT ROWID;

-- Клики по ссылкам
CREATE TABLE links (
  day INTEGER NOT NULL, hour INTEGER NOT NULL, id TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, hour, id)
) WITHOUT ROWID;

-- Эдиты. h0..h20: сколько запусков остановилось на 0%, 5%, ... 100% просмотренного
CREATE TABLE edits (
  id TEXT NOT NULL, day INTEGER NOT NULL,
  starts INTEGER NOT NULL DEFAULT 0, manual INTEGER NOT NULL DEFAULT 0, replays INTEGER NOT NULL DEFAULT 0,
  tenths INTEGER NOT NULL DEFAULT 0, sound INTEGER NOT NULL DEFAULT 0, full INTEGER NOT NULL DEFAULT 0,
  h0 INTEGER NOT NULL DEFAULT 0,
  h1 INTEGER NOT NULL DEFAULT 0,
  h2 INTEGER NOT NULL DEFAULT 0,
  h3 INTEGER NOT NULL DEFAULT 0,
  h4 INTEGER NOT NULL DEFAULT 0,
  h5 INTEGER NOT NULL DEFAULT 0,
  h6 INTEGER NOT NULL DEFAULT 0,
  h7 INTEGER NOT NULL DEFAULT 0,
  h8 INTEGER NOT NULL DEFAULT 0,
  h9 INTEGER NOT NULL DEFAULT 0,
  h10 INTEGER NOT NULL DEFAULT 0,
  h11 INTEGER NOT NULL DEFAULT 0,
  h12 INTEGER NOT NULL DEFAULT 0,
  h13 INTEGER NOT NULL DEFAULT 0,
  h14 INTEGER NOT NULL DEFAULT 0,
  h15 INTEGER NOT NULL DEFAULT 0,
  h16 INTEGER NOT NULL DEFAULT 0,
  h17 INTEGER NOT NULL DEFAULT 0,
  h18 INTEGER NOT NULL DEFAULT 0,
  h19 INTEGER NOT NULL DEFAULT 0,
  h20 INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (id, day)
) WITHOUT ROWID;

-- Расход бесплатных лимитов, день по UTC
CREATE TABLE usage (
  day INTEGER PRIMARY KEY, beacons INTEGER NOT NULL DEFAULT 0, panel INTEGER NOT NULL DEFAULT 0,
  reads INTEGER NOT NULL DEFAULT 0, writes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE state (id INTEGER PRIMARY KEY CHECK (id = 1), prev INTEGER NOT NULL, cut INTEGER NOT NULL);
INSERT INTO state VALUES (1, 0, 0);
CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;
