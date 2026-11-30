// normalize-eol.mjs — приведение переводов строк к LF по правилу .editorconfig.
// Запуск из корня репозитория:
//   node tools/normalize-eol.mjs --dry   показать, что будет затронуто
//   node tools/normalize-eol.mjs         применить
// Снимает BOM, меняет CRLF и одиночные CR на LF, пишет UTF-8 без BOM.
// node_modules, .git, dist, build, .astro не обходит.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import process from 'node:process'

const DRY = process.argv.includes('--dry')
const EXT = new Set(['.html', '.mjs', '.js', '.cjs', '.json', '.md', '.css', '.yml', '.yaml'])
const NAME = new Set(['.editorconfig', '.gitignore', '.gitattributes'])
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.astro'])

const targets = []

async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) await walk(join(dir, e.name))
      continue
    }
    if (EXT.has(extname(e.name).toLowerCase()) || NAME.has(e.name)) targets.push(join(dir, e.name))
  }
}

await walk(process.cwd())

let fixed = 0
for (const file of targets) {
  const buf = await readFile(file)
  let text = buf.toString('utf8')
  const hadBom = text.charCodeAt(0) === 0xFEFF
  if (hadBom) text = text.slice(1)
  const crlf = (text.match(/\r\n/g) || []).length
  if (!crlf && !hadBom) continue
  const out = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  fixed++
  console.log(`${DRY ? '[dry] ' : ''}${file}: CRLF ${crlf}${hadBom ? ', BOM' : ''}`)
  if (!DRY) await writeFile(file, out, 'utf8')
}

console.log(`\nПросмотрено: ${targets.length} · требуют правки: ${fixed}${DRY ? ' (dry-run, ничего не записано)' : ''}`)
