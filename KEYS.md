# Ключи памяти и библиотек: просмотр и правка

Инструкция для `mem-2026/mdx-combine-clean2`, public, ветка `main` — https://sourcecraft.dev/mem-2026/mdx-combine-clean2

Комбайн: build 1.2.3. Донар: `mem-2026/mdx-combine`, ветка `qwen-coder-roses-v2-1`, коммит `a5c4a2e`.

Всё делается в браузере, установка софта не нужна.

---

## 0. Что где лежит

Комбайн — один HTML-файл, открывается по `file://`. Всё его состояние живёт в `localStorage` браузера.

Все ключи начинаются с `mdxc:roses:` — это префикс-пространство имён комбайна. Ключи с другим префиксом (например `mdxc:` без `roses`) этой сборкой не читаются и не удаляются — их можно не трогать.

| Ключ | Что хранит | Структура |
| --- | --- | --- |
| `mdxc:roses:tags_lib` | библиотека тегов | `[{ "tag": "R.Centifolia", "count": 3 }]` |
| `mdxc:roses:authors_lib` | библиотека авторов | `[{ "author": "annachurasheva", "count": 2, "note": "автор блога" }]` |
| `mdxc:roses:used_abbrlinks` | использованные abbrlink (защита от дублей) | `["istoricheskie-rozy-v-krymu"]` |
| `mdxc:roses:tags` | последнее значение поля «Теги» | строка |
| `mdxc:roses:authors` | последнее значение поля «Авторы» | строка |
| `mdxc:roses:abbrlink` | последнее значение поля «Abbrlink» | строка |
| `mdxc:roses:pin`, `mdxc:roses:draft`, `mdxc:roses:toc`, `mdxc:roses:lang` | память дропдаунов и pin | строка |

Правка ключей руками нужна редко: счётчики растут сами при «Скачать .md», записи удаляются крестиком на кнопке, имя и аннотация автора правятся кнопкой «Редактировать». Инструкция — для случаев, которые интерфейс не покрывает: обнулить счётчик, поправить битый JSON, снять копию библиотеки.

---

## 1. Открыть консоль

1. Открыть комбайн в Edge — двойным кликом по `src/mdx-combine.html` или задачей **«Edge: открыть комбайн»** в VS Code.
2. `F12` → вкладка **Console**.
3. Вставлять команды ниже и нажимать `Enter`.

Консоль работает и на `file://`, ограничений нет.

**Правка идёт в том профиле, где открыт комбайн.** Если открыть файл в другом профиле — там будут другие (или пустые) ключи.

**Память привязана к origin, а не к пути файла.** Все локальные копии, открытые через `file://`, обычно видят одно и то же хранилище; страница, открытая по `http(s)` (например, с Sites), — это другой origin, там библиотеки будут пустыми.

---

## 2. Посмотреть, что лежит

Все ключи комбайна:

```js
Object.keys(localStorage).filter(k => k.startsWith('mdxc:roses:')).sort()
```

Библиотека тегов — списком:

```js
JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]')
```

Библиотека тегов — таблицей (читается лучше):

```js
console.table(JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]'))
```

Библиотека авторов:

```js
console.table(JSON.parse(localStorage.getItem('mdxc:roses:authors_lib') || '[]'))
```

---

## 3. Правка записей

После любой правки — **перезагрузить страницу** (`Ctrl+R`). Кнопки библиотек перерисовываются только по своим событиям, поэтому до перезагрузки интерфейс покажет старое состояние.

### Обнулить счётчик тега

```js
const tags = JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]');
const t = tags.find(x => x.tag === 'R.Centifolia');
if (t) t.count = 0;
localStorage.setItem('mdxc:roses:tags_lib', JSON.stringify(tags));
```

### Удалить запись (опечатка, устаревший тег)

```js
const tags = JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]');
localStorage.setItem('mdxc:roses:tags_lib', JSON.stringify(tags.filter(x => x.tag !== 'Опечатка')));
```

### Переименовать тег

В комбайне переименования тегов нет — только удаление и ввод заново. Через консоль:

```js
const tags = JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]');
const t = tags.find(x => x.tag === 'Старое имя');
if (t) t.tag = 'Новое имя';
localStorage.setItem('mdxc:roses:tags_lib', JSON.stringify(tags));
```

Осторожно: если «Новое имя» уже есть в библиотеке, появятся две записи с одинаковым именем. Комбайн будет считать их по очереди — сначала найдёт первую и увеличит только её. Лучше сначала удалить дубль.

### Добавить тег вручную

```js
const tags = JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]');
tags.push({ tag: 'Новый тег', count: 0 });
localStorage.setItem('mdxc:roses:tags_lib', JSON.stringify(tags));
```

Регистр сохраняется как введён — комбайн не нормализует имена.

### Авторы: счётчик, аннотация, удаление

```js
const authors = JSON.parse(localStorage.getItem('mdxc:roses:authors_lib') || '[]');
const a = authors.find(x => x.author === 'annachurasheva');
if (a) { a.count = 0; a.note = 'Анна Чурашева, автор блога'; }
localStorage.setItem('mdxc:roses:authors_lib', JSON.stringify(authors));
```

Удаление автора:

```js
const authors = JSON.parse(localStorage.getItem('mdxc:roses:authors_lib') || '[]');
localStorage.setItem('mdxc:roses:authors_lib', JSON.stringify(authors.filter(x => x.author !== 'Опечатка')));
```

Аннотацию и имя удобнее править кнопкой «Редактировать» на кнопке автора — там есть проверки: пустое имя, два пробела подряд и имя, которое уже занято, не пройдут.

---

## 4. Полная очистка библиотек

```js
localStorage.removeItem('mdxc:roses:tags_lib');
localStorage.removeItem('mdxc:roses:authors_lib');
```

Затем `Ctrl+R`. Кнопки исчезнут, счётчики начнутся с нуля при следующем скачивании.

Кнопка **«Очистить память»** библиотеки не очищает — она сбрасывает только память семи полей (`tags`, `authors`, `abbrlink`, `pin`, `draft`, `toc`, `lang`) и возвращает значения по умолчанию (автор — `wikipedia`).

---

## 5. Резервная копия и восстановление

Снять копию обеих библиотек в буфер обмена (функция `copy` есть только в консоли DevTools):

```js
copy(JSON.stringify({
  tags: JSON.parse(localStorage.getItem('mdxc:roses:tags_lib') || '[]'),
  authors: JSON.parse(localStorage.getItem('mdxc:roses:authors_lib') || '[]')
}, null, 2))
```

Вставить из буфера в текстовый файл и сохранить — это и есть копия.

Восстановить (вставить JSON вместо многоточия):

```js
const backup = { "tags": [], "authors": [] };   // <- сюда содержимое копии
localStorage.setItem('mdxc:roses:tags_lib', JSON.stringify(backup.tags || []));
localStorage.setItem('mdxc:roses:authors_lib', JSON.stringify(backup.authors || []));
```

---

## 6. Правила, чтобы ничего не сломать

1. **Правку делать только при открытом комбайне** — иначе правится чужой профиль или чужое пространство имён.
2. **После правки — `Ctrl+R`**, иначе интерфейс покажет старое.
3. **Не удалять ключи с другим префиксом** — они принадлежат другим сборкам и этой инструкцией не обслуживаются.
4. **`mdxc:roses:used_abbrlinks`** — список использованных abbrlink. Если удалить значение оттуда, комбайн разрешит снова использовать этот abbrlink; сборка Astro упадёт на дубле. Чистить только осознанно.
5. **Битый JSON** — комбайн не падает: `loadLib` вернёт пустой массив, библиотека покажется пустой, но данные останутся в ключе. Лечится правкой строки вручную или восстановлением из копии (раздел 5).
6. **Значение поля не сохраняется автоматически в библиотеку.** В библиотеку тег или автор попадает только при «Скачать .md» — на каждый клик, даже если файл потом не использован.
7. **Пустое значение поля не восстанавливается.** Память полей пишется по событию `change`; если поле очищено, после перезагрузки в нём снова будет значение по умолчанию.

---

## 7. Где физически лежат данные

`localStorage` в Chromium (и в Edge) хранится не в SQLite, а в LevelDB — файлы профиля:

```
%LOCALAPPDATA%\Microsoft\Edge\User Data\Default\Local Storage\leveldb\
```

Файлы бинарные (`.log`, `.ldb`), открывать их редактором или `sqlite3` бессмысленно. Единственный рабочий способ правки — консоль браузера (разделы 2–5).

Если нужна копия всего хранилища: закрыть Edge и скопировать папку `Default\Local Storage` целиком.

Ни Node, ни `sqlite3`, ни Python для правки ключей библиотек не требуются.

## mdxc:roses:theme (скин оформления)

Тема оформления комбайна: `dark` (умолчание) или `light`. Кнопка солнце/луна
в правом верхнем углу. Ключ хранит только оформление; на генерацию .md,
библиотеки и память полей не влияет. Удаление ключа = возврат к тёмной теме.

## Память привязана к профилю браузера

localStorage (библиотеки тегов/авторов, ключ темы) хранится в КОНКРЕТНОМ профиле
Edge. Запуск через `scripts/Run-MDX-roses.ps1` или задачу VS Code «Edge: открыть
комбайн» открывает выделенный профиль с памятью. В другом браузере/профиле
библиотеки пусты — это не потеря данных, а другое пространство имён.
