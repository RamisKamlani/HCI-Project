// Results-report library: turns the app's "All (JSON)" exports into report data, statistics, charts and text.
// Pure functions only (no file system); scripts/report.mjs does the I/O. Tested in scripts/report.test.mjs.

// ── Merge exports from several phones (one JSON per phone/researcher). Duplicates are removed.
export function mergeExports(exports) {
  const uniq = (rows, key) => [...new Map(rows.map(r => [key(r), r])).values()]
  const all = k => exports.flatMap(e => e[k] ?? [])
  return {
    participants: Object.assign({}, ...exports.map(e => e.participants ?? {})),
    tasks: uniq(all('tasks'), r => `${r.participantId}|${r.profile}|${r.taskSet}|${r.taskId}|${r.attempt}`),
    sus: uniq(all('sus'), r => `${r.participantId}|${r.profile}|${r.timestamp}`),
    tlx: uniq(all('tlx'), r => `${r.participantId}|${r.profile}|${r.timestamp}`),
    events: uniq(all('events'), r => `${r.participantId}|${r.timestamp}|${r.eventType}|${r.targetId}|${r.detail}`),
  }
}

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') q = false; else cell += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows.filter(r => r.some(c => c.trim()))
  return body.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}

// ── Basic statistics
export const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
export const median = xs => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
export const sd = xs => { if (xs.length < 2) return NaN; const m = mean(xs); return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)) }

// Wilcoxon signed-rank test (two-sided) on paired values. Zero differences are dropped, ties get average ranks.
// Exact p for n ≤ 20 (dynamic programming over doubled ranks), normal approximation above that.
export function wilcoxon(a, b) {
  const d = a.map((x, i) => b[i] - x).filter(x => x !== 0 && Number.isFinite(x))
  const n = d.length
  if (n === 0) return { n: 0, W: 0, p: 1 }
  const sorted = d.map((v, i) => ({ abs: Math.abs(v), i })).sort((x, y) => x.abs - y.abs)
  const rank = new Array(n)
  for (let i = 0; i < n;) {
    let j = i; while (j + 1 < n && sorted[j + 1].abs === sorted[i].abs) j++
    for (let k = i; k <= j; k++) rank[sorted[k].i] = (i + j + 2) / 2
    i = j + 1
  }
  const Wplus = d.reduce((s, v, i) => s + (v > 0 ? rank[i] : 0), 0)
  const total = (n * (n + 1)) / 2
  let p
  if (n <= 20) {
    const r2 = rank.map(r => Math.round(r * 2)), max = r2.reduce((a, b) => a + b, 0)
    let ways = new Array(max + 1).fill(0); ways[0] = 1
    for (const r of r2) { const next = [...ways]; for (let s = 0; s + r <= max; s++) next[s + r] += ways[s]; ways = next }
    const all = 2 ** n, w2 = Math.round(Wplus * 2)
    const lo = ways.slice(0, w2 + 1).reduce((a, b) => a + b, 0) / all
    const hi = ways.slice(w2).reduce((a, b) => a + b, 0) / all
    p = Math.min(1, 2 * Math.min(lo, hi))
  } else {
    const mu = total / 2, sigma = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24)
    const z = (Math.abs(Wplus - mu) - 0.5) / sigma
    p = Math.min(1, 2 * (1 - normCdf(z)))
  }
  return { n, W: Math.min(Wplus, total - Wplus), p }
}
function normCdf(z) { // Abramowitz–Stegun 7.1.26
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2)
  return 0.5 * (1 + Math.sign(z) * y)
}

// ── Per-participant, per-version metrics (first attempt of each task only)
export const METRICS = [
  { key: 'completion', label: 'Tasks completed', unit: '%', better: 'higher', fmt: v => `${v.toFixed(0)}%` },
  { key: 'time', label: 'Time per completed task', unit: 's', better: 'lower', fmt: v => `${v.toFixed(1)} s` },
  { key: 'mistakes', label: 'Mistakes per task', unit: '', better: 'lower', fmt: v => v.toFixed(1) },
  { key: 'hesitation', label: 'Hesitation per screen', unit: 's', better: 'lower', fmt: v => `${v.toFixed(1)} s` },
  { key: 'helps', label: 'Help opened per task', unit: '', better: 'lower', fmt: v => v.toFixed(2) },
  { key: 'seq', label: 'SEQ ease (1–7)', unit: '', better: 'higher', fmt: v => v.toFixed(1) },
  { key: 'sus', label: 'SUS usability (0–100)', unit: '', better: 'higher', fmt: v => v.toFixed(1) },
  { key: 'tlx', label: 'NASA-TLX workload (0–100)', unit: '', better: 'lower', fmt: v => v.toFixed(1) },
]

export function participantMetrics(data) {
  const out = {} // pid → { A: {...}, B: {...} }
  const first = data.tasks.filter(t => Number(t.attempt) === 1)
  for (const pid of new Set(data.tasks.map(t => t.participantId))) {
    out[pid] = {}
    for (const v of ['A', 'B']) {
      const rows = first.filter(t => t.participantId === pid && t.profile === v)
      if (!rows.length) continue
      const done = rows.filter(t => t.completed === 'yes')
      const num = (r, k) => Number(r[k])
      const latest = list => list.filter(r => r.participantId === pid && r.profile === v).sort((x, y) => x.timestamp - y.timestamp).at(-1)
      out[pid][v] = {
        completion: (100 * done.length) / rows.length,
        time: done.length ? mean(done.map(r => num(r, 'durationMs') / 1000)) : NaN,
        mistakes: mean(rows.map(r => num(r, 'misTaps') + num(r, 'repeatedTaps') + num(r, 'backs') + num(r, 'errors'))),
        hesitation: mean(rows.filter(r => r.hesitationMs !== '' && r.hesitationMs != null).map(r => num(r, 'hesitationMs') / 1000)),
        helps: mean(rows.map(r => num(r, 'helps') || 0)),
        seq: mean(rows.filter(r => r.seq !== '' && r.seq != null).map(r => num(r, 'seq'))),
        sus: latest(data.sus)?.score ?? NaN,
        tlx: latest(data.tlx)?.rawTlx ?? NaN,
        taskSet: rows[0].taskSet,
      }
    }
  }
  return out
}

// A vs B summary for each metric: means over participants plus the paired Wilcoxon test.
export function compare(pm) {
  return METRICS.map(m => {
    const allA = Object.values(pm).map(p => p.A?.[m.key]).filter(Number.isFinite)
    const allB = Object.values(pm).map(p => p.B?.[m.key]).filter(Number.isFinite)
    const pairs = Object.values(pm).filter(p => Number.isFinite(p.A?.[m.key]) && Number.isFinite(p.B?.[m.key]))
    const a = pairs.map(p => p.A[m.key]), b = pairs.map(p => p.B[m.key])
    const meanA = mean(allA), meanB = mean(allB)
    const improved = m.better === 'lower' ? meanB < meanA : meanB > meanA
    const change = meanA ? ((meanB - meanA) / Math.abs(meanA)) * 100 : NaN
    return { ...m, meanA, meanB, sdA: sd(allA), sdB: sd(allB), pairs: pairs.length, test: wilcoxon(a, b), improved, change }
  })
}

// Per-task completion and time, A vs B.
export function perTask(data) {
  return ['T1', 'T2', 'T3', 'T4'].map(id => {
    const row = { id }
    for (const v of ['A', 'B']) {
      const rows = data.tasks.filter(t => t.taskId === id && t.profile === v && Number(t.attempt) === 1)
      const done = rows.filter(t => t.completed === 'yes')
      row[v] = { n: rows.length, completion: rows.length ? (100 * done.length) / rows.length : NaN, time: mean(done.map(t => Number(t.durationMs) / 1000)) }
    }
    return row
  })
}

// B − A differences per older-adult category (a participant can be in several categories).
export const CATEGORY_NAMES = { cognitive: 'Memory & navigation', dexterity: 'Hand steadiness', vision: 'Eyesight', privacy: 'Privacy-concerned', novice: 'New to apps', experienced: 'Experienced (no flags)' }
export function byCategory(data, pm) {
  const cats = {}
  for (const [pid, p] of Object.entries(pm)) {
    if (!p.A || !p.B) continue
    const info = data.participants[pid] ?? {}
    const list = info.categories ? info.categories.split(';').filter(Boolean) : ['experienced']
    for (const c of list) (cats[c] ??= []).push(p)
  }
  const keys = ['time', 'mistakes', 'hesitation', 'tlx', 'sus']
  return Object.entries(cats).map(([c, ps]) => ({
    category: c, name: CATEGORY_NAMES[c] ?? c, n: ps.length,
    diff: Object.fromEntries(keys.map(k => [k, mean(ps.map(p => p.B[k] - p.A[k]).filter(Number.isFinite))])),
  })).sort((x, y) => y.n - x.n)
}

// Adaptations in Version B: what was offered or applied, and what participants kept.
export function adaptationStats(events) {
  const ev = events.filter(e => e.profile === 'B')
  const count = (type, rule) => ev.filter(e => e.eventType === type && (!rule || e.targetId === rule)).length
  const rules = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'].map(r => ({
    rule: r,
    shown: r === 'R2' || r === 'R5' ? count('hint_shown', r) : count('adaptation_applied', r) + count('adaptation_offered', r),
    undone: count('adaptation_undone', r), accepted: count('adaptation_accepted', r), declined: count('adaptation_declined', r), muted: count('adaptation_muted', r),
  }))
  const applied = count('adaptation_applied', 'R1'), undone = count('adaptation_undone', 'R1')
  const offered = count('adaptation_offered'), accepted = count('adaptation_accepted')
  const decisions = applied + offered
  const kept = applied - undone + accepted
  const wouldA = events.filter(e => e.profile === 'A' && e.eventType === 'adaptation_would_apply').length
  return { rules, decisions, kept, keptPct: decisions ? (100 * kept) / decisions : NaN, wouldA, muted: count('adaptation_muted'),
    assisted: count('assisted_tap'), filtered: count('filtered_tap'), voice: count('voice_search'), readAloud: count('tts_used') }
}

export function demographics(data, pids) {
  const ps = pids.map(id => data.participants[id] ?? {})
  const ages = ps.map(p => Number(p.age)).filter(n => n > 0)
  const tally = key => ps.reduce((m, p) => { const v = p[key] || 'not recorded'; m[v] = (m[v] ?? 0) + 1; return m }, {})
  const cats = {}
  ps.forEach(p => (p.categories ? p.categories.split(';') : ['experienced']).filter(Boolean).forEach(c => { cats[c] = (cats[c] ?? 0) + 1 }))
  return { n: pids.length, ageMean: mean(ages), ageMin: Math.min(...ages), ageMax: Math.max(...ages), gender: tally('gender'),
    smartphone: tally('smartphoneUse'), rideHailing: tally('rideHailingUse'), categories: cats }
}

// ── SVG grouped bar chart (A grey, B green), works in print and in the browser
export function barChart(title, a, b, fmt, { width = 300, height = 190 } = {}) {
  const max = Math.max(a || 0, b || 0) * 1.2 || 1
  const base = height - 34, h = v => (Number.isFinite(v) ? ((base - 30) * v) / max : 0)
  const bar = (x, v, fill, label) => `
    <rect x="${x}" y="${base - h(v)}" width="70" height="${h(v)}" rx="4" fill="${fill}"/>
    <text x="${x + 35}" y="${base - h(v) - 6}" text-anchor="middle" font-size="12" font-weight="700">${Number.isFinite(v) ? fmt(v) : '–'}</text>
    <text x="${x + 35}" y="${base + 16}" text-anchor="middle" font-size="11">${label}</text>`
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${title}" font-family="Calibri, Segoe UI, sans-serif">
    <text x="${width / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700">${title}</text>
    <line x1="30" x2="${width - 30}" y1="${base}" y2="${base}" stroke="#999"/>
    ${bar(width / 2 - 85, a, '#9aa0a6', 'A Standard')}${bar(width / 2 + 15, b, '#0b7a4a', 'B Adaptive')}
  </svg>`
}

// ── Plain-language interpretation that follows the data (never hard-coded conclusions)
export function pText(p) { return p < 0.001 ? 'p < .001' : `p = ${p.toFixed(3).replace(/^0/, '')}` }
export function describe(c) {
  if (!Number.isFinite(c.meanA) || !Number.isFinite(c.meanB)) return `${c.label}: not enough data to compare.`
  const dir = c.better === 'lower' ? (c.meanB < c.meanA ? 'lower' : c.meanB > c.meanA ? 'higher' : 'the same') : (c.meanB > c.meanA ? 'higher' : c.meanB < c.meanA ? 'lower' : 'the same')
  const sig = c.pairs < 2 ? 'too few paired participants to test' : c.test.p < 0.05 ? `statistically significant (Wilcoxon, ${pText(c.test.p)}, n = ${c.pairs})` : `not statistically significant (Wilcoxon, ${pText(c.test.p)}, n = ${c.pairs})`
  const pct = Number.isFinite(c.change) && dir !== 'the same' ? ` (${Math.abs(c.change).toFixed(0)}% ${c.meanB > c.meanA ? 'higher' : 'lower'})` : ''
  return `${c.label} was ${dir} with Version B (${c.fmt(c.meanB)}) than with Version A (${c.fmt(c.meanA)})${pct}; the difference was ${sig}.`
}

export function hypotheses(cmp, adapt) {
  const get = k => cmp.find(c => c.key === k)
  const verdict = (...cs) => {
    const usable = cs.filter(c => c && Number.isFinite(c.meanA) && Number.isFinite(c.meanB))
    if (!usable.length) return 'Not tested (no data)'
    const ok = usable.every(c => c.improved), sig = usable.some(c => c.improved && c.pairs >= 2 && c.test.p < 0.05)
    return ok ? (sig ? 'Supported' : 'Supported in direction, not significant') : usable.some(c => c.improved) ? 'Partly supported' : 'Not supported'
  }
  return [
    { id: 'H1', text: 'Version B: more tasks completed', result: verdict(get('completion')) },
    { id: 'H2', text: 'Version B: faster, with less hesitation', result: verdict(get('time'), get('hesitation')) },
    { id: 'H3', text: 'Version B: fewer mistakes', result: verdict(get('mistakes')) },
    { id: 'H4', text: 'Version B: lower cognitive load (TLX), easier (SEQ) and more usable (SUS)', result: verdict(get('tlx'), get('seq'), get('sus')) },
    { id: 'H5', text: 'Most automatic adaptations are kept', result: !Number.isFinite(adapt.keptPct) ? 'Not tested (no adaptations happened)' : adapt.keptPct >= 50 ? 'Supported' : 'Not supported' },
  ]
}
