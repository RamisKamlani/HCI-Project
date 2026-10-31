import { describe, expect, it } from 'vitest'
import { STANDARD_PREFS, classify, decodeAnswers, encodeAnswers, prefsFor, type Answers } from './prefs'
import { ALL_KEYS, hasUrdu } from './i18n'

const none: Answers = { cognitive: 0, dexterity: 0, vision: 0, privacy: 0, novice: 0 }

describe('older-adult categories → Version B defaults', () => {
  it('classifies multi-label with a primary category', () => {
    expect(classify(none)).toEqual({ categories: [], primary: 'experienced' })
    expect(classify({ ...none, vision: 1, dexterity: 2 })).toEqual({ categories: ['dexterity', 'vision'], primary: 'dexterity' })
    // tie → paper priority order (cognitive first)
    expect(classify({ ...none, cognitive: 2, vision: 2 }).primary).toBe('cognitive')
  })

  it('maps each category to its adaptations, stronger setting wins', () => {
    expect(prefsFor(none).layer).toBe(3) // experienced: everything shown
    const cog = prefsFor({ ...none, cognitive: 2 })
    expect([cog.layer, cog.guided, cog.hintDelayMs, cog.autoRead]).toEqual([1, true, 8000, true])
    const dex = prefsFor({ ...none, dexterity: 1 })
    expect([dex.buttonLevel, dex.touchAssist, dex.tremorFilter]).toEqual([3, true, false])
    const vis = prefsFor({ ...none, vision: 2 })
    expect([vis.textSize, vis.highContrast]).toEqual([3, true])
    expect(prefsFor({ ...none, privacy: 1 }).privacyEmphasis).toBe(true)
    const nov = prefsFor({ ...none, novice: 1 })
    expect([nov.tutorial, nov.layer, nov.guided]).toEqual([true, 2, false])
    // combined: mild novice must not raise the layer a cognitive flag lowered
    expect(prefsFor({ ...none, cognitive: 1, novice: 1 }).layer).toBe(1)
  })

  it('Version A never adapts', () => {
    expect([STANDARD_PREFS.labels, STANDARD_PREFS.hints, STANDARD_PREFS.touchAssist, STANDARD_PREFS.layer]).toEqual([false, false, false, 3])
  })

  it('round-trips screener answers', () => {
    const a: Answers = { cognitive: 2, dexterity: 0, vision: 1, privacy: 0, novice: 2 }
    expect(decodeAnswers(encodeAnswers(a))).toEqual(a)
    expect(decodeAnswers('')).toBeNull()
  })
})

describe('i18n', () => {
  it('every string has an Urdu translation', () => {
    expect(ALL_KEYS.filter(k => !hasUrdu(k))).toEqual([])
  })
})

describe('Urdu coverage of study content', async () => {
  const { TASK_SETS } = await import('./tasks')
  const { ERROR_IDS, PLACES, PLACE_UR, AREA_UR } = await import('./data')
  it('every task, error message, place, area and SUS item has Urdu', async () => {
    const { SUS_ITEMS, SUS_ITEMS_UR } = await import('./logger')
    const tasks = [...TASK_SETS[1], ...TASK_SETS[2]]
    expect(tasks.filter(t => !/[\u0600-\u06FF]/.test(t.ur)).map(t => t.id)).toEqual([])
    const errKeys = ERROR_IDS.flatMap(id => [`err.${id}.a`, `err.${id}.b`])
    expect(errKeys.filter(k => !ALL_KEYS.includes(k as never))).toEqual([])
    expect(PLACES.filter(p => !PLACE_UR[p.id] || !AREA_UR[p.id]).map(p => p.id)).toEqual([])
    expect(SUS_ITEMS_UR).toHaveLength(SUS_ITEMS.length)
  })
})
