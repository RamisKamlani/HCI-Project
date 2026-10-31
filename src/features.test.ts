import { describe, expect, it } from 'vitest'
import { TASK_SETS } from './tasks'
import { NEW_RIDE } from './ui'
import { frequentPlaces } from './history'
import { PAST_TRIPS } from './data'

describe('T4 (schedule + share)', () => {
  const t4 = TASK_SETS[1][3]
  const base = { ...NEW_RIDE, status: 'booked' as const, pickup: 'work', destination: 'port-grand', rideType: 'ac' as const }
  it('needs tomorrow 9 AM and sharing with the son', () => {
    expect(t4.goal({ ...base, scheduledFor: 'tomorrow-9', sharedWith: 'son' })).toBe(true)
    expect(t4.goal({ ...base, scheduledFor: 'now', sharedWith: 'son' })).toBe(false)
    expect(t4.goal({ ...base, scheduledFor: 'tomorrow-9', sharedWith: 'daughter' })).toBe(false)
  })
})

describe('personal suggestions', () => {
  const h = { trips: [...PAST_TRIPS], saving: true, dismissed: [] as string[], tutorialSeen: false }
  it('ranks by frequency, then recency, and respects dismissals', () => {
    expect(frequentPlaces(h).map(f => [f.destination, f.count])).toEqual([['bahadurabad', 3], ['nazimabad', 2], ['mazar', 1]])
    expect(frequentPlaces({ ...h, dismissed: ['bahadurabad'] })[0].destination).toBe('nazimabad')
  })
  it('seeded history never contains a task destination (suggestions must not shortcut tasks)', () => {
    const taskPlaces = ['dolmen', 'lucky-one', 'saddar', 'tariq-road', 'clifton-beach', 'boat-basin', 'airport', 'cantt-station', 'port-grand', 'frere-hall']
    expect(PAST_TRIPS.filter(t => taskPlaces.includes(t.destination))).toEqual([])
  })
})
