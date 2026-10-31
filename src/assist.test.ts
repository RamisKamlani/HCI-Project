import { describe, expect, it } from 'vitest'
import { matchPlace, norm } from './assist'

describe('voice → place matching', () => {
  it('matches English names inside a spoken sentence', () => {
    expect(matchPlace(['I want to go to Dolmen Mall please'])).toBe('dolmen')
    expect(matchPlace(['take me to Karachi Cantt station'])).toBe('cantt-station')
    expect(matchPlace(['frere hall'])).toBe('frere-hall')
  })
  it('matches Roman Urdu and Urdu script', () => {
    expect(matchPlace(['hawai adda'])).toBe('airport')
    expect(matchPlace(['mujhe ghar jana hai'])).toBe('home')
    expect(matchPlace(['ڈولمن مال'])).toBe('dolmen')
    expect(matchPlace(['مزارِ قائد'])).toBe('mazar') // diacritics ignored
    expect(matchPlace(['طارق روڈ جانا ہے'])).toBe('tariq-road')
  })
  it('tolerates small mishearings, using every recogniser alternative', () => {
    expect(matchPlace(['tarik rode'])).toBe('tariq-road')
    expect(matchPlace(['luckey one mall'])).toBe('lucky-one')
    expect(matchPlace(['blah blah', 'boat basin'])).toBe('boat-basin')
  })
  it('prefers the more specific place and rejects non-places', () => {
    expect(matchPlace(['clifton beach'])).toBe('clifton-beach') // not dolmen "clifton"
    expect(matchPlace(['pizza hut'])).toBeNull()
    expect(matchPlace([''])).toBeNull()
  })
  it('normalises case, punctuation and Urdu diacritics', () => {
    expect(norm('Mazar-e-Quaid!')).toBe('mazar e quaid')
    expect(norm('مزارِ')).toBe('مزار')
  })
})
