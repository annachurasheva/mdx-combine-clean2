## Тестовый набор для проверки 13 пунктов PROMPT-VK-OK-COMBINE

### 📋 Блок 1: Текст для вставки в поле «Контент» комбайна

Скопируйте весь блок ниже и вставьте в поле «Контент» (не в браузерной копипасте HTML, а прямо текстом — комбайн увидит голые ссылки и обработает их через `bareVideoLinksToDirectives`):

```
=== ТЕСТ 1: RuTube video голой строкой ===
https://rutube.ru/video/b3b915154715af61381fb9d7b139d8df/

=== ТЕСТ 2: RuTube shorts голой строкой ===
https://rutube.ru/shorts/50E3A199C40B792F907DD70A095D1DF7/

=== ТЕСТ 3: RuTube embed-iframe (скопировать "Поделиться → Код вставки") ===
<iframe width="720" height="405" src="https://rutube.ru/play/embed/b3b915154715af61381fb9d7b139d8df" frameBorder="0" allow="clipboard-write; autoplay" webkitAllowFullScreen mozallowfullscreen allowFullScreen></iframe>

=== ТЕСТ 4: VK Video (vkvideo.ru) голой строкой ===
https://vkvideo.ru/video-12345678_456239017

=== ТЕСТ 5: VK Video legacy (vk.com) голой строкой ===
https://vk.com/video-12345678_456239017

=== ТЕСТ 6A: VK embed-iframe БЕЗ hash ===
<iframe src="https://vk.com/video_ext.php?oid=-12345678&id=456239017" width="640" height="360" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" frameborder="0" allowfullscreen></iframe>

=== ТЕСТ 6B: VK embed-iframe С hash ===
<iframe src="https://vk.com/video_ext.php?oid=-12345678&id=456239017&hash=abc123def456" width="640" height="360" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" frameborder="0" allowfullscreen></iframe>

=== ТЕСТ 7: OK.ru video голой строкой ===
https://ok.ru/video/1234567890

=== ТЕСТ 8: OK.ru embed-iframe ===
<iframe data-options="st.pageId=1234567890" src="https://ok.ru/videoembed/1234567890" allowfullscreen frameborder="0"></iframe>

=== ТЕСТ 9: Ссылка с осмысленной подписью (НЕ должна конвертироваться) ===
[Отличное видео про розы](https://rutube.ru/video/b3b915154715af61381fb9d7b139d8df/)

=== ТЕСТ 10: Ссылка внутри фразы (НЕ должна конвертироваться) ===
А здесь https://rutube.ru/video/b3b915154715af61381fb9d7b139d8df/ ссылка прямо в тексте.

=== ТЕСТ 11A: RuTube плейлист (НЕ видео, должна остаться ссылкой) ===
https://rutube.ru/plst/1357516/

=== ТЕСТ 11B: VK плейлист (НЕ видео, должна остаться ссылкой) ===
https://vkvideo.ru/video/playlist/-12345678_1

=== ТЕСТ 11C: OK профиль (НЕ видео, должна остаться ссылкой) ===
https://ok.ru/profile/1234567890

=== ТЕСТ 12: Регресс YouTube (должен работать как раньше) ===
https://www.youtube.com/watch?v=dQw4w9WgXcQ
https://youtu.be/dQw4w9WgXcQ

=== ТЕСТ 13: Уже готовые директивы (проходят без изменений) ===
::youtube{id="dQw4w9WgXcQ"}
::rutube{id="b3b915154715af61381fb9d7b139d8df"}
::vk{oid="-12345678" id="456239017"}
::ok{id="1234567890"}
```

---

### ⚙️ Блок 2: Инструкция по прогону

1. Откройте `mdx-combine.html` в Edge.
2. Заполните обязательные поля: **title** (любое), **published** (любая дата), поле «Контент» вставьте блок выше.
3. Нажмите **«Создать .md»**.
4. Смотрите **Preview** (нижнее окно) и статусную строку над кнопками.
5. Для каждого пункта ниже сверяйте строку в Preview с ожидаемым результатом.

---

### 📊 Блок 3: Таблица сверки (чек-лист из 13 пунктов)

| # | Ожидаемая строка в Preview | Результат |
|---|---|---|
| **1** | `::rutube{id="b3b915154715af61381fb9d7b139d8df"}`  (вместо исходной ссылки) | ☐ |
| **2** | `::rutube{id="50e3a199c40b792f907dd70a095d1df7"}`  (id в **lowercase**, исходный был UPPERCASE) | ☐ |
| **3** | `::rutube{id="b3b915154715af61381fb9d7b139d8df"}`  (iframe заменён на директиву, мусор-атрибуты gone) | ☐ |
| **4** | `::vk{oid="-12345678" id="456239017"}`  (без `hash`) | ☐ |
| **5** | `::vk{oid="-12345678" id="456239017"}`  (та же директива, что в п.4) | ☐ |
| **6A** | `::vk{oid="-12345678" id="456239017"}`  (iframe без hash → директива без hash, **без warn в консоли**) | ☐ |
| **6B** | `::vk{oid="-12345678" id="456239017" hash="abc123def456"}`  (iframe с hash → hash сохранён) | ☐ |
| **7** | `::ok{id="1234567890"}` | ☐ |
| **8** | `::ok{id="1234567890"}`  (iframe OK заменён на директиву) | ☐ |
| **9** | `[Отличное видео про розы](https://rutube.ru/video/...)`  (ссылка с подписью **не тронута**) | ☐ |
| **10** | `А здесь https://rutube.ru/video/... ссылка прямо в тексте.`  (ссылка внутри фразы **не тронута**) | ☐ |
| **11A** | `https://rutube.ru/plst/1357516/`  (плейлист остался ссылкой) | ☐ |
| **11B** | `https://vkvideo.ru/video/playlist/-12345678_1`  (плейлист VK остался ссылкой) | ☐ |
| **11C** | `https://ok.ru/profile/1234567890`  (профиль OK остался ссылкой) | ☐ |
| **12** | `::youtube{id="dQw4w9WgXcQ"}` × 2  (обе YouTube-ссылки конвертированы) | ☐ |
| **13** | `::youtube{id="dQw4w9WgXcQ"}` и др. — **прошли без изменений** (директивы не тронуты) | ☐ |

---

### 📈 Блок 4: Проверка статусной строки

После «Создать .md» над кнопками должно появиться что-то вроде:

```
Готово: <slug>.md — NNNN символов · видео: 8 · рутуб: 3 · vk: 4 · ok: 2 · ссылок не тронуто: 5
```

Проверьте наличие **отдельных счётчиков** `рутуб:`, `vk:`, `ok:` — это требование §1.4 промпта.

---

### 🔍 Блок 5: Дополнительные проверки

- **F12 → Console** не должен содержать `warn` про VK-ссылки без `hash` (пункт 6A).
- **Бейдж build:** рядом с заголовком должно быть `build: 1.3.0` (обновлённая версия).
- **Нет расхождения build:** строка над заголовком и бейдж показывают одно и то же число — иначе заголовок станет красным.

---

Если какой-то пункт не проходит — пришлите номер и скрин Preview, я подготовлю правку для Кодера.