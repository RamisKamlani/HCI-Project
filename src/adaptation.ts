// Adaptation hook — LOGGING ONLY. Recommends (never performs) a switch to Profile B.
// Rule: over the last WINDOW_SCREENS completed screen visits in the current task,
// (mis_taps + repeated_taps + backs) / WINDOW_SCREENS >= THRESHOLD  →  log "switch_recommended" (once per task).
import { getSession, log, readLog, type LogEvent } from './logger'

export const ADAPTATION = {
  WINDOW_SCREENS: 3,
  THRESHOLD: 1.5, // errors per screen
}

const ERROR_EVENTS = new Set(['mis_tap', 'repeated_tap', 'back'])

// Rolling error rate over the last `window` completed screen visits of the current (latest) task,
// or null if fewer than `window` screens have been completed yet.
export function errorRate(events: LogEvent[], window = ADAPTATION.WINDOW_SCREENS): number | null {
  const start = events.findLastIndex(e => e.eventType === 'task_start')
  const visits: number[] = [] // error count per completed visit
  let cur = 0
  for (const e of events.slice(start + 1)) {
    if (e.eventType === 'screen_enter') cur = 0
    else if (ERROR_EVENTS.has(e.eventType)) cur++
    else if (e.eventType === 'screen_exit') visits.push(cur)
  }
  if (visits.length < window) return null
  return visits.slice(-window).reduce((a, b) => a + b, 0) / window
}

export function shouldRecommendB(events: LogEvent[]): boolean {
  const rate = errorRate(events)
  return rate !== null && rate >= ADAPTATION.THRESHOLD
}

// Called after every screen change. Only meaningful while a Profile A participant is mid-task.
export function checkAdaptation() {
  const s = getSession()
  if (!s.task || s.profile !== 'A') return
  const events = readLog()
  const start = events.findLastIndex(e => e.eventType === 'task_start')
  if (events.slice(start).some(e => e.eventType === 'switch_recommended')) return
  if (shouldRecommendB(events))
    log('switch_recommended', { detail: `rate=${errorRate(events)!.toFixed(2)};window=${ADAPTATION.WINDOW_SCREENS};threshold=${ADAPTATION.THRESHOLD}` })
}
