// Session state + event log, both persisted in localStorage so a reload loses nothing.
// ponytail: localStorage caps at ~5MB (~20k events); move to IndexedDB if a study grows past that.
import type { Profile } from './ui'
import type { TaskId, TaskSet } from './tasks'
import type { Lang } from './i18n'
import { clearPrefs } from './prefs'
import { clearHistory } from './history'

export interface Session {
  participantId: string
  profile: Profile
  taskSet: TaskSet
  task: { id: TaskId; start: number } | null // running task
  lang: Lang // participant-level, applies to both conditions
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
const TLXKEY = 'hci-tlx-v1'
const DEFAULT: Session = { participantId: '', profile: 'A', taskSet: 1, task: null, lang: 'en' }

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

type Extra = { targetId?: string; x?: number; y?: number; detail?: string; near?: number }

// Live event stream for the adaptation engine. Listeners hear every event – also outside tasks (practice),
// where nothing is stored – because the interface should keep adapting either way.
export interface LiveEvent { eventType: string; screenId: string; targetId: string; detail: string; near?: number; t: number }
const listeners = new Set<(e: LiveEvent) => void>()
export function onLog(fn: (e: LiveEvent) => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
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
  const live = { eventType, screenId, targetId: extra.targetId ?? '', detail: extra.detail ?? '', near: extra.near, t: Date.now() }
  listeners.forEach(fn => fn(live))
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
export function recordTap(id: string | null, x: number, y: number, missedOn = '', near?: number) {
  if (skipNext) return void (skipNext = false)
  const t = Date.now()
  if (!id) {
    log('mis_tap', { x, y, detail: missedOn, near })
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
export interface Participant {
  age: string; gender: string; smartphoneUse: string; rideHailingUse: string; glasses: string; notes: string
  categories: string; primaryCategory: string; screener: string // from the in-app screener (prefs.ts)
}
export const EMPTY_PARTICIPANT: Participant = {
  age: '', gender: '', smartphoneUse: '', rideHailingUse: '', glasses: '', notes: '', categories: '', primaryCategory: '', screener: '',
}
let participants = read<Record<string, Participant>>(PKEY, {})
export const getParticipant = (id: string): Participant => ({ ...EMPTY_PARTICIPANT, ...participants[id] })
export function saveParticipant(id: string, patch: Partial<Participant>) {
  participants = { ...participants, [id]: { ...getParticipant(id), ...patch } }
  localStorage.setItem(PKEY, JSON.stringify(participants))
}
const withDemographics = <T extends { participantId: string }>(r: T) => ({ ...r, ...getParticipant(r.participantId) })

// ── System Usability Scale (10 items, 1–5), once per participant per profile block
export const SUS_ITEMS_UR = [
  'میرا خیال ہے کہ میں یہ ایپ اکثر استعمال کرنا چاہوں گا۔',
  'مجھے یہ ایپ غیر ضروری طور پر پیچیدہ لگی۔',
  'میرے خیال میں یہ ایپ استعمال کرنا آسان تھا۔',
  'میرا خیال ہے کہ یہ ایپ استعمال کرنے کے لیے مجھے کسی تکنیکی ماہر کی مدد درکار ہوگی۔',
  'مجھے اس ایپ کے مختلف حصے آپس میں اچھی طرح جڑے ہوئے لگے۔',
  'مجھے اس ایپ میں بہت زیادہ بے ربطی محسوس ہوئی۔',
  'میرا اندازہ ہے کہ زیادہ تر لوگ یہ ایپ بہت جلد استعمال کرنا سیکھ لیں گے۔',
  'مجھے یہ ایپ استعمال کرنا بہت بوجھل لگا۔',
  'مجھے یہ ایپ استعمال کرتے ہوئے بہت اعتماد محسوس ہوا۔',
  'اس ایپ کو استعمال شروع کرنے سے پہلے مجھے بہت سی چیزیں سیکھنی پڑیں۔',
]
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

// ── NASA-TLX (raw): six workload items on a 1–10 scale, once per participant per version.
// Raw TLX = mean of the items rescaled to 0–100; higher = more workload. Performance: 1 = perfect, 10 = failure.
export const TLX_ITEMS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const
export type TlxItem = typeof TLX_ITEMS[number]
export const tlxScore = (v: number[]) => Math.round((v.reduce((s, x) => s + (x - 1) / 9 * 100, 0) / v.length) * 10) / 10

export type TlxResult = { participantId: string; profile: Profile; taskSet: TaskSet; timestamp: number; rawTlx: number } & Record<TlxItem, number>
let tlx = read<TlxResult[]>(TLXKEY, [])
export const readTlx = () => tlx
export function saveTlx(values: number[]) {
  const s = session
  tlx = [...tlx, {
    participantId: s.participantId, profile: s.profile, taskSet: s.taskSet, timestamp: Date.now(),
    ...Object.fromEntries(TLX_ITEMS.map((k, i) => [k, values[i]])), rawTlx: tlxScore(values),
  } as TlxResult]
  localStorage.setItem(TLXKEY, JSON.stringify(tlx))
}

export function clearAll() {
  localStorage.removeItem(LKEY)
  localStorage.removeItem(PKEY)
  localStorage.removeItem(SUSKEY)
  localStorage.removeItem(TLXKEY)
  clearPrefs()
  clearHistory()
  events = []
  participants = {}
  sus = []
  tlx = []
  session = { ...DEFAULT }
  localStorage.setItem(SKEY, JSON.stringify(session))
}

export interface TaskSummary {
  participantId: string; profile: Profile; taskSet: TaskSet; taskId: TaskId | ''; attempt: number
  completed: 'yes' | 'no'; durationMs: number; taps: number; misTaps: number; repeatedTaps: number
  backs: number; errors: number; undos: number
  // cognitive-load indicators
  hesitationMs: number | '' // mean time from entering a screen to the first touch on it
  helps: number // help sheet opened
  hints: number // just-in-time hints shown (R2/R5)
  // adaptation (B) and shadow adaptation (A)
  adaptationsApplied: number // applied automatically or accepted offers
  adaptationsRejected: number // undone, declined or muted
  wouldAdapt: number // A only: rules that would have fired
  assistedTaps: number; filteredTaps: number
  voiceSearches: number; readAlouds: number; prefsChanges: number
  seq: number | ''
}

// One row per task attempt, derived from the event log (never stored separately, so it can't drift).
export function summarize(events: LogEvent[]): TaskSummary[] {
  const rows: TaskSummary[] = []
  const attempts: Record<string, number> = {}
  let cur: (TaskSummary & { start: number }) | null = null
  let enteredAt: number | null = null // screen entered, still waiting for its first touch
  let latencies: number[] = []
  for (const e of events) {
    if (e.eventType === 'task_start') {
      const key = `${e.participantId}|${e.taskSet}|${e.taskId}`
      attempts[key] = (attempts[key] ?? 0) + 1
      cur = {
        participantId: e.participantId, profile: e.profile, taskSet: e.taskSet, taskId: e.taskId, attempt: attempts[key],
        completed: 'no', durationMs: 0, taps: 0, misTaps: 0, repeatedTaps: 0, backs: 0, errors: 0, undos: 0,
        hesitationMs: '', helps: 0, hints: 0, adaptationsApplied: 0, adaptationsRejected: 0, wouldAdapt: 0,
        assistedTaps: 0, filteredTaps: 0, voiceSearches: 0, readAlouds: 0, prefsChanges: 0, seq: '', start: e.timestamp,
      }
      enteredAt = null; latencies = []
      continue
    }
    if (e.eventType === 'seq') { // arrives after the task ended → belongs to the last finished row
      const r = rows.findLast(r => r.participantId === e.participantId && r.taskId === e.taskId)
      if (r) r.seq = Number(e.detail)
      continue
    }
    if (!cur) continue
    if (e.eventType === 'screen_enter') enteredAt = e.timestamp
    if ((e.eventType === 'tap' || e.eventType === 'mis_tap') && enteredAt !== null) {
      latencies.push(e.timestamp - enteredAt)
      enteredAt = null
    }
    switch (e.eventType) {
      case 'tap': cur.taps++; break
      case 'mis_tap': cur.taps++; cur.misTaps++; break
      case 'help_opened': cur.helps++; break
      case 'hint_shown': cur.hints++; break
      case 'adaptation_applied': case 'adaptation_accepted': cur.adaptationsApplied++; break
      case 'adaptation_undone': case 'adaptation_declined': case 'adaptation_muted': cur.adaptationsRejected++; break
      case 'assisted_tap': cur.assistedTaps++; break
      case 'filtered_tap': cur.filteredTaps++; break
      case 'voice_search': cur.voiceSearches++; break
      case 'tts_used': cur.readAlouds++; break
      case 'prefs_changed': cur.prefsChanges++; break
      case 'repeated_tap': cur.repeatedTaps++; break
      case 'back': cur.backs++; break
      case 'error_shown': cur.errors++; break
      case 'undo': cur.undos++; break
      case 'adaptation_would_apply': cur.wouldAdapt++; break
      case 'task_complete':
      case 'task_failed': {
        const { start, ...row } = cur
        const hesitationMs = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : ''
        rows.push({ ...row, hesitationMs, completed: e.eventType === 'task_complete' ? 'yes' : 'no', durationMs: e.timestamp - start })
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
export const tlxTable = () => tlx.map(withDemographics)

export type ExportKind = 'events' | 'tasks' | 'sus' | 'tlx' | 'json'
export function exportFiles(kind: ExportKind) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
  if (kind === 'events') download(`ridekhi-events-${stamp}.csv`,
    toCsv(events.map(e => ({ ...e, time: new Date(e.timestamp).toISOString() }))), 'text/csv')
  if (kind === 'tasks') download(`ridekhi-tasks-${stamp}.csv`, toCsv(tasksTable()), 'text/csv')
  if (kind === 'sus') download(`ridekhi-sus-${stamp}.csv`, toCsv(susTable()), 'text/csv')
  if (kind === 'tlx') download(`ridekhi-tlx-${stamp}.csv`, toCsv(tlxTable()), 'text/csv')
  if (kind === 'json') download(`ridekhi-all-${stamp}.json`, JSON.stringify({
    exportedAt: new Date().toISOString(), participants, tasks: tasksTable(), sus: susTable(), tlx: tlxTable(), events,
  }, null, 2), 'application/json')
}
