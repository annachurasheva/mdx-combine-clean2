# Пути подставьте свои
$src = "C:\astro-projects\mdx-combine-clean2\scripts\tag_01.txt"
$dst = "C:\astro-projects\mdx-combine-clean2\scripts\tags_output.txt"

$lines = Get-Content -Path $src -Encoding UTF8

$out = foreach ($line in $lines) {
    $t = $line.TrimStart('#').Trim()   # убрать # и лишние пробелы
    if ($t) { "  { tag: `"$t`", count: 0 }," }
}

# убрать точные дубликаты, сохранив порядок
$out = $out | Select-Object -Unique

Set-Content -Path $dst -Value $out -Encoding UTF8
Write-Host "Готово: $dst ($($out.Count) тегов)"
