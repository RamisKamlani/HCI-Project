// Researcher-only UI. Everything here carries data-researcher so interaction logging ignores it.
import { useState } from 'react'
import { SUS_ITEMS, SUS_ITEMS_UR, TLX_ITEMS, clearAll, readTlx, type ExportKind, getParticipant, readLog, readSus, saveParticipant, summarize, type Participant, type Session } from './logger'
import { TASK_SETS, type TaskId, type TaskSet } from './tasks'
import { Icon, type IconName, type Profile } from './ui'
import { tr, type Lang, type StrKey } from './i18n'
import type { Answers, Category, Score } from './prefs'

interface PanelProps {
  session: Session
  onPatch: (p: Partial<Session>) => void
  onStart: (id: TaskId) => void
  onFail: () => void
  onSimulateArrival: () => void
  onCleared: () => void
  onExport: (kind: ExportKind) => void
  onSus: () => void
  onTlx: () => void
  onScreener: () => void
  onResetPrefs: () => void
  onClose: () => void
}

export function ResearcherPanel({ session, onPatch, onStart, onFail, onSimulateArrival, onCleared, onExport, onSus, onTlx, onScreener, onResetPrefs, onClose }: PanelProps) {
  const [pid, setPid] = useState(session.participantId)
  const running = session.task
  const rows = summarize(readLog()).filter(r => r.participantId === session.participantId)
  const susDone = readSus().filter(r => r.participantId === session.participantId)
  const tlxDone = readTlx().filter(r => r.participantId === session.participantId)
  // Live feed of what the adaptation engine did for this participant (B) or would have done (A)
  const ADAPT = ['adaptation_applied', 'adaptation_offered', 'adaptation_accepted', 'adaptation_declined', 'adaptation_undone', 'adaptation_muted', 'adaptation_would_apply', 'hint_shown', 'assisted_tap', 'filtered_tap']
  const adaptFeed = readLog().filter(e => e.participantId === session.participantId && ADAPT.includes(e.eventType)).slice(-8).reverse()
  const tasks = TASK_SETS[session.taskSet]
  const status = (id: TaskId) => {
    const r = rows.filter(r => r.taskId === id && r.taskSet === session.taskSet).at(-1)
    return r ? (r.completed === 'yes' ? '✓ done' : '✗ failed') : ''
  }

  return (
    <div className="rp" data-researcher>
      <div className="rp-head">
        <h1>Researcher panel</h1>
        <button onClick={onClose}>Close</button>
      </div>

      <section>
        <h2>Session</h2>
        <label>Participant ID
          <span className="rp-inline">
            <input value={pid} onChange={e => setPid(e.target.value.toUpperCase())} placeholder="P01" disabled={!!running} />
            <button disabled={!!running || !pid.trim() || pid.trim() === session.participantId}
              onClick={() => onPatch({ participantId: pid.trim() })}>Set</button>
          </span>
        </label>
        <fieldset disabled={!!running}>
          <legend>Profile (locked for the session)</legend>
          {(['A', 'B'] as Profile[]).map(p => (
            <label key={p} className="rp-radio">
              <input type="radio" checked={session.profile === p} onChange={() => onPatch({ profile: p })} />
              {p === 'A' ? 'A – Standard' : 'B – Adaptive'}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={!!running}>
          <legend>Language (same in both versions)</legend>
          {([['en', 'English'], ['ur', 'اردو Urdu']] as [Lang, string][]).map(([l, name]) => (
            <label key={l} className="rp-radio">
              <input type="radio" checked={session.lang === l} onChange={() => onPatch({ lang: l })} /> {name}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={!!running}>
          <legend>Task set</legend>
          {([1, 2] as TaskSet[]).map(n => (
            <label key={n} className="rp-radio">
              <input type="radio" checked={session.taskSet === n} onChange={() => onPatch({ taskSet: n })} /> Set {n}
            </label>
          ))}
        </fieldset>
      </section>

      {session.participantId && (
        <Demographics key={session.participantId} id={session.participantId} running={!!running}
          onScreener={onScreener} onResetPrefs={onResetPrefs} />
      )}

      <section>
        <h2>Tasks</h2>
        {!session.participantId && <p className="rp-warn">Set a participant ID first.</p>}
        {running ? (
          <div className="rp-running">
            <p><strong>{running.id} running</strong> since {new Date(running.start).toLocaleTimeString()}</p>
            <button onClick={onClose}>Resume task</button>
            <button onClick={onSimulateArrival}>Simulate arrival</button>
            <button className="rp-danger" onClick={() => confirm(`Mark ${running.id} as failed / gave up?`) && onFail()}>Mark failed / gave up</button>
          </div>
        ) : (
          <ul className="rp-tasks">
            {tasks.map(t => (
              <li key={t.id}>
                <div><strong>{t.id}</strong> <em>{status(t.id)}</em><br /><small>{t.instruction}</small></div>
                <button disabled={!session.participantId} onClick={() => onStart(t.id)}>Start</button>
              </li>
            ))}
          </ul>
        )}
        {!running && session.participantId && (
          <button className="rp-sus" onClick={onSus}>
            SUS questionnaire – Profile {session.profile}
            {susDone.some(r => r.profile === session.profile) && ' (done)'}
          </button>
        )}
        {!running && session.participantId && (
          <button className="rp-sus" onClick={onTlx}>
            NASA-TLX cognitive load – Profile {session.profile}
            {tlxDone.some(r => r.profile === session.profile) && ' (done)'}
          </button>
        )}
      </section>

      <section>
        <h2>Summary – {session.participantId || '—'}</h2>
        {rows.length === 0 ? <p>No tasks recorded yet.</p> : (
          <div className="rp-table">
            <table>
              <thead><tr><th>Set</th><th>Task</th><th>#</th><th>Done</th><th>Time (s)</th><th>Taps</th><th>Mis</th><th>Rep</th><th>Back</th><th>Err</th><th>Hes (s)</th><th>Help</th><th>Adapt</th><th>SEQ</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.taskSet}</td><td>{r.taskId}</td><td>{r.attempt}</td><td>{r.completed}</td>
                    <td>{(r.durationMs / 1000).toFixed(1)}</td><td>{r.taps}</td><td>{r.misTaps}</td>
                    <td>{r.repeatedTaps}</td><td>{r.backs}</td><td>{r.errors}</td><td>{r.hesitationMs === '' ? '' : (r.hesitationMs / 1000).toFixed(1)}</td><td>{r.helps}</td><td>{r.profile === 'A' ? `(${r.wouldAdapt})` : r.adaptationsApplied}</td><td>{r.seq}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {susDone.map((r, i) => <p key={i}>SUS Profile {r.profile} (set {r.taskSet}): <strong>{r.score}</strong></p>)}
        {tlxDone.map((r, i) => <p key={'t' + i}>Raw TLX Profile {r.profile} (set {r.taskSet}): <strong>{r.rawTlx}</strong> <small>(0–100, higher = more workload)</small></p>)}
        <p className="rp-note"><small>Adapt = adaptations applied/accepted in B; in A, (n) = rules that would have fired (shadow mode).</small></p>
      </section>

      <section>
        <h2>Adaptation feed – {session.participantId || '—'}</h2>
        {adaptFeed.length === 0 ? <p>No adaptation events yet.</p> : (
          <ul className="rp-feed">
            {adaptFeed.map((e, i) => (
              <li key={i}><code>{new Date(e.timestamp).toLocaleTimeString()}</code> {e.taskId} · {e.profile} · <strong>{e.eventType.replace('adaptation_', '')}</strong> {e.targetId} <small>{e.detail.slice(0, 40)}</small></li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Data ({readLog().length} events, all participants)</h2>
        <div className="rp-export">
          <button onClick={() => onExport('events')}>Events CSV</button>
          <button onClick={() => onExport('tasks')}>Task summary CSV</button>
          <button onClick={() => onExport('sus')}>SUS CSV</button>
          <button onClick={() => onExport('tlx')}>TLX CSV</button>
          <button onClick={() => onExport('json')}>All (JSON)</button>
        </div>
        <button className="rp-danger" disabled={!!running}
          onClick={() => confirm('Delete ALL logged data for ALL participants? This cannot be undone.') && (clearAll(), onCleared())}>
          Clear all data
        </button>
      </section>
    </div>
  )
}

// Shown to the participant before each task. Identical styling in both profiles (fair comparison).
export function TaskIntro({ id, lang, instruction, onStart, onCancel }: { id: TaskId; lang: Lang; instruction: string; onStart: () => void; onCancel: () => void }) {
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label" lang={lang}>{tr(lang, 'intro.task', { n: id.slice(1) })}</p>
      <p className="rp-instruction" lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}>{instruction}</p>
      <button className="rp-start" onClick={onStart}>{tr(lang, 'intro.start')}</button>
      <button className="rp-link" onClick={onCancel}>Back to researcher panel</button>
    </div>
  )
}

const OPTIONS: [typeof DEMO_KEYS[number], string, string[]][] = [
  ['gender', 'Gender', ['Female', 'Male', 'Other', 'Prefer not to say']],
  ['smartphoneUse', 'Smartphone use', ['Daily', 'Few times a week', 'Rarely', 'Never']],
  ['rideHailingUse', 'Ride-hailing app use', ['Never', 'Tried once or twice', 'Monthly', 'Weekly or more']],
  ['glasses', 'Wears glasses for reading', ['Yes', 'No']],
]

const DEMO_KEYS = ['age', 'gender', 'smartphoneUse', 'rideHailingUse', 'glasses', 'notes'] as const

function Demographics({ id, running, onScreener, onResetPrefs }: { id: string; running: boolean; onScreener: () => void; onResetPrefs: () => void }) {
  const stored = getParticipant(id)
  const [p, setP] = useState(() => Object.fromEntries(DEMO_KEYS.map(k => [k, stored[k]])) as Pick<Participant, typeof DEMO_KEYS[number]>)
  const [saved, setSaved] = useState(JSON.stringify(p))
  const set = (k: typeof DEMO_KEYS[number], v: string) => setP({ ...p, [k]: v })
  const clean = saved === JSON.stringify(p)
  return (
    <section>
      <h2>Participant {id}</h2>
      <div className="rp-grid">
        <label>Age<input type="number" min={40} max={110} value={p.age} onChange={e => set('age', e.target.value)} /></label>
        {OPTIONS.map(([k, label, opts]) => (
          <label key={k}>{label}
            <select value={p[k]} onChange={e => set(k, e.target.value)}>
              <option value="">—</option>
              {opts.map(o => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
        <label className="rp-wide">Notes<input value={p.notes} onChange={e => set('notes', e.target.value)} placeholder="e.g. hand tremor, uses Careem weekly" /></label>
      </div>
      <button disabled={clean} onClick={() => { saveParticipant(id, p); setSaved(JSON.stringify(p)) }}>
        {clean ? 'Saved' : 'Save details'}
      </button>
      <div className="rp-screener">
        <h3>Older-adult category (Version B starts from this)</h3>
        {stored.screener
          ? <p><strong>{stored.categories ? stored.categories.split(';').join(', ') : 'none flagged'}</strong> · primary: <strong>{stored.primaryCategory}</strong><br /><small>{stored.screener}</small></p>
          : <p className="rp-warn">Not screened yet – run this before the first task.</p>}
        <div className="rp-export">
          <button disabled={running} onClick={onScreener}>{stored.screener ? 'Re-run screener' : 'Run category screener'}</button>
          <button disabled={running} onClick={() => confirm('Reset Version B settings to this category\'s recommended defaults?') && onResetPrefs()}>Reset B settings</button>
        </div>
      </div>
    </section>
  )
}

// Category screener (paper Table 1 / Fig. 1). Participant-facing, same styling in both versions, not logged.
const SCREENER: { cat: Category; icon: IconName; q: StrKey; answers: [StrKey, Score][] }[] = [
  { cat: 'vision', icon: 'eye', q: 'scr.q.vision', answers: [['scr.a.no', 0], ['scr.a.sometimes', 1], ['scr.a.yes', 2]] },
  { cat: 'dexterity', icon: 'hand', q: 'scr.q.dexterity', answers: [['scr.a.no', 0], ['scr.a.sometimes', 1], ['scr.a.yes', 2]] },
  { cat: 'cognitive', icon: 'help', q: 'scr.q.cognitive', answers: [['scr.a.no', 0], ['scr.a.sometimes', 1], ['scr.a.yes', 2]] },
  { cat: 'privacy', icon: 'lock', q: 'scr.q.privacy', answers: [['scr.a.no', 0], ['scr.a.sometimes', 1], ['scr.a.yes', 2]] },
  { cat: 'novice', icon: 'car', q: 'scr.q.novice', answers: [['scr.a.often', 0], ['scr.a.sometimes', 1], ['scr.a.never', 2]] },
]

export function Screener({ initialLang, onDone, onCancel }: { initialLang: Lang; onDone: (a: Answers, lang: Lang) => void; onCancel: () => void }) {
  const [lang, setLang] = useState<Lang | null>(null)
  const [scores, setScores] = useState<Score[]>([])
  const L = lang ?? initialLang
  const t = (k: StrKey, v?: Record<string, string | number>) => tr(L, k, v)
  const dir = L === 'ur' ? 'rtl' : 'ltr'

  if (!lang) return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-instruction">Choose your language<br /><span lang="ur" dir="rtl">اپنی زبان منتخب کریں</span></p>
      <div className="rp-scale five">
        <button onClick={() => setLang('en')}>English</button>
        <button lang="ur" onClick={() => setLang('ur')}>اردو</button>
      </div>
      <button className="rp-link" onClick={onCancel}>Cancel (researcher)</button>
    </div>
  )

  const i = scores.length
  if (i === SCREENER.length) return (
    <div className="rp rp-intro" data-researcher dir={dir} lang={L}>
      <p className="rp-instruction">{t('scr.done')}</p>
      <button className="rp-start" onClick={() => onDone(Object.fromEntries(SCREENER.map((q, k) => [q.cat, scores[k]])) as Answers, L)}>
        {t('scr.continue')}
      </button>
    </div>
  )

  const q = SCREENER[i]
  return (
    <div className="rp rp-intro" data-researcher dir={dir} lang={L}>
      {i === 0 && <p className="rp-sub">{t('scr.intro')}</p>}
      <p className="rp-label">{t('scr.progress', { n: i + 1, total: SCREENER.length })}</p>
      <div className="rp-qicon"><Icon name={q.icon} size={56} /></div>
      <p className="rp-instruction">{t(q.q)}</p>
      <div className="rp-scale five">
        {q.answers.map(([label, score]) => <button key={label} onClick={() => setScores([...scores, score])}>{t(label)}</button>)}
      </div>
      {i > 0 && <button className="rp-link" onClick={() => setScores(scores.slice(0, -1))}>{t('scr.back')}</button>}
    </div>
  )
}

// After every task (completed or failed): Single Ease Question, then hand back.
export function TaskDone({ lang, onSeq, onContinue }: { lang: Lang; onSeq: (v: number) => void; onContinue: () => void }) {
  const [answered, setAnswered] = useState(false)
  if (answered) return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-instruction" lang={lang}>{tr(lang, 'scr.done')}</p>
      <button className="rp-start" onClick={onContinue}>{tr(lang, 'scr.continue')}</button>
    </div>
  )
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label" lang={lang}>{tr(lang, 'seq.finished')}</p>
      <p className="rp-instruction" lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}>{tr(lang, 'seq.q')}</p>
      <div className="rp-scale seven">
        {[1, 2, 3, 4, 5, 6, 7].map(v => <button key={v} onClick={() => { onSeq(v); setAnswered(true) }}>{v}</button>)}
      </div>
      <div className="rp-anchors" lang={lang}><span>{tr(lang, 'seq.lo')}</span><span>{tr(lang, 'seq.hi')}</span></div>
      <button className="rp-link" onClick={() => setAnswered(true)}>Skip (researcher)</button>
    </div>
  )
}

const AGREE: StrKey[] = ['sus.a1', 'sus.a2', 'sus.a3', 'sus.a4', 'sus.a5']

// System Usability Scale, one statement per page.
export function SusForm({ lang, profile, onDone, onCancel }: { lang: Lang; profile: Profile; onDone: (answers: number[]) => void; onCancel: () => void }) {
  const [answers, setAnswers] = useState<number[]>([])
  const i = answers.length
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label" lang={lang}>{tr(lang, 'sus.header', { n: i + 1 })}</p>
      <p className="rp-instruction" lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}>{(lang === 'ur' ? SUS_ITEMS_UR : SUS_ITEMS)[i]}</p>
      <div className="rp-scale five">
        {AGREE.map((label, k) => (
          <button key={label} onClick={() => {
            const next = [...answers, k + 1]
            if (next.length === SUS_ITEMS.length) onDone(next)
            else setAnswers(next)
          }}>{tr(lang, label)}</button>
        ))}
      </div>
      {i > 0
        ? <button className="rp-link" onClick={() => setAnswers(answers.slice(0, -1))}>{tr(lang, 'sus.prev')}</button>
        : <button className="rp-link" onClick={onCancel}>Cancel (researcher) · Profile {profile}</button>}
    </div>
  )
}

// NASA-TLX (raw), one item per page, large 1–10 tap scale (two rows of five). Same styling in both versions.
export function TlxForm({ lang, profile, onDone, onCancel }: { lang: Lang; profile: Profile; onDone: (values: number[]) => void; onCancel: () => void }) {
  const [values, setValues] = useState<number[]>([])
  const i = values.length
  const item = TLX_ITEMS[i]
  const perf = item === 'performance'
  const dir = lang === 'ur' ? 'rtl' : 'ltr'
  return (
    <div className="rp rp-intro" data-researcher lang={lang} dir={dir}>
      <p className="rp-label">{tr(lang, 'tlx.header', { n: i + 1 })}</p>
      <p className="rp-instruction">{tr(lang, `tlx.${item}` as StrKey)}</p>
      <div className="rp-scale ten" dir="ltr">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => (
          <button key={v} onClick={() => {
            const next = [...values, v]
            if (next.length === TLX_ITEMS.length) onDone(next)
            else setValues(next)
          }}>{v}</button>
        ))}
      </div>
      <div className="rp-anchors" dir="ltr">
        <span>{tr(lang, perf ? 'tlx.perfLo' : 'tlx.lo')}</span><span>{tr(lang, perf ? 'tlx.perfHi' : 'tlx.hi')}</span>
      </div>
      {i > 0
        ? <button className="rp-link" onClick={() => setValues(values.slice(0, -1))}>{tr(lang, 'sus.prev')}</button>
        : <button className="rp-link" onClick={onCancel}>Cancel (researcher) · Profile {profile}</button>}
    </div>
  )
}
