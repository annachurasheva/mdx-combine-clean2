# Восстановление рабочего места комбайна (Edge file:// + CDP порт 9230)

> Составлено: 2026-12-21 · Алиса (Канцлер) · Сценарий: браузер/профиль сгинул,
> комбайн и его localStorage пусты. Память НЕ хранится во внешнем репо —
> новый запуск собирается из *.yaml сайта + страховочного бэкапа.

## 1. Сопряжение (карта потоков)
- src\data\*.yaml сайта (authors, locations, guardians, ...) — ИСТОЧНИК ПРАВДЫ
  для библиотек комбайна. Направление: yaml → комбайн (seed при восстановлении).
- localStorage комбайна (mdxc:roses:*): рабочая память сессии. Три объекта:
  - tags_lib — теги; seed: expr_merge.txt (готов, merge-семантика: добавляет
    только недостающие, существующие и счётчики не трогает);
  - authors_lib — авторы; seed: merge-выражение от Алисы по authors.yaml
    (привезти yaml — по образцу expr_merge выдаю за один заход);
  - used_abbrlinks — память об использованных abbrlink. В yaml НЕ хранится;
    при потере восстанавливается СКАНОМ постов сайта (см. §3c).
- КРИТИЧНО: mdxc:roses:used_abbrlinks НЕ чистить и НЕ терять без восстановления —
  пустой ключ = комбайн может выдать дубль abbrlink, сборка Astro упадёт.

## 2. Запуск после потери браузера
1. Запустить комбайн (скрипт сам откроет Edge с отладочным портом):
   & 'C:\astro-projects\mdx-combine-clean2\Run-MDX-CDN-roses.ps1'
2. Дескриптор вкладки: curl -s http://127.0.0.1:9230/json
   Взять webSocketDebuggerUrl ТОЙ вкладки, чей url начинается ровно с
   file:///C:/astro-projects/mdx-combine-clean2/src/mdx-combine.html
   (другие file://-пути = другой origin, память между ними НЕ общая —
   главный источник «пустого localStorage»).
3. Подключение и отправка команд — шаблон §1 из cdp-commands-roses.md:
   $wsUrl = дескриптор из шага 2; дальше меняется только $expr.
4. Контроль origin перед КАЖДОЙ сессией: url дескриптора совпадает с путём
   запуска (mdx-combine vs mdx-combine-clean2 — см. §0 cdp-commands).

## 3. Восстановление памяти (по порядку)
3a. tags_lib: $expr = содержимое expr_merge.txt (целиком, одна строка).
    Ожидание: "Добавлено: N, всего: N" — потом Ctrl+R во вкладке.
3b. authors_lib (и далее locations/guardians по мере заведении в yaml):
    привезти yaml Алисе → merge-выражение по образцу expr_merge → выполнить
    через тот же шаблон §1 → Ctrl+R.
3c. used_abbrlinks — восстановить сканом постов (одна строка pwsh):
    $m = (Select-String -Path 'C:\astro-projects\r-crimea-exp\src\content\posts\*\*.md','C:\astro-projects\r-crimea-exp\src\content\posts\*\*.mdx' -Pattern '^abbrlink:\s*(\S+)').Matches.Groups.Value | Sort-Object -Unique
    Затем вставить массив в CDP (вторая строка, тоже одна):
    $expr = 'localStorage.setItem("mdxc:roses:used_abbrlinks", ' + ($m | ConvertTo-Json -Compress) + '); "ok, count=" + JSON.parse(localStorage.getItem("mdxc:roses:used_abbrlinks")).length'
    Ожидание: count = числу постов с abbrlink. Если формат ключа в живом
    бэкапе (§4) отличается от массива — брать формат из бэкапа.
3d. Сверка: JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("mdxc:roses:")).sort())
    — все три ключа на месте, Ctrl+R, комбайн рабочий.

## 4. Бэкап памяти (страховка, делать ДО закрытия браузера)
Папка: C:\astro-projects\ws-backup-roses\ (вне репо, в gitverse не уходит).
Перед закрытием Edge — одной строкой через шаблон §1 cdp-commands-roses.md,
$expr заменить на:
$expr = 'JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("mdxc:roses:")).sort().map(k=>[k,localStorage.getItem(k)])))'
Ответ ($reply.result.result.value) сохранить:
$reply.result.result.value | Set-Content ("C:\astro-projects\ws-backup-roses\mdxc-roses-" + (Get-Date -Format yyyyMMdd-HHmm) + ".json") -Encoding utf8NoBOM
Восстановление из бэкапа (если он есть) — быстрее §3:
$expr = 'const b=' + <текст бэкапа> + '; for (const [k,v] of Object.entries(b)) if (k.startsWith("mdxc:roses:")) localStorage.setItem(k,v); "restored: " + Object.keys(b).length'
(бэкап старше — merge поверх: сначала бэкап, затем expr_merge добьёт новые теги).

## 5. Правила, которые остаются в силе (из cdp-commands-roses.md)
1. Правка — только при открытом комбайне; после каждой правки — Ctrl+R.
2. Не трогать ключи mdxc: без :roses: — чужие сборки.
3. used_abbrlinks не чистить (см. §1).
4. copy()/console.table в CDP нет — только JSON.stringify (ответ в result.result.value).
5. Команды Алисы — одной строкой; многострочные вставки в терминал ломаются.
