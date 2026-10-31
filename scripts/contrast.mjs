// Checks WCAG contrast of the text/background token pairs actually used in the UI.
// Profile A must pass AA (4.5:1), Profile B must pass AAA (7:1). Run: npm run contrast
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8')
const block = sel => Object.fromEntries(
  [...css.slice(css.indexOf(sel)).split('}')[0].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]))
const A = block(':root')
const B = { ...A, ...block("[data-profile='B']") }
const BH = { ...B, ...block("[data-profile='B'][data-contrast='high']") }

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

// [text, background] as used in app.css (literal colours are ones app.css hard-codes)
const PAIRS = [
  ['fg', 'bg'], ['muted', 'bg'], ['fg', 'surface'], ['muted', 'surface'], ['accent', 'bg'],
  ['accent-fg', 'accent'], ['fg', 'accent-soft'], ['accent', 'accent-soft'], ['danger', 'bg'], ['#ffffff', 'danger'],
]
const B_ONLY = [['danger', '#fdecea']] // B error box background

let fail = 0
for (const [name, t, min, pairs] of [['A', A, 4.5, PAIRS], ['B', B, 7, [...PAIRS, ...B_ONLY]], ['B high contrast', BH, 7, [...PAIRS, ...B_ONLY]]]) {
  console.log(`\nProfile ${name} (min ${min}:1)`)
  for (const [f, b] of pairs) {
    const fc = f.startsWith('#') ? f : t[f], bc = b.startsWith('#') ? b : t[b]
    const r = ratio(fc, bc)
    if (r < min) fail++
    console.log(`  ${r >= min ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)}  ${f} on ${b}  (${fc} / ${bc})`)
  }
}
console.log(fail ? `\n${fail} pair(s) below target` : '\nAll pairs pass')
process.exit(fail ? 1 : 0)
