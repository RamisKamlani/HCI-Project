// Session state + event log, both persisted in localStorage so a reload loses nothing.
// ponytail: localStorage caps at ~5MB (~20k events); move to IndexedDB if a study grows past that.
import type { Profile } from './ui'
import type { TaskId, TaskSet } from './tasks'

export interface Session {
  participantId: string
  profile: Profile
  taskSet: TaskSet
  task: { id: TaskId; start: number } | null // running task
  textSize: number
}

export interface LogEvent {
  participantId: string
  profile: Profile
  taskSet: TaskSet
  taskId: TaskId | ''
  timestamp: number
  screenId: string
  eventType: string
  targetId: string
  x: number | ''
  y: number | ''
  detail: string
}

const SKEY = 'hci-session-v1'
const LKEY = 'hci-log-v1'
const DEFAULT: Session = { participantId: '', profile: 'A', taskSet: 1, task: null, textSize: 0 }

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') ?? fallback } catch { return fallback }
}

let session: Session = { ...DEFAULT, ...read<Partial<Session>>(SKEY, {}) }
export const getSession = () => session
export function updateSession(patch: Partial<Session>) {
  session = { ...session, ...patch }
  localStorage.setItem(SKEY, JSON.stringify(session))
  return session
}

let events = read<LogEvent[]>(LKEY, [])
export const readLog = () => events

// Only records while a task is running, so setup/practice taps don't pollute the data.
export function log(eventType: string, extra: { targetId?: string; x?: number; y?: number; detail?: string } = {}) {
  const s = session
  if (!s.task) return
  events.push({
    participantId: s.participantId, profile: s.profile, taskSet: s.taskSet, taskId: s.task.id,
    timestamp: Date.now(), screenId, eventType,
    targetId: extra.targetId ?? '', x: extra.x ?? '', y: extra.y ?? '', detail: extra.detail ?? '',
  })
  localStorage.setItem(LKEY, JSON.stringify(events)) // written every event: closing the tab loses nothing
}

// ── screens: exit is logged with the dwell time of the screen being left
let screenId = 'home'
let screenSince = Date.now()
const exitScreen = () => log('screen_exit', { detail: `dwellMs=${Date.now() - screenSince}` })
export function enterScreen(id: string) {
  if (id === screenId) return
  exitScreen()
  screenId = id
  screenSince = Date.now()
  log('screen_enter')
}

// ── taps: `id` is the data-id hit, or null for a mis-tap
export const REPEAT_WINDOW_MS = 1500
let lastTap = { id: '', t: 0 }
let skipNext = false
export const skipNextTap = () => { skipNext = true } // researcher long-press on the logo
export const pointerStarted = () => { skipNext = false } // a skip only applies to the press that set it
export function recordTap(id: string | null, x: number, y: number, missedOn = '') {
  if (skipNext) return void (skipNext = false)
  const t = Date.now()
  if (!id) {
    log('mis_tap', { x, y, detail: missedOn })
    lastTap = { id: '', t: 0 }
    return
  }
  log('tap', { targetId: id, x, y })
  if (id === lastTap.id && t - lastTap.t <= REPEAT_WINDOW_MS) log('repeated_tap', { targetId: id, x, y })
  lastTap = { id, t }
}

// Every task starts from a freshly reset app on `home`.
export function startTask(id: TaskId) {
  updateSession({ task: { id, start: Date.now() } })
  lastTap = { id: '', t: 0 }
  screenId = 'home'
  screenSince = Date.now()
  log('task_start')
  log('screen_enter')
}

export function endTask(outcome: 'task_complete' | 'task_failed') {
  if (!session.task) return
  exitScreen()
  log(outcome, { detail: `durationMs=${Date.now() - session.task.start}` })
  updateSession({ task: null })
}

export function clearAll() {
  localStorage.removeItem(LKEY)
  events = []
  session = { ...DEFAULT }
  localStorage.setItem(SKEY, JSON.stringify(session))
}

export interface TaskSummary {
  participantId: string; profile: Profile; taskSet: TaskSet; taskId: TaskId | ''; attempt: number
  completed: 'yes' | 'no'; durationMs: number; taps: number; misTaps: number; repeatedTaps: number
  backs: number; errors: number; undos: number; switchRecommended: 'yes' | 'no'
}

// One row per task attempt, derived from the event log (never stored separately, so it can't drift).
export function summarize(events: LogEvent[]): TaskSummary[] {
  const rows: TaskSummary[] = []
  const attempts: Record<string, number> = {}
  let cur: (TaskSummary & { start: number }) | null = null
  for (const e of events) {
    if (e.eventType === 'task_start') {
      const key = `${e.participantId}|${e.taskSet}|${e.taskId}`
      attempts[key] = (attempts[key] ?? 0) + 1
      cur = {
        participantId: e.participantId, profile: e.profile, taskSet: e.taskSet, taskId: e.taskId, attempt: attempts[key],
        completed: 'no', durationMs: 0, taps: 0, misTaps: 0, repeatedTaps: 0, backs: 0, errors: 0, undos: 0, switchRecommended: 'no', start: e.timestamp,
      }
      continue
    }
    if (!cur) continue
    switch (e.eventType) {
      case 'tap': cur.taps++; break
      case 'mis_tap': cur.taps++; cur.misTaps++; break
      case 'repeated_tap': cur.repeatedTaps++; break
      case 'back': cur.backs++; break
      case 'error_shown': cur.errors++; break
      case 'undo': cur.undos++; break
      case 'switch_recommended': cur.switchRecommended = 'yes'; break
      case 'task_complete':
      case 'task_failed': {
        const { start, ...row } = cur
        rows.push({ ...row, completed: e.eventType === 'task_complete' ? 'yes' : 'no', durationMs: e.timestamp - start })
        cur = null
      }
    }
  }
  return rows
}

// ── export
export function toCsv(rows: object[]): string {
  if (!rows.length) return ''
  const cols = Object.keys(rows[0])
  const cell = (v: unknown) => {
    const t = String(v ?? '')
    return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  return [cols.join(','), ...rows.map(r => cols.map(c => cell((r as Record<string, unknown>)[c])).join(','))].join('\r\n')
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function exportFiles(kind: 'events' | 'tasks' | 'json') {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
  if (kind === 'events') download(`ridekhi-events-${stamp}.csv`,
    toCsv(events.map(e => ({ ...e, time: new Date(e.timestamp).toISOString() }))), 'text/csv')
  if (kind === 'tasks') download(`ridekhi-tasks-${stamp}.csv`, toCsv(summarize(events)), 'text/csv')
  if (kind === 'json') download(`ridekhi-all-${stamp}.json`,
    JSON.stringify({ exportedAt: new Date().toISOString(), events, tasks: summarize(events) }, null, 2), 'application/json')
}
