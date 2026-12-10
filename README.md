Не получилось: система **запрещает мне изменять репозиторий `mem-2026/mdx-combine-clean2`** — моя область записи ограничена `mem-2026/mdx-combine`. Поэтому правку я не внёс (коммит вы и так делаете сами, так что вам ничего переделывать не нужно).

Ниже — готовый текст README, и регламент ручного переноса.

---

## Что поменять в README.md (если вносите вручную)

1. `build 1.2.4` → `build 1.2.5` (в шапке, в разделе «Версии» — 3 места).
2. В списке «Функционал», в пункте про библиотеки — добавить про подсказку под курсором.
3. Добавить новый раздел **«Улучшения версии AI-SC»** перед «Быстрый старт».
4. В разделе «Донар» добавить подраздел **«Ветка `main-ai-sc`»**.

## Готовый README.md (одна вставка целиком)

src/mdx-combine.html   комбайн: форма, конвертер, frontmatter, библиотеки, Preview
scripts/check.mjs      линтер src/*.html без зависимостей
tools/normalize-eol.mjs приведение переводов строк к LF
.vscode/tasks.json     открыть комбайн в Edge, запустить линтер
KEYS.md                ключи localStorage: форматы, просмотр, правка, копия
YOUTUBE.md             контракт встраивания видео: директива, формы ссылок, чек-лист

bash
node scripts/check.mjs

bash
node scripts/check.mjs              # линтер: ожидается «ошибок: 0»
node tools/normalize-eol.mjs --dry  # переводы строк: ожидается «требуют правки: 0»

bash
node tools/normalize-eol.mjs --dry   # посмотреть, что будет затронуто
node tools/normalize-eol.mjs         # применить
node tools/normalize-eol.mjs --dry   # контроль: «требуют правки: 0»

---

## Регламент: что принести ручками в `src/mdx-combine.html`

Всё — только в одном файле `src/mdx-combine.html`. Ничего другого приносить не нужно.

### 1. Подсказка правит токен под курсором

Заменить функцию `currentToken(value)` на `currentTokenRange(input)`:

В `updateSuggest(kind)`:

- было `const tok = currentToken(cfg.input.value);`
- стало `const tok = currentTokenRange(cfg.input).text;`

В обработчике `mousedown` строки подсказки — подстановку последнего токена заменить на вставку в диапазон:

Остальное в этом обработчике (dispatch `input`/`change`, закрытие списка) — оставить как есть.

### 2. Редактор автора — модальное окно

Разметку `<div class="author-edit" id="authorEditPanel">…</div>` заменить на:

Добавить стили:

В JS: `authorEditPanelEl` → `authorModalEl = document.getElementById('authorModal')`; в `openAuthorEdit` / `closeAuthorEdit` — `classList.add('open')` / `classList.remove('open')`. Добавить закрытие:

`saveAuthorEdit` **не менять** — подтверждение всегда, как в чистой копии (по ТЗ).

### 3. Метка сборки

`<!-- build: 1.2.4 -->` → `1.2.5` и бейдж `build: 1.2.4` → `build: 1.2.5`.

### 4. Что НЕ приносить

CDP-порт, `deliver-cdp.mjs`, `promote`, `doctor.html`, отчёты и дампы — не нужны.

### 5. Проверка после переноса

---

Один момент на ваше решение: я поднял метку до **1.2.5** (поскольку улучшения меняют файл). Если хотите оставить **1.2.4** — скажите, и я приведу текст README к этому номеру.