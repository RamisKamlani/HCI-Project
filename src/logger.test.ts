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
      taps: 4, misTaps: 1, repeatedTaps: 1, backs: 1, errors: 1, undos: 0,
      hesitationMs: 0, helps: 0, hints: 0, adaptationsApplied: 0, adaptationsRejected: 0, wouldAdapt: 0,
      assistedTaps: 0, filteredTaps: 0, voiceSearches: 0, readAlouds: 0, prefsChanges: 0, seq: '',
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

describe('questionnaires + demographics', () => {
  it('scores SUS on the standard 0–100 scale', () => {
    expect(L.susScore(Array(10).fill(3))).toBe(50)
    expect(L.susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100)
    expect(L.susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0)
  })

  it('attaches the SEQ answer to the task that just ended and joins demographics', () => {
    L.clearAll()
    L.updateSession({ participantId: 'P05', profile: 'A', taskSet: 2 })
    L.saveParticipant('P05', { ...L.EMPTY_PARTICIPANT, age: '67', gender: 'Female' })
    L.startTask('T1'); L.endTask('task_failed'); L.logSeq(2)
    L.startTask('T2'); L.endTask('task_complete'); L.logSeq(6)
    L.saveSus(Array(10).fill(3))
    const tasks = L.tasksTable()
    expect(tasks.map(r => [r.taskId, r.completed, r.seq, r.age, r.gender])).toEqual([['T1', 'no', 2, '67', 'Female'], ['T2', 'yes', 6, '67', 'Female']])
    expect(L.susTable()[0]).toMatchObject({ participantId: 'P05', profile: 'A', score: 50, age: '67' })
  })
})

describe('cognitive load + adaptation metrics', () => {
  it('scores raw NASA-TLX on 0–100', () => {
    expect(L.tlxScore([1, 1, 1, 1, 1, 1])).toBe(0)
    expect(L.tlxScore([10, 10, 10, 10, 10, 10])).toBe(100)
    expect(L.tlxScore([1, 10, 1, 10, 1, 10])).toBe(50)
  })

  it('computes hesitation (time to first touch per screen) and counts help, hints and adaptations', () => {
    vi.useFakeTimers(); vi.setSystemTime(0)
    L.clearAll()
    L.updateSession({ participantId: 'P07', profile: 'B', taskSet: 1 })
    L.startTask('T1')                                  // screen_enter home at t=0
    vi.setSystemTime(4000); L.recordTap('btn-where-to', 1, 1) // 4 s to first touch
    L.enterScreen('where')                             // t=4000
    vi.setSystemTime(10_000); L.log('hint_shown', { targetId: 'R2' }); L.log('help_opened')
    vi.setSystemTime(12_000); L.recordTap(null, 1, 1)   // 8 s to first touch (a mis-tap still counts)
    L.log('adaptation_applied', { targetId: 'R1' }); L.log('adaptation_undone', { targetId: 'R1' }); L.log('assisted_tap')
    vi.setSystemTime(13_000); L.endTask('task_complete')
    L.saveTlx([5, 5, 5, 5, 5, 5])
    const [row] = L.tasksTable()
    expect([row.hesitationMs, row.helps, row.hints, row.adaptationsApplied, row.adaptationsRejected, row.assistedTaps]).toEqual([6000, 1, 1, 1, 1, 1])
    expect(L.tlxTable()[0]).toMatchObject({ participantId: 'P07', profile: 'B', mental: 5, rawTlx: 44.4 })
    vi.useRealTimers()
  })
})
