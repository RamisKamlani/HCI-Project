// Assistive technology – paper strategy 6 (integrating assistive technology: voice, audio, multimodal feedback).
// Everything is feature-detected; when a capability is missing the app silently falls back to the visual UI.
import { PLACES, PLACE_UR } from './data'
import type { Lang } from './i18n'

// ── Read-aloud (speechSynthesis works offline with the phone's built-in voices)
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, lang: Lang): boolean {
  if (!canSpeak() || !text.trim()) return false
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const want = lang === 'ur' ? ['ur-PK', 'ur'] : ['en-PK', 'en-IN', 'en-GB', 'en']
  const voices = synth.getVoices()
  const voice = want.map(w => voices.find(v => v.lang.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? (lang === 'ur' ? 'ur-PK' : 'en-GB')
  u.rate = 0.9 // a little slower than default for older listeners
  synth.speak(u)
  return true
}
export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel() }

// ── Voice search (SpeechRecognition: needs internet in Chrome; offline → 'network' error → typing fallback)
type Recognition = {
  lang: string; maxAlternatives: number; interimResults: boolean
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: (e: { error: string }) => void; onend: () => void; start: () => void; abort: () => void
}
const Rec = () => (window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition })
export const canListen = () => typeof window !== 'undefined' && !!(Rec().SpeechRecognition || Rec().webkitSpeechRecognition)

export type ListenError = 'unsupported' | 'offline' | 'denied' | 'nothing'
export function listen(lang: Lang): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const C = Rec().SpeechRecognition ?? Rec().webkitSpeechRecognition
    if (!C) return reject('unsupported' satisfies ListenError)
    if (!navigator.onLine) return reject('offline' satisfies ListenError)
    const r = new C()
    r.lang = lang === 'ur' ? 'ur-PK' : 'en-PK'
    r.maxAlternatives = 4
    r.interimResults = false
    let done = false
    r.onresult = e => { done = true; resolve([...Array.from(e.results[0])].map(a => a.transcript)) }
    r.onerror = e => {
      done = true
      reject((e.error === 'network' ? 'offline' : e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : 'nothing') satisfies ListenError)
    }
    r.onend = () => { if (!done) reject('nothing' satisfies ListenError) }
    r.start()
  })
}

// ── Place matching for voice input: English, Roman Urdu and Urdu script, tolerant of small mishearings
const ALIASES: Record<string, string[]> = {
  home: ['home', 'my home', 'house', 'ghar', 'mera ghar', 'گھر'],
  work: ['work', 'office', 'my office', 'daftar', 'دفتر'],
  dolmen: ['dolmen', 'dolmen mall', 'dolman mall', 'dolmen clifton', 'ڈولمن', 'ڈولمن مال'],
  airport: ['airport', 'jinnah airport', 'jinnah international airport', 'hawai adda', 'hawai ada', 'ایئرپورٹ', 'ائیرپورٹ', 'ہوائی اڈہ'],
  saddar: ['saddar', 'sadar', 'empress market', 'صدر', 'ایمپریس مارکیٹ'],
  'tariq-road': ['tariq road', 'tarik road', 'tariq', 'طارق روڈ'],
  'lucky-one': ['lucky one', 'lucky one mall', 'lucky mall', 'لکی ون', 'لکی ون مال'],
  'clifton-beach': ['clifton beach', 'sea view', 'seaview', 'beach', 'sahil', 'کلفٹن بیچ', 'سی ویو', 'ساحل'],
  'boat-basin': ['boat basin', 'بوٹ بیسن'],
  'cantt-station': ['cantt station', 'cant station', 'cantonment station', 'railway station', 'karachi cantt', 'کینٹ اسٹیشن', 'کینٹ سٹیشن', 'ریلوے اسٹیشن'],
  'port-grand': ['port grand', 'پورٹ گرینڈ'],
  'frere-hall': ['frere hall', 'freer hall', 'frere', 'فریئر ہال', 'فریر ہال'],
  mazar: ['mazar', 'mazar e quaid', 'mazar-e-quaid', 'quaid ka mazar', 'quaid mazar', 'مزار قائد', 'مزارِ قائد', 'قائد کا مزار'],
  ku: ['karachi university', 'university of karachi', 'jamia karachi', 'جامعہ کراچی', 'کراچی یونیورسٹی'],
  zamzama: ['zamzama', 'zamzama park', 'زمزمہ', 'زمزمہ پارک'],
  bahadurabad: ['bahadurabad', 'bahadrabad', 'bahadurabad chowrangi', 'بہادرآباد', 'بہادر آباد'],
  nazimabad: ['nazimabad', 'nazimabad number 7', 'ناظم آباد'],
}
// Every place also matches its own English and Urdu name.
for (const p of PLACES) ALIASES[p.id] = [...new Set([...(ALIASES[p.id] ?? []), p.name, PLACE_UR[p.id]].filter(Boolean))]

export const norm = (s: string) => s.normalize('NFC').toLowerCase()
  .replace(/[ً-ٰٟ]/g, '') // Urdu/Arabic diacritics (zer, zabar, …)
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

// Score of one alias against one transcript: exact containment beats fuzzy similarity; longer aliases are more specific.
function score(alias: string, heard: string): number {
  const a = norm(alias), h = norm(heard)
  if (!a || !h) return 0
  if (` ${h} `.includes(` ${a} `)) return 1 + a.length / 100
  const n = a.split(' ').length, words = h.split(' ')
  let best = 0
  for (let i = 0; i + n <= words.length; i++) {
    const w = words.slice(i, i + n).join(' ')
    best = Math.max(best, 1 - lev(a, w) / Math.max(a.length, w.length))
  }
  return best
}

export const MATCH_THRESHOLD = 0.75
export function matchPlace(transcripts: string[]): string | null {
  let best: { id: string; s: number } | null = null
  for (const t of transcripts)
    for (const [id, aliases] of Object.entries(ALIASES))
      for (const a of aliases) {
        const s = score(a, t)
        if (s >= MATCH_THRESHOLD && (!best || s > best.s)) best = { id, s }
      }
  return best?.id ?? null
}

// ── Multimodal feedback: short WebAudio tones + vibration (Android; iOS ignores vibrate)
let ctx: AudioContext | null = null
const TONES = { tap: [[880, 0.04]], success: [[660, 0.09], [990, 0.14]], error: [[220, 0.22]] } as const
const BUZZ = { tap: 12, success: [30, 40, 30], error: [90, 50, 90] } as const
export type Feedback = keyof typeof TONES
export function feedback(kind: Feedback) {
  try {
    ctx ??= new AudioContext()
    let t = ctx.currentTime
    for (const [freq, dur] of TONES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = freq
      o.type = kind === 'error' ? 'square' : 'sine'
      g.gain.setValueAtTime(kind === 'tap' ? 0.05 : 0.12, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(g).connect(ctx.destination)
      o.start(t); o.stop(t + dur)
      t += dur
    }
  } catch { /* no audio: vibration/visual feedback still apply */ }
  navigator.vibrate?.(BUZZ[kind] as number | number[])
}
