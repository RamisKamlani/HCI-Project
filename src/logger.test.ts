import { beforeAll, describe, expect, it, vi } from 'vitest'
import type * as Logger from './logger'
import { TASK_SETS } from './tasks'
import { NEW_RIDE } from './ui'

// logger reads localStorage at import time; give node a minimal one.
const store = new Map<string, string>()
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: k => void store.delete(k),
  clear: () => store.clear(), key: () => null, length: 0,
}
let L: typeof Logger
beforeAll(async () => { L = await import('./logger') })

describe('tap classification + summary', () => {
  it('counts taps, mis-taps, repeats (1500ms window), backs, errors and duration', () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    L.updateSession({ participantId: 'P01', profile: 'B', taskSet: 1 })
    L.startTask('T1')
    L.recordTap('btn-a', 1, 1)
    vi.setSystemTime(1000); L.recordTap('btn-a', 1, 1) // repeat (1000ms)
    vi.setSystemTime(3000); L.recordTap('btn-a', 1, 1) // not a repeat (2000ms)
    L.recordTap(null, 5, 5, 'div.sheet')                // mis-tap
    L.log('back'); L.log('error_shown', { detail: 'err-no-ride' })
    L.enterScreen('where')
    vi.setSystemTime(10000)
    L.endTask('task_complete')

    const ev = L.readLog()
    expect(ev.filter(e => e.eventType === 'repeated_tap')).toHaveLength(1)
    expect(ev.find(e => e.eventType === 'screen_exit' && e.screenId === 'where')?.detail).toBe('dwellMs=7000')
    expect(L.summarize(ev)).toEqual([{
      participantId: 'P01', profile: 'B', taskSet: 1, taskId: 'T1', attempt: 1, completed: 'yes', durationMs: 10000,
      taps: 4, misTaps: 1, repeatedTaps: 1, backs: 1, errors: 1, undos: 0, switchRecommended: 'no',
    }])

    // nothing is logged between tasks
    L.recordTap('btn-a', 1, 1)
    expect(L.readLog()).toHaveLength(ev.length)
    vi.useRealTimers()
  })

  it('escapes CSV cells', () => {
    expect(L.toCsv([{ a: 'x,y', b: 'say "hi"', c: 3 }])).toBe('a,b,c\r\n"x,y","say ""hi""",3')
  })
})

describe('task goals', () => {
  const [t1, t2, t3] = TASK_SETS[1]
  it('T1 needs exact pickup, destination and ride type', () => {
    expect(t1.goal({ ...NEW_RIDE, status: 'booked', pickup: 'home', destination: 'dolmen', rideType: 'mini' })).toBe(true)
    expect(t1.goal({ ...NEW_RIDE, status: 'booked', pickup: 'home', destination: 'dolmen', rideType: 'ac' })).toBe(false)
  })
  it('T2 needs the destination change', () => {
    const r = { ...NEW_RIDE, status: 'booked' as const, pickup: 'work', destination: 'tariq-road', rideType: 'bike' as const }
    expect(t2.goal({ ...r, destHistory: ['tariq-road'] })).toBe(false)
    expect(t2.goal({ ...r, destHistory: ['saddar', 'tariq-road'] })).toBe(true)
  })
  it('T3 only counts a cancel after the driver was assigned', () => {
    const r = { ...NEW_RIDE, status: 'cancelled' as const, destination: 'airport', rideType: 'ac' as const }
    expect(t3.goal({ ...r, driverAssigned: false })).toBe(false)
    expect(t3.goal({ ...r, driverAssigned: true })).toBe(true)
  })
})

describe('adaptation (logging only)', () => {
  const ev = (eventType: string): Logger.LogEvent => ({
    participantId: 'P', profile: 'A', taskSet: 1, taskId: 'T1', timestamp: 0, screenId: 's', eventType, targetId: '', x: '', y: '', detail: '',
  })
  const visit = (errors: string[]) => [ev('screen_enter'), ...errors.map(ev), ev('tap'), ev('screen_exit')]

  it('needs 3 completed screens, then averages errors over the last 3', async () => {
    const { errorRate, shouldRecommendB } = await import('./adaptation')
    const base = [ev('task_start')]
    expect(errorRate([...base, ...visit(['mis_tap']), ...visit([])])).toBeNull()
    // 0 + 2 + 2 = 4/3 = 1.33 → below 1.5
    const low = [...base, ...visit([]), ...visit(['mis_tap', 'back']), ...visit(['repeated_tap', 'mis_tap'])]
    expect(errorRate(low)).toBeCloseTo(4 / 3)
    expect(shouldRecommendB(low)).toBe(false)
    // window rolls: oldest (0) drops out → 2 + 2 + 1 = 5/3 → recommend
    const high = [...low, ...visit(['back'])]
    expect(shouldRecommendB(high)).toBe(true)
    // earlier task's errors don't leak into a new task
    expect(errorRate([...high, ev('task_start'), ...visit([]), ...visit([]), ...visit([])])).toBe(0)
  })
})
