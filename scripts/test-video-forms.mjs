// scripts/test-video-forms.mjs v4 — поведенческий гейт видео-конвертеров (без браузера).
// v4: const-конфиги дочитываются тем же vm-контекстом (лексическое окружение, не песочница).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'src', 'mdx-combine.html'), 'utf8');
const END = html.indexOf('function getTemplateData');
let start = html.indexOf('function iframeToVideoDirective');
const extra = [];
function fakeEl() {
  return { value: '', textContent: '', innerHTML: '', disabled: false, selectionStart: 0,
    style: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, setAttribute() {}, appendChild() {}, removeChild() {},
    select() {}, focus() {}, click() {}, getBoundingClientRect: () => ({ width: 0, height: 0 }) };
}
function fresh() {
  const el = fakeEl();
  const s = { console, URL, URLSearchParams, Math, JSON, RegExp, String, Number, Array, Object, Date, Promise,
    setTimeout, clearTimeout, setInterval, clearInterval,
    document: { getElementById: () => el, querySelector: () => el, querySelectorAll: () => [], createElement: () => fakeEl(), addEventListener() {}, body: el },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { clipboard: { writeText: async () => {} } },
    location: { href: 'file:///test' },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    getComputedStyle: () => ({ width: '0px' }), alert() {}, confirm: () => true, prompt: () => null,
    addEventListener() {}, removeEventListener() {},
    DOMParser: class { parseFromString() { throw new Error('DOMParser недоступен в node-тесте'); } } };
  s.window = s;
  return s;
}
function braceSpan(idx) {
  let i = html.indexOf('{', idx), depth = 0, q = null;
  for (; i < html.length; i++) { const c = html[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return { index: idx, text: html.slice(idx, i + 1) }; }
  }
  return null;
}
function extractDef(name) {
  let m = new RegExp('function\\s+' + name + '\\s*\\(').exec(html);
  if (m) return braceSpan(m.index);
  m = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=').exec(html);
  if (!m) return null;
  let i = m.index + m[0].length, depth = 0, q = null;
  for (; i < html.length; i++) { const c = html[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if ('{(['.includes(c)) depth++;
    else if ('})]'.includes(c)) depth--;
    else if (c === ';' && depth === 0) return { index: m.index, text: html.slice(m.index, i + 1) };
  }
  return { index: m.index, text: html.slice(m.index) };
}
function attempt() {
  const s = fresh(); vm.createContext(s);
  const slice = extra.join('\n') + '\n' + html.slice(start, END);
  try { vm.runInContext(slice, s, { filename: 'converters-slice.js' }); return s; }
  catch (loadErr) {
    const a = html.indexOf('<script>'), b = html.indexOf('</script>');
    if (a >= 0 && b > a) {
      const s2 = fresh(); vm.createContext(s2);
      vm.runInContext(html.slice(a + 8, b), s2, { filename: 'main-script.js' });
      return s2;
    }
    throw loadErr;
  }
}
const grabConfigs = s => vm.runInContext('({ youtubeConfig, rutubeConfig, vkConfig, okConfig })', s);
let fail = 0, lines = [];
const check = (n, ok) => { lines.push((ok ? 'PASS  ' : 'FAIL  ') + n); if (!ok) fail++; };
const body = r => (typeof r === 'string' ? r : (r && (r.text ?? r.body ?? r.md)) ?? String(r));
function runTests(s, K) {
  fail = 0; lines = [];
  const { iframeToVideoDirective, bareVideoLinksToDirectives } = s;
  const { youtubeConfig, rutubeConfig, vkConfig, okConfig } = K;
  if (typeof iframeToVideoDirective !== 'function' || typeof bareVideoLinksToDirectives !== 'function') throw new Error('converters not exposed');
  if (!rutubeConfig || !vkConfig || !okConfig || !youtubeConfig) throw new Error('rutubeConfig is not defined');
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
}
let sandbox = null, K = null;
for (let i = 0; i < 20; i++) {
  try { sandbox = attempt(); K = grabConfigs(sandbox); runTests(sandbox, K); break; }
  catch (e) {
    const m = /([A-Za-z_$][\w$]*) is not (?:defined|a function)/.exec(e.message || '');
    if (!m || i === 19) { console.error(lines.join('\n')); throw e; }
    const def = extractDef(m[1]);
    if (!def) { console.error(lines.join('\n')); throw e; }
    if (def.index < start) start = def.index; else extra.push(def.text);
  }
}
console.log(lines.join('\n'));
console.log(fail === 0 ? 'ИТОГ: все проверки PASS' : 'ИТОГ: FAIL=' + fail);
process.exit(fail === 0 ? 0 : 1);
