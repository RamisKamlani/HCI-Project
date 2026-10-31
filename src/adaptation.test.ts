import { describe, expect, it } from 'vitest'
import { AdaptationEngine, RULES, hintTarget, type EngineEvent } from './adaptation'
import { STANDARD_PREFS, prefsFor } from './prefs'

const B = prefsFor(null) // default adaptive prefs: buttonLevel 2, no touch assist, layer 2, not guided
const ev = (eventType: string, extra: Partial<EngineEvent> = {}): EngineEvent =>
  ({ eventType, screenId: 'where', targetId: '', detail: '', t: 0, ...extra })

describe('adaptation engine (B)', () => {
  it('R1: two near misses within 10 s → bigger buttons + touch assist; far misses and old misses do not count', () => {
    const e = new AdaptationEngine(false)
    e.event(ev('task_start'), B)
    expect(e.event(ev('mis_tap', { near: 200, t: 0 }), B)).toBeNull() // far away: not a near miss
    expect(e.event(ev('mis_tap', { near: 10, t: 1000 }), B)).toBeNull()
    expect(e.event(ev('mis_tap', { near: 12, t: 20_000 }), B)).toBeNull() // previous near miss is outside the window
    expect(e.event(ev('mis_tap', { near: 5, t: 21_000 }), B)).toEqual({ rule: 'R1', kind: 'apply', patch: { buttonLevel: 3, touchAssist: true } })
    expect(e.event(ev('mis_tap', { near: 5, t: 22_000 }), B)).toBeNull() // once per task
  })

  it('R3: two backs offer step-by-step mode, unless already guided', () => {
    const e = new AdaptationEngine(false)
    e.event(ev('back'), B)
    expect(e.event(ev('back'), B)).toEqual({ rule: 'R3', kind: 'offer', patch: { guided: true } })
    const g = new AdaptationEngine(false)
    g.event(ev('back'), { ...B, guided: true })
    expect(g.event(ev('back'), { ...B, guided: true })).toBeNull()
  })

  it('R4: the same error twice → explanation; R5: 3 quick taps on one control → hint', () => {
    const e = new AdaptationEngine(false)
    expect(e.event(ev('error_shown', { detail: 'err-no-ride' }), B)).toBeNull()
    expect(e.event(ev('error_shown', { detail: 'err-no-ride' }), B)).toEqual({ rule: 'R4', kind: 'explain', errorId: 'err-no-ride' })
    e.event(ev('repeated_tap', { targetId: 'btn-confirm-ride' }), B)
    expect(e.event(ev('repeated_tap', { targetId: 'btn-confirm-ride' }), B)).toEqual({ rule: 'R5', kind: 'hint', screen: 'where' })
  })

  it('R6: two clean tasks in a row → offer the next layer; an error-heavy task resets the streak', () => {
    const e = new AdaptationEngine(false)
    const p = { ...B, layer: 1 as const }
    e.event(ev('task_start'), p); expect(e.event(ev('task_complete'), p)).toBeNull()
    e.event(ev('task_start'), p); [1, 2].forEach(() => e.event(ev('back'), { ...p, guided: true })); e.event(ev('task_complete'), p) // 2 errors
    e.event(ev('task_start'), p); expect(e.event(ev('task_complete'), p)).toBeNull()
    e.event(ev('task_start'), p); expect(e.event(ev('task_complete'), p)).toEqual({ rule: 'R6', kind: 'offer', patch: { layer: 2 } })
  })

  it('respects user control: muted rules and the master switch', () => {
    const e = new AdaptationEngine(false)
    e.event(ev('back'), { ...B, mutedRules: ['R3'] })
    expect(e.event(ev('back'), { ...B, mutedRules: ['R3'] })).toBeNull()
    expect(new AdaptationEngine(false).idle('home', { ...B, autoAdapt: false })).toBeNull()
  })

  it('R2: hesitation hint at most once per screen visit', () => {
    const e = new AdaptationEngine(false)
    e.event(ev('screen_enter'), B)
    expect(e.idle('home', B)).toEqual({ rule: 'R2', kind: 'hint', screen: 'home' })
    expect(e.idle('home', B)).toBeNull()
    e.event(ev('screen_enter'), B)
    expect(e.idle('ride', B)).not.toBeNull()
    expect(e.hintDelay({ ...B, hintDelayMs: 8000 })).toBe(8000)
  })
})

describe('shadow mode (A)', () => {
  it('evaluates the same rules even though A never adapts (logged as would_apply)', () => {
    const a = new AdaptationEngine(true)
    a.event(ev('back'), STANDARD_PREFS)
    expect(a.event(ev('back'), STANDARD_PREFS)?.rule).toBe('R3')
    expect(a.idle('home', STANDARD_PREFS)?.rule).toBe('R2')
    expect(a.hintDelay(STANDARD_PREFS)).toBe(RULES.SHADOW_HINT_MS)
  })
})

describe('hint targets', () => {
  it('points at the next step for each screen', () => {
    expect(hintTarget('home', false)?.selector).toContain('btn-where-to')
    expect(hintTarget('ride', false)?.key).toBe('hint.ride.choose')
    expect(hintTarget('ride', true)?.key).toBe('hint.ride.book')
    expect(hintTarget('settings', false)).toBeNull()
  })
})
