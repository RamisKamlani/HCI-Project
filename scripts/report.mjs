// Results report generator.
// Usage: node scripts/report.mjs <folder-or-json-files...> [--out report]
//   • Put each phone's researcher-panel export ("All (JSON)") in the folder.
//   • Optional: preferences.csv in the same folder (participantId,preferred,comment) from the paper notes.
// Output: <out>/results.html and <out>/results.pdf (PDF via headless Edge/Chrome when available).
// Every number in the report is computed from the exports; nothing is invented. Exports marked "fixture"
// (tests only) are watermarked TEST DATA.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  mergeExports, parseCsv, participantMetrics, compare, perTask, byCategory, adaptationStats, demographics,
  barChart, describe, hypotheses, pText, mean, CATEGORY_NAMES,
} from './report-lib.mjs'

const args = process.argv.slice(2)
const outDir = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : 'report')
const inputs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out')
if (!inputs.length) { console.log('Usage: node scripts/report.mjs data [--out report]'); process.exit(1) }

const files = inputs.flatMap(p => statSync(p).isDirectory() ? readdirSync(p).map(f => join(p, f)) : [p])
const jsons = files.filter(f => f.endsWith('.json')).map(f => ({ file: basename(f), ...JSON.parse(readFileSync(f, 'utf8')) }))
if (!jsons.length) { console.log('No .json exports found. In the researcher panel use Data → "All (JSON)".'); process.exit(1) }
const prefFile = files.find(f => basename(f).toLowerCase() === 'preferences.csv')
const prefs = prefFile ? parseCsv(readFileSync(prefFile, 'utf8')) : []
const isTest = jsons.some(j => j.fixture)

const data = mergeExports(jsons)
const pm = participantMetrics(data)
const paired = Object.keys(pm).filter(id => pm[id].A && pm[id].B)
const pids = Object.keys(pm)
const cmp = compare(pm)
const tasks = perTask(data)
const cats = byCategory(data, pm)
const adapt = adaptationStats(data.events)
const demo = demographics(data, pids)
const hyp = hypotheses(cmp, adapt)
const pilot = paired.length < 8

// Which version each participant used first (from task_start events)
const firstVersion = pid => {
  const starts = data.events.filter(e => e.participantId === pid && e.eventType === 'task_start')
  return starts.length ? starts.reduce((a, b) => (a.timestamp < b.timestamp ? a : b)).profile : '–'
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '–')
const f0 = v => (Number.isFinite(v) ? v.toFixed(0) : '–')
const tally = o => Object.entries(o).map(([k, v]) => `${esc(CATEGORY_NAMES[k] ?? k)}: ${v}`).join(' · ') || '–'
const dates = data.events.map(e => e.timestamp).filter(Boolean)
const span = dates.length ? `${new Date(Math.min(...dates)).toLocaleDateString('en-GB')} – ${new Date(Math.max(...dates)).toLocaleDateString('en-GB')}` : '–'

// Preferences (paper notes)
const prefCount = prefs.reduce((m, p) => { const v = (p.preferred || '').trim().toUpperCase(); if (v) m[v] = (m[v] ?? 0) + 1; return m }, {})
const quotes = prefs.filter(p => p.comment).slice(0, 8)

// Discussion helpers
const best = cats.filter(c => c.n > 0 && Number.isFinite(c.diff.tlx)).sort((a, b) => a.diff.tlx - b.diff.tlx)[0]
const supported = hyp.filter(h => h.result.startsWith('Supported')).length
const tested = hyp.filter(h => !h.result.startsWith('Not tested')).length

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Experiment Results – RideKHI</title>
<style>
  @page { size: A4; margin: 20mm 18mm; @bottom-center { content: counter(page); font: 9pt Calibri, sans-serif; color: #666; } }
  body { font-family: Cambria, Georgia, serif; font-size: 10.5pt; line-height: 1.45; color: #111; margin: 0; }
  h1, h2, h3 { font-family: Calibri, 'Segoe UI', sans-serif; color: #0b3d2c; }
  h1 { font-size: 22pt; margin: 0 0 4pt; } h2 { font-size: 14pt; border-bottom: 1.2pt solid #0b3d2c; padding-bottom: 3pt; margin: 18pt 0 6pt; break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 10pt 0 4pt; break-after: avoid; }
  p { margin: 0 0 6pt; text-align: justify; } ul, ol { margin: 0 0 6pt; padding-left: 16pt; }
  table { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; font-size: 9.5pt; break-inside: avoid; }
  caption { caption-side: top; text-align: left; font: 700 9.5pt Calibri, sans-serif; color: #333; margin-bottom: 3pt; }
  th, td { padding: 3pt 6pt; text-align: left; vertical-align: top; }
  thead th { border-top: 1.2pt solid #111; border-bottom: .7pt solid #111; font-family: Calibri, sans-serif; }
  tbody tr:last-child td { border-bottom: 1.2pt solid #111; } tbody tr:nth-child(even) td { background: #f4f7f5; }
  td.num, th.num { text-align: right; } .good { color: #0b6b3f; font-weight: 700; } .bad { color: #a00000; }
  .meta { color: #444; font-size: 10pt; margin-bottom: 10pt; }
  .charts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8pt 14pt; break-inside: avoid; margin: 6pt 0 10pt; }
  .note { border-left: 3pt solid #0b3d2c; background: #f4f7f5; padding: 6pt 9pt; margin: 6pt 0 10pt; break-inside: avoid; }
  .warn { border-left-color: #b38600; background: #fff7d6; }
  blockquote { margin: 4pt 0 4pt 12pt; font-style: italic; color: #333; }
  .watermark { position: fixed; top: 40%; left: 0; right: 0; text-align: center; font: 700 44pt Calibri, sans-serif; color: rgba(200,0,0,.18); transform: rotate(-25deg); z-index: 9; }
</style></head><body>
${isTest ? '<div class="watermark">TEST DATA – NOT REAL RESULTS</div>' : ''}

<h1>Experiment Results</h1>
<p class="meta"><strong>An Adaptive Ride-Hailing Interface for Different Categories of Older Adults</strong><br>
Ramis Kamlani (29071) · Agha Mohsin Hussain (29070) · Ammar Danish Shaikh (28304) · Instructor: Ms. Afshan Ejaz · IBA Karachi<br>
Sessions: ${span} · Participants: ${pids.length} (${paired.length} used both versions)${pilot ? ' · <strong>Pilot study</strong>' : ''}</p>

<h2>1. Experiment Title and Objective</h2>
<p><strong>Title:</strong> Evaluating an Adaptive User Interface for Older Adults in a Ride-Hailing App, compared with a Standard Interface.</p>
<p><strong>Objective:</strong> to test whether a ride-hailing interface built on the seven adaptive-UI strategies of Othman, Mohamad Ali and Lee (2026) helps older adults (60+) complete everyday booking tasks more successfully and with less cognitive load than a standard modern interface, and whether the benefit differs between categories of older adults.</p>
<ul>
  <li><strong>RQ1:</strong> Does the Adaptive version (B) improve performance and reduce cognitive load compared with the Standard version (A)?</li>
  <li><strong>RQ2:</strong> Does the benefit differ between categories of older adults (memory, hand steadiness, eyesight, privacy, new to apps)?</li>
  <li><strong>RQ3:</strong> Do older adults keep or reject the automatic adaptations?</li>
</ul>

<h2>2. Experimental Methodology</h2>
<p><strong>Design.</strong> Within-subjects: each participant used both versions of our app <em>RideKHI</em>, a simulated Karachi ride-hailing app.</p>
<ul>
  <li><strong>Version A (Standard)</strong> is a conventional modern design.</li>
  <li><strong>Version B (Adaptive)</strong> configures itself from a five-question screener of the participant's difficulties. It then adapts during use, with bigger buttons and touch help after near-miss taps, hints when the user hesitates, and an offer of step-by-step mode when they go back repeatedly. It also offers layers, step-by-step mode, read-aloud, voice search and trust features, and explains every change.</li>
  <li><strong>Counterbalancing:</strong> half of the participants started with each version, and the two versions used two matched task sets.</li>
</ul>
<p><strong>Procedure</strong> (about 50 minutes per participant):</p>
<ol>
  <li>Informed consent.</li>
  <li>Demographics, and the in-app category screener with a choice of English or Urdu.</li>
  <li>For each version:
    <ul>
      <li>a practice ride;</li>
      <li>four tasks (T1 book a ride, T2 change the destination, T3 cancel after a driver is assigned, T4 book for tomorrow and share with family), each followed by the Single Ease Question;</li>
      <li>then the SUS and NASA-TLX questionnaires.</li>
    </ul>
  </li>
  <li>Three preference questions at the end.</li>
</ol>
<p>The moderator gave no help during tasks, and a task was marked failed after 5 minutes.</p>
<p><strong>Tools and techniques:</strong></p>
<ul>
  <li><strong>Apparatus:</strong> an Android smartphone running the app as an installed web app.</li>
  <li><strong>Automatic logging:</strong> the app logged every touch, screen change, error and adaptation, with timestamps.</li>
  <li><strong>Questionnaires in the app:</strong> SEQ (1–7), SUS (0–100) and NASA-TLX (raw, 0–100).</li>
  <li><strong>Analysis:</strong> descriptive statistics and the Wilcoxon signed-rank test (paired, two-sided, α = .05), computed by our report script from the exported data.</li>
</ul>

<h2>3. Data Collection</h2>
<p>${pids.length} older adults took part${demo.ageMin > 0 ? ` (age ${demo.ageMin}–${demo.ageMax}, mean ${f1(demo.ageMean)})` : ''}. ${paired.length} completed both versions and are included in the paired comparisons.${pilot ? ' Because fewer than eight participants completed both versions, this is reported as a <strong>pilot study</strong>.' : ''}</p>
<table><caption>Table 1. Participants</caption>
<thead><tr><th>Code</th><th>Age</th><th>Gender</th><th>Smartphone use</th><th>Categories (screener)</th><th>First version</th></tr></thead><tbody>
${pids.map(id => { const p = data.participants[id] ?? {}; return `<tr><td>${esc(id)}</td><td>${esc(p.age || '–')}</td><td>${esc(p.gender || '–')}</td><td>${esc(p.smartphoneUse || '–')}</td><td>${esc((p.categories || 'experienced').split(';').map(c => CATEGORY_NAMES[c] ?? c).join(', '))}</td><td>${firstVersion(id)}</td></tr>` }).join('')}
</tbody></table>
<table><caption>Table 2. Data collected</caption><tbody>
<tr><td>Task attempts logged</td><td class="num">${data.tasks.length}</td></tr>
<tr><td>Interaction events logged (touches, screens, errors, adaptations…)</td><td class="num">${data.events.length}</td></tr>
<tr><td>SUS questionnaires</td><td class="num">${data.sus.length}</td></tr>
<tr><td>NASA-TLX questionnaires</td><td class="num">${data.tlx.length}</td></tr>
<tr><td>Preference interviews (paper notes)</td><td class="num">${prefs.length}</td></tr>
<tr><td>Category mix</td><td>${tally(demo.categories)}</td></tr>
<tr><td>Smartphone use</td><td>${tally(demo.smartphone)}</td></tr>
</tbody></table>

<h2>4. Results and Observations</h2>
<h3>4.1 Standard (A) vs Adaptive (B)</h3>
<table><caption>Table 3. Mean per participant (first attempt of each task). The test is Wilcoxon signed-rank on paired participants.</caption>
<thead><tr><th>Measure</th><th class="num">A Standard</th><th class="num">B Adaptive</th><th class="num">Change</th><th class="num">n pairs</th><th class="num">p</th></tr></thead><tbody>
${cmp.map(c => `<tr><td>${c.label}${c.better === 'lower' ? ' <small>(lower = better)</small>' : ''}</td><td class="num">${Number.isFinite(c.meanA) ? c.fmt(c.meanA) : '–'}</td><td class="num">${Number.isFinite(c.meanB) ? c.fmt(c.meanB) : '–'}</td><td class="num ${c.meanA === c.meanB || !Number.isFinite(c.change) ? '' : c.improved ? 'good' : 'bad'}">${Number.isFinite(c.change) ? `${c.change > 0 ? '+' : ''}${c.change.toFixed(0)}%` : '–'}</td><td class="num">${c.pairs}</td><td class="num">${c.pairs >= 2 ? pText(c.test.p).replace('p = ', '').replace('p < ', '<') : '–'}</td></tr>`).join('')}
</tbody></table>
<div class="charts">
${cmp.filter(c => Number.isFinite(c.meanA) || Number.isFinite(c.meanB)).map(c => barChart(c.label, c.meanA, c.meanB, c.fmt)).join('\n')}
</div>
<p style="text-align:center"><small>Figure 1. Mean values per version (grey = Standard, green = Adaptive).</small></p>

<h3>4.2 Results per task</h3>
<table><caption>Table 4. Completion and time for each task</caption>
<thead><tr><th>Task</th><th class="num">A completed</th><th class="num">B completed</th><th class="num">A time</th><th class="num">B time</th></tr></thead><tbody>
${tasks.map(t => `<tr><td>${t.id} – ${{ T1: 'Book a ride', T2: 'Change destination', T3: 'Cancel ride', T4: 'Book for tomorrow + share' }[t.id]}</td><td class="num">${f0(t.A.completion)}% <small>(n=${t.A.n})</small></td><td class="num">${f0(t.B.completion)}% <small>(n=${t.B.n})</small></td><td class="num">${f1(t.A.time)} s</td><td class="num">${f1(t.B.time)} s</td></tr>`).join('')}
</tbody></table>

<h3>4.3 Results by category of older adult</h3>
<table><caption>Table 5. Average change from A to B within each category (negative = B lower). Descriptive only.</caption>
<thead><tr><th>Category</th><th class="num">n</th><th class="num">Δ time (s)</th><th class="num">Δ mistakes</th><th class="num">Δ hesitation (s)</th><th class="num">Δ TLX</th><th class="num">Δ SUS</th></tr></thead><tbody>
${cats.map(c => `<tr><td>${esc(c.name)}</td><td class="num">${c.n}</td><td class="num">${f1(c.diff.time)}</td><td class="num">${f1(c.diff.mistakes)}</td><td class="num">${f1(c.diff.hesitation)}</td><td class="num">${f1(c.diff.tlx)}</td><td class="num">${f1(c.diff.sus)}</td></tr>`).join('') || '<tr><td colspan="7">No participant completed both versions yet.</td></tr>'}
</tbody></table>

<h3>4.4 Automatic adaptations (Version B)</h3>
<table><caption>Table 6. How often each adaptation rule fired and how participants responded</caption>
<thead><tr><th>Rule</th><th class="num">Shown</th><th class="num">Accepted</th><th class="num">Undone / declined</th><th class="num">"Don't do again"</th></tr></thead><tbody>
${adapt.rules.map(r => `<tr><td>${{ R1: 'R1 Bigger buttons + touch help (near misses)', R2: 'R2 Hint when hesitating', R3: 'R3 Offer step-by-step mode', R4: 'R4 Explain repeated error', R5: 'R5 Help after repeated taps', R6: 'R6 Offer more options' }[r.rule]}</td><td class="num">${r.shown}</td><td class="num">${r.accepted || (r.rule === 'R1' ? r.shown - r.undone : '–')}</td><td class="num">${r.undone + r.declined}</td><td class="num">${r.muted}</td></tr>`).join('')}
</tbody></table>
<p>Adaptations that were applied or offered and then kept: <strong>${Number.isFinite(adapt.keptPct) ? `${adapt.kept} of ${adapt.decisions} (${adapt.keptPct.toFixed(0)}%)` : 'none occurred'}</strong>.</p>
<p>Other activity in Version B: touch help pressed a button after a near miss ${adapt.assisted} times; ${adapt.filtered} accidental double taps were ignored; read-aloud was used ${adapt.readAloud} times; voice search was used ${adapt.voice} times. In Version A, the same rules would have stepped in <strong>${adapt.wouldA}</strong> times, but A never changes.</p>

${prefs.length ? `<h3>4.5 Preference</h3>
<p>${Object.entries(prefCount).map(([k, v]) => `${v} preferred ${k === 'A' ? 'the Standard version (A)' : k === 'B' ? 'the Adaptive version (B)' : esc(k)}`).join(', ')} (out of ${prefs.length}).</p>
${quotes.map(q => `<blockquote>"${esc(q.comment)}" – ${esc(q.participantId)}</blockquote>`).join('')}` : ''}

<h2>5. Analysis and Discussion</h2>
<h3>5.1 Performance and cognitive load (RQ1)</h3>
<ul>${cmp.map(c => `<li>${esc(describe(c))}</li>`).join('')}</ul>
<p>Taken together, ${cmp.filter(c => c.improved).length} of ${cmp.filter(c => Number.isFinite(c.meanA) && Number.isFinite(c.meanB)).length} measures favoured the Adaptive version, and ${cmp.filter(c => c.improved && c.pairs >= 2 && c.test.p < 0.05).length} of these differences were statistically significant. Version B needs fewer screens by design, so part of any time saving is expected. The hesitation and NASA-TLX results show whether the task was also easier to <em>think through</em>.</p>
<h3>5.2 Categories of older adults (RQ2)</h3>
<p>${best ? `The largest reduction in workload (NASA-TLX) was in the <strong>${esc(best.name)}</strong> group (average change ${f1(best.diff.tlx)} points, n = ${best.n}).` : 'There was not enough data to compare categories.'} With only a few participants per category, these differences are observations rather than statistical findings, but they show where the adaptive design seems to help most.</p>
<h3>5.3 Response to adaptations (RQ3)</h3>
<p>${Number.isFinite(adapt.keptPct) ? `Participants kept ${adapt.keptPct.toFixed(0)}% of the adaptations that changed the interface or were offered to them. ${adapt.keptPct >= 50 ? 'This suggests the transparent "we changed this because…" approach was generally accepted.' : 'Many adaptations were undone or declined, which suggests some changes felt intrusive and the rules should be tuned.'}` : 'No interface-changing adaptations occurred during the tasks.'}</p>
<h3>5.4 Limitations</h3>
<ul>
  <li>Small${pilot ? ' (pilot)' : ''} convenience sample of ${paired.length} paired participants; the results are indicative, not generalisable.</li>
  <li>Simulated app; sessions with a moderator present.</li>
  <li>The Urdu SUS and NASA-TLX were our own translations.</li>
  <li>Some participants belonged to several categories.</li>
</ul>

<h2>6. Conclusion</h2>
<table><caption>Table 7. Hypotheses</caption>
<thead><tr><th style="width:8%">ID</th><th>Hypothesis</th><th>Result</th></tr></thead><tbody>
${hyp.map(h => `<tr><td>${h.id}</td><td>${h.text}</td><td class="${h.result.startsWith('Supported') ? 'good' : h.result.startsWith('Not supported') ? 'bad' : ''}">${h.result}</td></tr>`).join('')}
</tbody></table>
<p>${supported} of ${tested} testable hypotheses were supported (at least in direction). ${supported >= Math.ceil(tested / 2)
  ? 'Overall, the Adaptive version made the ride-booking tasks easier for the older adults in this study, supporting the strategies of Othman et al. (2026).'
  : 'Overall, the Adaptive version did not clearly outperform the Standard version in this study, so the adaptive strategies need refinement or a larger test.'}
The experiment met its objective of comparing the two interfaces on performance, cognitive load and acceptance of adaptations${pilot ? ', at pilot scale; a larger sample is needed to confirm the results' : ''}.</p>

<h2>References</h2>
<ol style="font-size:9.5pt">
  <li>Othman, S., Mohamad Ali, N., &amp; Lee, H. (2026). Toward adaptive user interface design strategies for older adults: A thematic analysis. <em>IEEE Access, 14</em>, 43472–43490.</li>
  <li>Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In <em>Usability Evaluation in Industry</em> (pp. 189–194). Taylor &amp; Francis.</li>
  <li>Hart, S. G., &amp; Staveland, L. E. (1988). Development of NASA-TLX. In <em>Human Mental Workload</em> (pp. 139–183). North-Holland.</li>
  <li>Sauro, J., &amp; Dumas, J. S. (2009). Comparison of three one-question, post-task usability questionnaires. <em>CHI '09</em>, 1599–1608.</li>
</ol>
</body></html>`

mkdirSync(outDir, { recursive: true })
const htmlPath = join(outDir, 'results.html')
writeFileSync(htmlPath, html)
console.log(`Report: ${htmlPath}`)
console.log(`Participants: ${pids.length} (${paired.length} paired)${pilot ? ' – pilot' : ''}; task attempts: ${data.tasks.length}; events: ${data.events.length}${isTest ? '  [TEST DATA]' : ''}`)

// PDF via headless Edge or Chrome (Windows paths; skipped if neither is installed)
const browsers = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe']
const browser = browsers.find(existsSync)
if (browser) {
  const pdfPath = join(outDir, 'results.pdf')
  try {
    if (existsSync(pdfPath)) unlinkSync(pdfPath) // so an old PDF is never mistaken for the new one
    execFileSync(browser, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, `file:///${htmlPath.replace(/\\/g, '/')}`], { stdio: 'ignore', timeout: 60_000 })
    // Edge's launcher can return before printing finishes: wait for the file (up to 30 s)
    for (let i = 0; i < 60 && !existsSync(pdfPath); i++) execFileSync(process.execPath, ['-e', 'setTimeout(() => {}, 500)'])
    console.log(existsSync(pdfPath) ? `PDF:    ${pdfPath}` : 'PDF not created yet; open results.html in a browser and print to PDF.')
  } catch { console.log('PDF could not be created; open results.html in a browser and print to PDF.') }
} else console.log('No Edge/Chrome found; open results.html in a browser and print to PDF.')
