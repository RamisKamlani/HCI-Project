// Researcher-only UI. Everything here carries data-researcher so interaction logging ignores it.
import { useState } from 'react'
import { SUS_ITEMS, clearAll, getParticipant, readLog, readSus, saveParticipant, summarize, type Participant, type Session } from './logger'
import { TASK_SETS, type TaskId, type TaskSet } from './tasks'
import type { Profile } from './ui'

interface PanelProps {
  session: Session
  onPatch: (p: Partial<Session>) => void
  onStart: (id: TaskId) => void
  onFail: () => void
  onSimulateArrival: () => void
  onCleared: () => void
  onExport: (kind: 'events' | 'tasks' | 'sus' | 'json') => void
  onSus: () => void
  onClose: () => void
}

export function ResearcherPanel({ session, onPatch, onStart, onFail, onSimulateArrival, onCleared, onExport, onSus, onClose }: PanelProps) {
  const [pid, setPid] = useState(session.participantId)
  const running = session.task
  const rows = summarize(readLog()).filter(r => r.participantId === session.participantId)
  const susDone = readSus().filter(r => r.participantId === session.participantId)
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
              onClick={() => onPatch({ participantId: pid.trim(), textSize: 0 })}>Set</button>
          </span>
        </label>
        <fieldset disabled={!!running}>
          <legend>Profile (locked for the session)</legend>
          {(['A', 'B'] as Profile[]).map(p => (
            <label key={p} className="rp-radio">
              <input type="radio" checked={session.profile === p} onChange={() => onPatch({ profile: p })} />
              {p === 'A' ? 'A – Standard' : 'B – Older-adult'}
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

      {session.participantId && <Demographics key={session.participantId} id={session.participantId} />}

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
      </section>

      <section>
        <h2>Summary – {session.participantId || '—'}</h2>
        {rows.length === 0 ? <p>No tasks recorded yet.</p> : (
          <div className="rp-table">
            <table>
              <thead><tr><th>Set</th><th>Task</th><th>#</th><th>Done</th><th>Time (s)</th><th>Taps</th><th>Mis</th><th>Rep</th><th>Back</th><th>Err</th><th>SEQ</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.taskSet}</td><td>{r.taskId}</td><td>{r.attempt}</td><td>{r.completed}</td>
                    <td>{(r.durationMs / 1000).toFixed(1)}</td><td>{r.taps}</td><td>{r.misTaps}</td>
                    <td>{r.repeatedTaps}</td><td>{r.backs}</td><td>{r.errors}</td><td>{r.seq}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {susDone.map((r, i) => <p key={i}>SUS Profile {r.profile} (set {r.taskSet}): <strong>{r.score}</strong></p>)}
      </section>

      <section>
        <h2>Data ({readLog().length} events, all participants)</h2>
        <div className="rp-export">
          <button onClick={() => onExport('events')}>Events CSV</button>
          <button onClick={() => onExport('tasks')}>Task summary CSV</button>
          <button onClick={() => onExport('sus')}>SUS CSV</button>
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
export function TaskIntro({ id, instruction, onStart, onCancel }: { id: TaskId; instruction: string; onStart: () => void; onCancel: () => void }) {
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label">Task {id.slice(1)} of 3</p>
      <p className="rp-instruction">{instruction}</p>
      <button className="rp-start" onClick={onStart}>Start</button>
      <button className="rp-link" onClick={onCancel}>Back to researcher panel</button>
    </div>
  )
}

const OPTIONS: [keyof Participant, string, string[]][] = [
  ['gender', 'Gender', ['Female', 'Male', 'Other', 'Prefer not to say']],
  ['smartphoneUse', 'Smartphone use', ['Daily', 'Few times a week', 'Rarely', 'Never']],
  ['rideHailingUse', 'Ride-hailing app use', ['Never', 'Tried once or twice', 'Monthly', 'Weekly or more']],
  ['glasses', 'Wears glasses for reading', ['Yes', 'No']],
]

function Demographics({ id }: { id: string }) {
  const [p, setP] = useState(() => getParticipant(id))
  const [saved, setSaved] = useState(JSON.stringify(p))
  const set = (k: keyof Participant, v: string) => setP({ ...p, [k]: v })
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
    </section>
  )
}

// After every task (completed or failed): Single Ease Question, then hand back.
export function TaskDone({ onSeq, onContinue }: { onSeq: (v: number) => void; onContinue: () => void }) {
  const [answered, setAnswered] = useState(false)
  if (answered) return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-instruction">Thank you!<br />Please hand the phone back to the researcher.</p>
      <button className="rp-start" onClick={onContinue}>Continue</button>
    </div>
  )
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label">Task finished</p>
      <p className="rp-instruction">Overall, how easy or difficult was this task?</p>
      <div className="rp-scale seven">
        {[1, 2, 3, 4, 5, 6, 7].map(v => <button key={v} onClick={() => { onSeq(v); setAnswered(true) }}>{v}</button>)}
      </div>
      <div className="rp-anchors"><span>1 = Very difficult</span><span>7 = Very easy</span></div>
      <button className="rp-link" onClick={() => setAnswered(true)}>Skip (researcher)</button>
    </div>
  )
}

const AGREE = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']

// System Usability Scale, one statement per page.
export function SusForm({ profile, onDone, onCancel }: { profile: Profile; onDone: (answers: number[]) => void; onCancel: () => void }) {
  const [answers, setAnswers] = useState<number[]>([])
  const i = answers.length
  return (
    <div className="rp rp-intro" data-researcher>
      <p className="rp-label">About the app you just used · Question {i + 1} of {SUS_ITEMS.length}</p>
      <p className="rp-instruction">{SUS_ITEMS[i]}</p>
      <div className="rp-scale five">
        {AGREE.map((label, k) => (
          <button key={label} onClick={() => {
            const next = [...answers, k + 1]
            if (next.length === SUS_ITEMS.length) onDone(next)
            else setAnswers(next)
          }}>{label}</button>
        ))}
      </div>
      {i > 0
        ? <button className="rp-link" onClick={() => setAnswers(answers.slice(0, -1))}>← Previous question</button>
        : <button className="rp-link" onClick={onCancel}>Cancel (researcher) · Profile {profile}</button>}
    </div>
  )
}
