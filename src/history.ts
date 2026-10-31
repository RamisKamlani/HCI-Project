// Per-participant trip history → personal suggestions (paper strategy 1, user-specific suggestions),
// under the participant's control (strategy 7: save on/off, delete). Also remembers one-off flags (tutorial seen).
import { PAST_TRIPS } from './data'

export interface Trip { pickup: string; destination: string }
interface Store { trips: Trip[]; saving: boolean; dismissed: string[]; tutorialSeen: boolean }

const KEY = 'hci-history-v1'
const all = (): Record<string, Partial<Store>> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } }
export const getHistory = (pid: string): Store =>
  ({ trips: [...PAST_TRIPS], saving: true, dismissed: [], tutorialSeen: false, ...all()[pid] })
export function patchHistory(pid: string, patch: Partial<Store>) {
  localStorage.setItem(KEY, JSON.stringify({ ...all(), [pid]: { ...getHistory(pid), ...patch } }))
}
export function addTrip(pid: string, t: Trip) {
  const h = getHistory(pid)
  if (h.saving) patchHistory(pid, { trips: [...h.trips, t] })
}
export const clearHistory = () => localStorage.removeItem(KEY)

// Most frequent destinations first (ties: most recent first), excluding dismissed ones.
export function frequentPlaces(h: Store, n = 3): { destination: string; pickup: string; count: number }[] {
  const by = new Map<string, { destination: string; pickup: string; count: number; last: number }>()
  h.trips.forEach((t, i) => {
    const e = by.get(t.destination) ?? { destination: t.destination, pickup: t.pickup, count: 0, last: 0 }
    by.set(t.destination, { ...e, count: e.count + 1, last: i, pickup: t.pickup })
  })
  return [...by.values()]
    .filter(e => !h.dismissed.includes(e.destination))
    .sort((a, b) => b.count - a.count || b.last - a.last)
    .slice(0, n)
    .map(({ destination, pickup, count }) => ({ destination, pickup, count }))
}
