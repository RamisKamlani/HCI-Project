// Tests for the results-report library. The fixture below is SYNTHETIC test data for checking the pipeline only;
// it is flagged `fixture: true`, so any report built from it is watermarked "TEST DATA – NOT REAL RESULTS".
import { describe, expect, it } from 'vitest'
import { wilcoxon, mergeExports, participantMetrics, compare, byCategory, adaptationStats, hypotheses, parseCsv, describe as say } from './report-lib.mjs'

describe('Wilcoxon signed-rank (exact, two-sided)', () => {
  it('matches SciPy\'s documented example', () => {
    const d = [6, 8, 14, 16, 23, 24, 28, 29, 41, -48, 49, 56, 60, -67, 75]
    const r = wilcoxon(d.map(() => 0), d)
    expect(r.W).toBe(24)
    expect(r.p).toBeCloseTo(0.041259765625, 10)
  })
  it('handles all-positive, ties and zero differences', () => {
    expect(wilcoxon([0, 0, 0, 0, 0, 0], [1, 2, 3, 4, 5, 6]).p).toBeCloseTo(0.03125, 10)
    expect(wilcoxon([1, 1, 1, 1], [1, 1, 1, 1])).toEqual({ n: 0, W: 0, p: 1 })
    const tied = wilcoxon([0, 0, 0, 0, 0], [2, 2, -2, 2, 2])
    expect(tied.n).toBe(5)
    expect(tied.p).toBeGreaterThan(0.05)
  })
})

// Two synthetic participants, one task each per version
const row = (pid, profile, taskId, extra) => ({ participantId: pid, profile, taskSet: 1, taskId, attempt: 1, completed: 'yes',
  durationMs: 60000, taps: 10, misTaps: 0, repeatedTaps: 0, backs: 0, errors: 0, hesitationMs: 3000, helps: 0, seq: 5, ...extra })
const fixture = {
  fixture: true,
  participants: { X1: { age: '66', gender: 'Female', categories: 'vision;dexterity' }, X2: { age: '71', gender: 'Male', categories: '' } },
  tasks: [
    row('X1', 'A', 'T1', { durationMs: 90000, misTaps: 3 }), row('X1', 'B', 'T1', { durationMs: 60000, misTaps: 1 }),
    row('X2', 'A', 'T1', { durationMs: 80000, completed: 'no' }), row('X2', 'B', 'T1', { durationMs: 50000 }),
    row('X2', 'B', 'T1', { attempt: 2, durationMs: 1 }), // retries are ignored
  ],
  sus: [{ participantId: 'X1', profile: 'A', timestamp: 1, score: 50 }, { participantId: 'X1', profile: 'B', timestamp: 2, score: 75 }],
  tlx: [{ participantId: 'X1', profile: 'A', timestamp: 1, rawTlx: 60 }, { participantId: 'X1', profile: 'B', timestamp: 2, rawTlx: 30 }],
  events: [
    { participantId: 'X1', profile: 'B', timestamp: 5, eventType: 'adaptation_applied', targetId: 'R1', detail: '' },
    { participantId: 'X1', profile: 'B', timestamp: 6, eventType: 'adaptation_offered', targetId: 'R3', detail: '' },
    { participantId: 'X1', profile: 'B', timestamp: 7, eventType: 'adaptation_declined', targetId: 'R3', detail: '' },
    { participantId: 'X1', profile: 'A', timestamp: 8, eventType: 'adaptation_would_apply', targetId: 'R2', detail: '' },
  ],
}

describe('report pipeline on a synthetic fixture', () => {
  const data = mergeExports([fixture, fixture]) // the same export twice must not double-count
  const pm = participantMetrics(data)
  it('merges without duplicates and uses first attempts only', () => {
    expect(data.tasks).toHaveLength(5)
    expect(data.events).toHaveLength(4)
    expect(pm.X2.B.time).toBe(50)
    expect(pm.X2.A.completion).toBe(0)
    expect(pm.X1.A.mistakes).toBe(3)
  })
  it('compares versions, groups categories, counts kept adaptations', () => {
    const cmp = compare(pm)
    const time = cmp.find(c => c.key === 'time')
    expect([time.meanA, time.meanB, time.improved]).toEqual([90, 55, true]) // A: only X1 completed
    expect(cmp.find(c => c.key === 'tlx')).toMatchObject({ meanA: 60, meanB: 30, improved: true })
    const cats = byCategory(data, pm)
    expect(cats.map(c => c.category).sort()).toEqual(['dexterity', 'experienced', 'vision'])
    const a = adaptationStats(data.events)
    expect([a.decisions, a.kept, a.wouldA]).toEqual([2, 1, 1])
    expect(hypotheses(cmp, a).find(h => h.id === 'H5').result).toBe('Supported')
    expect(say(time)).toMatch(/lower with Version B/)
  })
  it('reads the paper-notes preferences CSV', () => {
    expect(parseCsv('participantId,preferred,comment\r\nP01,B,"Bigger, clearer"\r\n')).toEqual([{ participantId: 'P01', preferred: 'B', comment: 'Bigger, clearer' }])
  })
})
