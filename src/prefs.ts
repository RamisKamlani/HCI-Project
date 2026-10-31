// Interface preferences + older-adult categories (Othman, Mohamad Ali & Lee 2026: Table 1, Fig. 1/3).
// Version A always uses STANDARD_PREFS. Version B starts from prefsFor(screener answers) – paper strategy 2,
// "user profile-based customization" – and is then changed by the user (settings) or by the adaptation engine.

export interface Prefs {
  textSize: 0 | 1 | 2 | 3 // ×1 / 1.15 / 1.3 / 1.5
  highContrast: boolean
  buttonLevel: 1 | 2 | 3 // 52 / 60 / 72 px targets
  labels: boolean // words under icons
  layer: 1 | 2 | 3 // multi-layered interface: basic / standard / everything
  guided: boolean // step-by-step wizard
  hints: boolean // just-in-time hints on hesitation
  hintDelayMs: number
  touchAssist: boolean // near-miss taps activate the nearest button
  tremorFilter: boolean // ignore accidental double taps
  readAloud: boolean // show the read-aloud button
  autoRead: boolean // speak instructions/hints automatically
  voiceSearch: boolean
  feedback: boolean // sounds + vibration
  privacyEmphasis: boolean // privacy explanations + trust cues up front
  tutorial: boolean // first-run walkthrough
  autoAdapt: boolean // let the adaptation engine change the interface (controllability, paper [43])
  mutedRules: string[] // rules the user said "don't do this again" to
}

export const TEXT_SCALES = [1, 1.15, 1.3, 1.5] as const
export const TAP_SIZES = { 1: 52, 2: 60, 3: 72 } as const

export const STANDARD_PREFS: Prefs = {
  textSize: 0, highContrast: false, buttonLevel: 1, labels: false, layer: 3, guided: false, hints: false, hintDelayMs: 0,
  touchAssist: false, tremorFilter: false, readAloud: false, autoRead: false, voiceSearch: false, feedback: false,
  privacyEmphasis: false, tutorial: false, autoAdapt: false, mutedRules: [],
}

const BASE_B: Prefs = {
  textSize: 1, highContrast: false, buttonLevel: 2, labels: true, layer: 2, guided: false, hints: true, hintDelayMs: 12000,
  touchAssist: false, tremorFilter: false, readAloud: true, autoRead: false, voiceSearch: true, feedback: true,
  privacyEmphasis: false, tutorial: false, autoAdapt: true, mutedRules: [],
}

// Order = tie-break priority for the primary category.
export const CATEGORIES = ['cognitive', 'dexterity', 'vision', 'privacy', 'novice'] as const
export type Category = typeof CATEGORIES[number]
export type Score = 0 | 1 | 2 // 0 = no, 1 = sometimes, 2 = yes (novice: 2 = never uses ride apps)
export type Answers = Record<Category, Score>

export function classify(a: Answers): { categories: Category[]; primary: Category | 'experienced' } {
  const categories = CATEGORIES.filter(c => a[c] >= 1)
  const primary = categories.length ? categories.reduce((best, c) => (a[c] > a[best] ? c : best)) : 'experienced'
  return { categories, primary }
}

// Multi-label: every flagged category adds its adaptations; when two touch the same setting, the stronger wins.
export function prefsFor(a: Answers | null): Prefs {
  const p: Prefs = { ...BASE_B }
  if (!a) return p
  if (!classify(a).categories.length) return { ...p, layer: 3 } // experienced older adult
  if (a.cognitive) Object.assign(p, { layer: 1, guided: a.cognitive === 2, hintDelayMs: 8000, autoRead: a.cognitive === 2 })
  if (a.dexterity) Object.assign(p, { buttonLevel: 3, touchAssist: true, tremorFilter: a.dexterity === 2 })
  if (a.vision) Object.assign(p, {
    textSize: Math.max(p.textSize, a.vision === 2 ? 3 : 2),
    highContrast: p.highContrast || a.vision === 2,
    autoRead: p.autoRead || a.vision === 2,
  })
  if (a.privacy) p.privacyEmphasis = true
  if (a.novice) Object.assign(p, {
    tutorial: true,
    layer: Math.min(p.layer, a.novice === 2 ? 1 : 2),
    guided: p.guided || a.novice === 2,
  })
  return p
}

export const encodeAnswers = (a: Answers) => CATEGORIES.map(c => `${c}=${a[c]}`).join(';')
export function decodeAnswers(s: string): Answers | null {
  const m = Object.fromEntries(s.split(';').map(kv => kv.split('=')).filter(kv => kv.length === 2).map(([k, v]) => [k, Number(v)]))
  return CATEGORIES.every(c => [0, 1, 2].includes(m[c])) ? (m as Answers) : null
}

// ── per-participant storage of Version B prefs (they persist across tasks: the interface "learns")
const KEY = 'hci-prefs-v1'
const all = (): Record<string, Prefs> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } }
export const loadPrefs = (pid: string, a: Answers | null): Prefs => ({ ...prefsFor(a), ...all()[pid] })
export function savePrefs(pid: string, p: Prefs) { localStorage.setItem(KEY, JSON.stringify({ ...all(), [pid]: p })) }
export function clearPrefs() { localStorage.removeItem(KEY) }
