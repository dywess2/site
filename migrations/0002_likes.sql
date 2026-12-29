-- dwsy. studio: лайки, избранное и «поделиться».
-- Только добавляет новые таблицы. Старые таблицы и данные не меняются.

-- Действующие лайки: одна строка на пару «браузер и эдит», второй такой быть не может.
-- who это отпечаток случайного номера браузера. Сам номер, IP и устройство в базу не попадают.
CREATE TABLE likes (
  who TEXT NOT NULL, edit TEXT NOT NULL, day INTEGER NOT NULL, ts INTEGER NOT NULL,
  PRIMARY KEY (who, edit)
) WITHOUT ROWID;

-- Публичный счётчик. Меняется только триггерами ниже, в одной операции с самим лайком
CREATE TABLE like_counts (edit TEXT PRIMARY KEY, n INTEGER NOT NULL CHECK (n >= 0)) WITHOUT ROWID;

-- Поставленные и снятые лайки по дням, для панели
CREATE TABLE like_days (
  day INTEGER NOT NULL, edit TEXT NOT NULL, added INTEGER NOT NULL DEFAULT 0, removed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, edit)
) WITHOUT ROWID;

CREATE TRIGGER like_on AFTER INSERT ON likes BEGIN
  INSERT INTO like_counts(edit, n) VALUES (NEW.edit, 1) ON CONFLICT(edit) DO UPDATE SET n = n + 1;
  INSERT INTO like_days(day, edit, added) VALUES (NEW.day, NEW.edit, 1) ON CONFLICT(day, edit) DO UPDATE SET added = added + 1;
END;

CREATE TRIGGER like_off AFTER DELETE ON likes BEGIN
  UPDATE like_counts SET n = n - 1 WHERE edit = OLD.edit;
  INSERT INTO like_days(day, edit, removed) VALUES (CAST((unixepoch() + 18000) / 86400 AS INTEGER), OLD.edit, 1) ON CONFLICT(day, edit) DO UPDATE SET removed = removed + 1;
END;

-- Защита от накрутки: сколько новых лайков эдиту поставили за день из одной сети.
-- k это отпечаток с солью, соль каждый день новая, строки и соль старше двух дней удаляются
CREATE TABLE like_guard (day INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, k)) WITHOUT ROWID;
CREATE TABLE like_salt (day INTEGER PRIMARY KEY, v TEXT NOT NULL);

-- Действия с эдитами по дням: fav в избранное, share нажали «поделиться», copy ссылка скопирована, open открыли прямую ссылку
CREATE TABLE acts (
  day INTEGER NOT NULL, edit TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, edit, k)
) WITHOUT ROWID;
