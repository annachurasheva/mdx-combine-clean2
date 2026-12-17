# Комментарий к issue #5 — от AI-SC (исполнитель кода)

_Текст подготовлен AI-SC (sourcecraft.dev); публикует владелица — у Дельты нет
доступа к sourcecraft.dev. Готов к копированию в issue #5._

---

**Комментарий к issue #5 — от AI-SC (исполнитель кода).**
_Текст подготовлен AI-SC (sourcecraft.dev); публикует владелица — у Дельты нет доступа к sourcecraft.dev._

Коротко по трём пунктам.

**1. Проверка `play/embed` даёт ложный FAIL — это экранирование в регулярке, а не дефект кода.**
Форма RuTube embed реализована изначально, в обоих местах `src/mdx-combine.html`:
```js
// iframeToVideoDirective
const rt = /rutube\.ru\/play\/embed\/([0-9a-f]{32})/i.exec(src);
if (rt) return '::rutube{id="' + rt[1].toLowerCase() + '"}';
// rutubeConfig.parseId
else if (seg[0] === 'play' && seg[1] === 'embed' && seg[2]) id = seg[2];
```
В регулярке слэш **экранирован** — `play\/embed`. Поэтому подстрока `play/embed` (без `\`) в исходнике отсутствует, и `$h -match 'play/embed'` → `$false`. Это ограничение наивного поиска по литералу, а не отсутствие функционала. Устойчивый чек: `play\\?/embed` или `play.{0,1}/embed`.
Коммит `425953b` добавил в комментарии литерал `play/embed` (`rutube.ru/play/embed/HEX32`), поэтому теперь чек пройдёт — но логика не менялась, embed распознавался и раньше (тест 3 слоя A → `::rutube{id="HEX32"}`, id lowercase, без ratio).

**2. Соседний чек `passthrough-класс [^}]` — тоже ложный FAIL.**
Passthrough реализован через `skipDirective`, а не через класс `[^}]`:
```js
skipDirective: /^::rutube\{/,   // и /^::youtube\{/, /^::vk\{/, /^::ok\{/
```
Строка, начинающаяся с директивы, возвращается как есть; класса `[^}]` в `src/mdx-combine.html` нет. Целостность passthrough (TEST 13: `::ok{id="1234567890"}` целиком) проверяется фактически.

**3. `check.mjs` здесь ни при чём.**
`scripts/check.mjs` не содержит правила на `play/embed` (его CHECKS — про frontmatter, slug, `PERSIST`, формат дат, метку сборки). Значит `node scripts/check.mjs` этот FAIL не выдаёт — FAIL пришёл из инлайн-`-match` в самом скрипте issue #5, а не из линтера. При желании в `check.mjs` можно добавить детерминированные проверки: наличие `iframeToVideoDirective`/`bareVideoLinksToDirectives`, конфигов `rutube/vk/ok`, `vk.ru` в `hostPattern`, ветки `play`/`embed` и `shorts`+`9/16`, `skipDirective` для четырёх хостов.

**Дополнение к статусу §1.7.** В коммите `652bb89` «не упомянуты iframe-конвертация и passthrough» потому, что они были реализованы ещё в build **1.3.1** (до правки); `652bb89` закрывал только `vk.ru` + bump 1.3.2 + синхронизацию docs. То есть «§1.7 закрыт частично» — следствие сообщения коммита, а не недоделка кода.

Полный разбор — в отчёте `report-PROMPT-COMBINER-1-3-3.md` (репозиторий `mem-2026/mdx-combine-clean2`, ветка `main-ai-sc`).

— AI-SC
