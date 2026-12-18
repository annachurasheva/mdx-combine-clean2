// scripts/test-video-forms.mjs — поведенческая проверка видео-конвертеров (без браузера).
// Вырезка самовосстанавливается: при ReferenceError добирает определение helper-а и перезапускается.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'src', 'mdx-combine.html'), 'utf8');
const END = html.indexOf('function getTemplateData');
let start = html.indexOf('function iframeToVideoDirective');
if (start < 0 || END <= start) { console.error('FAIL: маркеры вырезки не найдены'); process.exit(1); }
function makeSandbox() {
  const fakeEl = {
    value: '', textContent: '', innerHTML: '', disabled: false, selectionStart: 0,
    style: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, setAttribute() {}, appendChild() {}, removeChild() {},
    select() {}, focus() {}, click() {}, getBoundingClientRect: () => ({ width: 0, height: 0 }),
  };
  const s = {
    console, URL, URLSearchParams, Math, JSON, RegExp, String, Number, Array, Object, Date, Promise,
    setTimeout, clearTimeout,
    document: { getElementById: () => fakeEl, querySelector: () => fakeEl, querySelectorAll: () => [], createElement: () => fakeEl, addEventListener() {}, body: fakeEl },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { clipboard: { writeText: async () => {} } },
    location: { href: 'file:///test' },
    DOMParser: class { parseFromString() { throw new Error('DOMParser недоступен в node-тесте'); } },
  };
  s.window = s;
  return s;
}
let sandbox = null;
for (let attempt = 0; attempt < 15; attempt++) {
  sandbox = makeSandbox();
  vm.createContext(sandbox);
  try {
    vm.runInContext(html.slice(start, END), sandbox, { filename: 'converters-slice.js' });
    break;
  } catch (e) {
    const m = /([A-Za-z_$][\w$]*) is not defined/.exec(e.message || '');
    if (!m || attempt === 14) throw e;
    const head = html.slice(0, start);
    const dm = new RegExp('(?:function\\s+' + m[1] + '\\s*\\(|(?:const|let|var)\\s+' + m[1] + '\\s*=)').exec(head);
    if (!dm) throw e;
    start = dm.index; // добираем недостающий helper и пробуем снова в чистом контексте
  }
}
const { iframeToVideoDirective, bareVideoLinksToDirectives, youtubeConfig, rutubeConfig, vkConfig, okConfig } = sandbox;
if (typeof iframeToVideoDirective !== 'function' || typeof bareVideoLinksToDirectives !== 'function') {
  console.error('FAIL: вырезка не暴露ила конвертеры'); process.exit(1);
}
const body = r => (typeof r === 'string' ? r : (r && (r.text ?? r.body ?? r.md)) ?? String(r));
let fail = 0;
const check = (n, ok) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + n); if (!ok) fail++; };
const HEX = 'b3b915154715af61381fb9d7b139d8df';
check('iframe rutube embed', iframeToVideoDirective('https://rutube.ru/play/embed/' + HEX) === '::rutube{id="' + HEX + '"}');
check('iframe rutube UPPERCASE->lower', iframeToVideoDirective('https://rutube.ru/play/embed/' + HEX.toUpperCase()) === '::rutube{id="' + HEX + '"}');
check('iframe vk без hash', iframeToVideoDirective('https://vk.com/video_ext.php?oid=-12345678&id=456239017') === '::vk{oid="-12345678" id="456239017"}');
check('iframe vk с hash', iframeToVideoDirective('https://vk.ru/video_ext.php?oid=-38320907&id=456246399&hash=34ae6220f7c3bc02&hd=3') === '::vk{oid="-38320907" id="456246399" hash="34ae6220f7c3bc02"}');
check('iframe vk мусор отброшен', iframeToVideoDirective('https://vkvideo.ru/video_ext.php?oid=-12345678&id=456239017&hd=3&autoplay=1&t=10') === '::vk{oid="-12345678" id="456239017"}');
check('iframe vk не-hex hash как есть', iframeToVideoDirective('https://vk.com/video_ext.php?oid=-12345678&id=456239017&hash=zzz') === '::vk{oid="-12345678" id="456239017" hash="zzz"}');
check('iframe ok embed', iframeToVideoDirective('https://ok.ru/videoembed/1234567890') === '::ok{id="1234567890"}');
check('bare rutube video', body(bareVideoLinksToDirectives('https://rutube.ru/video/' + HEX + '/', rutubeConfig)).includes('::rutube{id="' + HEX + '"}'));
check('bare rutube shorts auto-ratio', body(bareVideoLinksToDirectives('https://rutube.ru/shorts/50E3A199C40B792F907DD70A095D1DF7/', rutubeConfig)).includes('::rutube{id="50e3a199c40b792f907dd70a095d1df7" ratio="9/16"}'));
check('bare vkvideo', body(bareVideoLinksToDirectives('https://vkvideo.ru/video-12345678_456239017', vkConfig)).includes('::vk{oid="-12345678" id="456239017"}'));
check('bare vk.com legacy', body(bareVideoLinksToDirectives('https://vk.com/video-12345678_456239017', vkConfig)).includes('::vk{oid="-12345678" id="456239017"}'));
check('bare vk.ru зеркало', body(bareVideoLinksToDirectives('https://vk.ru/video602638811_456239017', vkConfig)).includes('::vk{oid="602638811" id="456239017"}'));
check('bare ok', body(bareVideoLinksToDirectives('https://ok.ru/video/1234567890', okConfig)).includes('::ok{id="1234567890"}'));
check('bare youtube регресс', body(bareVideoLinksToDirectives('https://www.youtube.com/watch?v=dQw4w9WgXcQ', youtubeConfig)).includes('::youtube{id="dQw4w9WgXcQ"}'));
const untouched = ['https://rutube.ru/plst/1357516/', 'https://vkvideo.ru/video/playlist/-12345678_1', 'https://ok.ru/profile/1234567890', 'https://r2be.ru/feT66kD?r=wd', '[Отличное видео про розы](https://rutube.ru/video/' + HEX + '/)', 'А здесь https://rutube.ru/video/' + HEX + '/ ссылка в тексте.'];
for (const cfg of [rutubeConfig, vkConfig, okConfig]) {
  const out = body(bareVideoLinksToDirectives(untouched.join('\n'), cfg));
  check('не-видео/подписи целы (' + (cfg === rutubeConfig ? 'rutube' : cfg === vkConfig ? 'vk' : 'ok') + ')', untouched.every(l => out.includes(l)));
}
const ready = ['::youtube{id="dQw4w9WgXcQ"}', '::rutube{id="' + HEX + '"}', '::vk{oid="-12345678" id="456239017"}', '::ok{id="1234567890"}'].join('\n');
for (const cfg of [youtubeConfig, rutubeConfig, vkConfig, okConfig]) {
  const out = body(bareVideoLinksToDirectives(ready, cfg));
  check('passthrough цел (' + (cfg === youtubeConfig ? 'youtube' : cfg === rutubeConfig ? 'rutube' : cfg === vkConfig ? 'vk' : 'ok') + ')', ready.split('\n').every(l => out.includes(l)));
}
check('структура: play/embed (экранир. учтён)', /play\\?\/embed/.test(html));
check('структура: vk.ru в hostPattern', /vk\.ru/.test(html));
check('структура: skipDirective x4', (html.match(/skipDirective:/g) || []).length >= 4);
console.log(fail === 0 ? 'ИТОГ: все проверки PASS' : 'ИТОГ: FAIL=' + fail);
process.exit(fail === 0 ? 0 : 1);
