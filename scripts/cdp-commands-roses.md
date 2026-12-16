# CDP-команды для комбайна mdx-combine (roses) — терминал VS Code
#
# Логика из KEYS.md (разделы 2-5), переписана под соединение через порт.
# Порт: localhost:9230 (параметр $Port скрипта Run-MDX-CDN-roses.ps1).
# Происходит ДВА шага, и путать их нельзя:
#   шаг 1 — curl к  http://127.0.0.1:9230/json   (список вкладок, НЕ /json/version)
#   шаг 2 — WebSocket к webSocketDebuggerUrl ТОЙ вкладки, чей url начинается
#           с file:///C:/astro-projects/mdx-combine-clean2/src/mdx-combine.html
# Только во вкладке (не в root CDP) виден localStorage страницы.
#
# Правила из KEYS.md, которые остаются в силе:
#   1. Правка — только при открытом комбайне (вкладка file:// открыта).
#   2. После каждой правки — Ctrl+R во вкладке. CDP-команда меняет ключ,
#      но кнопки библиотек перерисовываются только по своим событиям.
#   3. Не трогать ключи с префиксом mdxc: без :roses: — чужие сборки.
#   4. mdxc:roses:used_abbrlinks не чистить — сборка Astro упадёт на дубле.
#   5. copy() и console.table в CDP-контексте НЕТ — вместо них JSON.stringify
#      (ответ читается из result.result.value).

---

## 0. Получить дескриптор вкладки (выполнить в терминале VS Code)

# В ответе найти объект { "type": "page", "url": "file:///C:/astro-projects/..." }
# и взять его webSocketDebuggerUrl. Остальные вкладки (blank, devtools) — пропустить.
# ВАЖНО — два разных пути (главная причина «пустого localStorage»):
#   скрипт Run-MDX-CDN-roses.ps1 открывает: file:///C:/astro-projects/mdx-combine-clean2/src/mdx-combine.html
#   файл лежит:                          C:\astro-projects\mdx-combine-clean2\src\mdx-combine.html
#   KEYS.md:                             src/mdx-combine.html
# Это РАЗНЫЕ origin (разный путь file://) — localStorage между ними НЕ общий.
# Правку делайте во вкладке, чей url совпадает с тем, где комбайн реально открыт.
# Признак «не та вкладка»: url в дескрипторе не начинается с file:///C:/astro-projects/...
curl -s http://127.0.0.1:9230/json

---

## 1. Шаблон подключения и отправки (PowerShell, вставлять целиком)

# Подставьте свой webSocketDebuggerUrl вместо $wsUrl.
# Все команды раздела 2-5 выполняются этим же блоком: меняется только $expr.

$wsUrl = "ws://127.0.0.1:9230/devtools/page/..."  # <- из шага 0
# ПРОВЕРКА ПЕРЕД ОТПРАВКОЙ: url дескриптора должен начинаться ровно с того file://,
# откуда открыт комбайн (mdx-combine или mdx-combine-clean2 — см. §0).
# file:// с другим путём = другой origin, ключи пустые. http/https = другой origin.
$expr = "JSON.stringify(Object.keys(localStorage)).filter(k=>k.startsWith("mdxc:roses:")).sort())"

$payload = @{ id = 1; method = "Runtime.evaluate"; params = @{ expression = $expr; returnByValue = $true } } | ConvertTo-Json -Depth 6 -Compress

$ws = [System.Net.WebSockets.ClientWebSocket]::new()
$cts = [System.Threading.CancellationTokenSource]::new(6000)
$ws.ConnectAsync([Uri]$wsUrl, $cts.Token).GetAwaiter().GetResult()
$seg = [ArraySegment[byte]]::new([Text.Encoding]::UTF8.GetBytes($payload))
$ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $cts.Token).GetAwaiter().GetResult()

$buffer = [byte[]]::new(8192)
$sb = [Text.StringBuilder]::new()
do {
    $rseg = [ArraySegment[byte]]::new($buffer)
    $res = $ws.ReceiveAsync($rseg, $cts.Token).GetAwaiter().GetResult()
    [void]$sb.Append([Text.Encoding]::UTF8.GetString($buffer, 0, $res.Count))
} while (-not $res.EndOfMessage)
$ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "ok", $cts.Token).GetAwaiter().GetResult()

# Ответ: разбираем и печатаем value. Если error — команда отклонена, ключ не тронут.
$reply = $sb.ToString() | ConvertFrom-Json
if ($reply.error) { Write-Host "[ERROR] $($reply.error.message)" -ForegroundColor Red }
else { Write-Host $reply.result.result.value }

---

# Все команды ниже — во вкладке file:///C:/astro-projects/mdx-combine-clean2/src/mdx-combine.html
# (или без -clean2 — смотря откуда открыт). Если в /json такого url нет — команды правят НЕ ту вкладку.
## 2. Посмотреть, что лежит (KEYS.md §2)

# 2a. Все ключи комбайна (в $expr из шаблона):
JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("mdxc:roses:")).sort())

# 2b. Библиотека тегов — массивом (console.table в CDP нет):
JSON.stringify(JSON.parse(localStorage.getItem("mdxc:roses:tags_lib") || "[]"))

# 2c. Библиотека авторов:
JSON.stringify(JSON.parse(localStorage.getItem("mdxc:roses:authors_lib") || "[]"))

---

## 3. Правка записей (KEYS.md §3) — после каждой Ctrl+R во вкладке

# 3a. Обнулить счётчик тега R.Centifolia:
(()=>{const t=JSON.parse(localStorage.getItem("mdxc:roses:tags_lib")||"[]");const x=t.find(x=>x.tag==="R.Centifolia");if(x)x.count=0;localStorage.setItem("mdxc:roses:tags_lib",JSON.stringify(t));return"ok"})()

# 3b. Удалить запись тега «Опечатка»:
(()=>{const t=JSON.parse(localStorage.getItem("mdxc:roses:tags_lib")||"[]");localStorage.setItem("mdxc:roses:tags_lib",JSON.stringify(t.filter(x=>x.tag!=="Опечатка")));return"ok"})()

# 3c. Переименовать тег «Старое имя» -> «Новое имя» (сначала убедитесь, что «Новое имя»
#     не занято — иначе будет дубль, комбайн считает их по очереди):
(()=>{const t=JSON.parse(localStorage.getItem("mdxc:roses:tags_lib")||"[]");const x=t.find(x=>x.tag==="Старое имя");if(x)x.tag="Новое имя";localStorage.setItem("mdxc:roses:tags_lib",JSON.stringify(t));return"ok"})()

# 3d. Добавить тег вручную:
(()=>{const t=JSON.parse(localStorage.getItem("mdxc:roses:tags_lib")||"[]");t.push({tag:"Новый тег",count:0});localStorage.setItem("mdxc:roses:tags_lib",JSON.stringify(t));return"ok"})()

# 3e. Автор: счётчик + аннотация:
(()=>{const a=JSON.parse(localStorage.getItem("mdxc:roses:authors_lib")||"[]");const x=a.find(x=>x.author==="annachurasheva");if(x){x.count=0;x.note="Анна Чурашева, автор блога";}localStorage.setItem("mdxc:roses:authors_lib",JSON.stringify(a));return"ok"})()

# 3f. Удалить автора:
(()=>{const a=JSON.parse(localStorage.getItem("mdxc:roses:authors_lib")||"[]");localStorage.setItem("mdxc:roses:authors_lib",JSON.stringify(a.filter(x=>x.author!=="Опечатка")));return"ok"})()

---

## 4. Полная очистка библиотек (KEYS.md §4) — затем Ctrl+R

localStorage.removeItem("mdxc:roses:tags_lib")
localStorage.removeItem("mdxc:roses:authors_lib")

# Кнопка «Очистить память» в комбайне сюда НЕ относится — она сбрасывает только семь
# полей (tags, authors, abbrlink, pin, draft, toc, lang). Библиотеки не трогает.

---

## 5. Резервная копия и восстановление (KEYS.md §5)

# 5a. Снять копию обеих библиотек. copy() в CDP нет — ответ из result.result.value
#     вставьте руками в текстовый файл. Это и есть копия.
JSON.stringify({tags:JSON.parse(localStorage.getItem("mdxc:roses:tags_lib")||"[]"),authors:JSON.parse(localStorage.getItem("mdxc:roses:authors_lib")||"[]")},null,2)

# 5b. Восстановить. Вставьте содержимое копии вместо [] (экранировать кавычки не нужно —
#     выражение в одну строку, PowerShell передаст его как есть в Runtime.evaluate):
(()=>{const b={tags:[],authors:[]};localStorage.setItem("mdxc:roses:tags_lib",JSON.stringify(b.tags||[]));localStorage.setItem("mdxc:roses:authors_lib",JSON.stringify(b.authors||[]));return"ok"})()

---

## 6. Проверка, что команда реально применилась (не из KEYS.md, для CDP)

# После правки НЕ закрывайте WebSocket: повторите 2b/2c и сравните вывод.
# CDP отвечает на каждую команду отдельно; если в ответе error — ключ не тронут,
# а интерфейс до Ctrl+R всё равно покажет старое (правило №2).

# Частая ошибка: подключились к /json/version (root CDP), а не к вкладке.
# Признаки «не та вкладка / не тот origin»:
#   - url НЕ начинается с file:///C:/astro-projects/...
#   - url file:// — но с другим путём (mdx-combine vs mdx-combine-clean2) = другой origin
#   - url http/https = другой origin, ключи mdxc:roses: пустые
# Правило: url дескриптора должен посимвольно совпадать с адресной строкой вкладки комбайна.
# Там localStorage пустой — вы решите, что «не работает». Признак: url в дескрипторе
# не начинается с file:///C:/astro-projects/mdx-combine/src/mdx-combine.html.

