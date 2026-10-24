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
const PKEY = 'hci-participants-v1'
const SUSKEY = 'hci-sus-v1'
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

type Extra = { targetId?: string; x?: number; y?: number; detail?: string }
function push(taskId: TaskId | '', screen: string, eventType: string, extra: Extra) {
  const s = session
  events.push({
    participantId: s.participantId, profile: s.profile, taskSet: s.taskSet, taskId,
    timestamp: Date.now(), screenId: screen, eventType,
    targetId: extra.targetId ?? '', x: extra.x ?? '', y: extra.y ?? '', detail: extra.detail ?? '',
  })
  localStorage.setItem(LKEY, JSON.stringify(events)) // written every event: closing the tab loses nothing
}

// Only records while a task is running, so setup/practice taps don't pollute the data.
export function log(eventType: string, extra: Extra = {}) {
  if (session.task) push(session.task.id, screenId, eventType, extra)
}

// Single Ease Question (1–7), answered right after a task ends; attached to that task.
let lastTask: TaskId | '' = ''
export const logSeq = (value: number) => push(lastTask, 'questionnaire', 'seq', { detail: String(value) })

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
  lastTask = session.task.id
  updateSession({ task: null })
}

// ── participants (demographics), keyed by participant ID
export interface Participant { age: string; gender: string; smartphoneUse: string; rideHailingUse: string; glasses: string; notes: string }
export const EMPTY_PARTICIPANT: Participant = { age: '', gender: '', smartphoneUse: '', rideHailingUse: '', glasses: '', notes: '' }
let participants = read<Record<string, Participant>>(PKEY, {})
export const getParticipant = (id: string): Participant => ({ ...EMPTY_PARTICIPANT, ...participants[id] })
export function saveParticipant(id: string, p: Participant) {
  participants = { ...participants, [id]: p }
  localStorage.setItem(PKEY, JSON.stringify(participants))
}
const withDemographics = <T extends { participantId: string }>(r: T) => ({ ...r, ...getParticipant(r.participantId) })

// ── System Usability Scale (10 items, 1–5), once per participant per profile block
export const SUS_ITEMS = [
  'I think that I would like to use this app frequently.',
  'I found the app unnecessarily complex.',
  'I thought the app was easy to use.',
  'I think that I would need the support of a technical person to be able to use this app.',
  'I found the various functions in this app were well integrated.',
  'I thought there was too much inconsistency in this app.',
  'I would imagine that most people would learn to use this app very quickly.',
  'I found the app very cumbersome to use.',
  'I felt very confident using the app.',
  'I needed to learn a lot of things before I could get going with this app.',
]
// Odd items score (a − 1), even items (5 − a); sum × 2.5 → 0..100
export const susScore = (a: number[]) => a.reduce((sum, v, i) => sum + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5

export type SusResult = { participantId: string; profile: Profile; taskSet: TaskSet; timestamp: number; score: number } & Record<`q${number}`, number>
let sus = read<SusResult[]>(SUSKEY, [])
export const readSus = () => sus
export function saveSus(answers: number[]) {
  const s = session
  const qs = Object.fromEntries(answers.map((v, i) => [`q${i + 1}`, v]))
  sus = [...sus, { participantId: s.participantId, profile: s.profile, taskSet: s.taskSet, timestamp: Date.now(), ...qs, score: susScore(answers) } as SusResult]
  localStorage.setItem(SUSKEY, JSON.stringify(sus))
}

export function clearAll() {
  localStorage.removeItem(LKEY)
  localStorage.removeItem(PKEY)
  localStorage.removeItem(SUSKEY)
  events = []
  participants = {}
  sus = []
  session = { ...DEFAULT }
  localStorage.setItem(SKEY, JSON.stringify(session))
}

export interface TaskSummary {
  participantId: string; profile: Profile; taskSet: TaskSet; taskId: TaskId | ''; attempt: number
  completed: 'yes' | 'no'; durationMs: number; taps: number; misTaps: number; repeatedTaps: number
  backs: number; errors: number; undos: number; switchRecommended: 'yes' | 'no'; seq: number | ''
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
        completed: 'no', durationMs: 0, taps: 0, misTaps: 0, repeatedTaps: 0, backs: 0, errors: 0, undos: 0, switchRecommended: 'no', seq: '', start: e.timestamp,
      }
      continue
    }
    if (e.eventType === 'seq') { // arrives after the task ended → belongs to the last finished row
      const r = rows.findLast(r => r.participantId === e.participantId && r.taskId === e.taskId)
      if (r) r.seq = Number(e.detail)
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

export const tasksTable = () => summarize(events).map(withDemographics)
export const susTable = () => sus.map(withDemographics)

export function exportFiles(kind: 'events' | 'tasks' | 'sus' | 'json') {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
  if (kind === 'events') download(`ridekhi-events-${stamp}.csv`,
    toCsv(events.map(e => ({ ...e, time: new Date(e.timestamp).toISOString() }))), 'text/csv')
  if (kind === 'tasks') download(`ridekhi-tasks-${stamp}.csv`, toCsv(tasksTable()), 'text/csv')
  if (kind === 'sus') download(`ridekhi-sus-${stamp}.csv`, toCsv(susTable()), 'text/csv')
  if (kind === 'json') download(`ridekhi-all-${stamp}.json`, JSON.stringify({
    exportedAt: new Date().toISOString(), participants, tasks: tasksTable(), sus: susTable(), events,
  }, null, 2), 'application/json')
}
