import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { log, skipNextTap } from './logger'
import type { ErrorId, RideTypeId, Schedule } from './data'
import { ALL_KEYS, tr, type Lang, type StrKey, type Vars } from './i18n'
import { feedback, speak } from './assist'
import type { Prefs } from './prefs'

export type Profile = 'A' | 'B'
export type ScreenId = 'home' | 'pickup' | 'destination' | 'where' | 'ride-type' | 'confirm' | 'ride' | 'privacy' | 'driver' | 'complete'
  | 'settings' | 'g-pickup' | 'g-dest' | 'g-ride' | 'g-confirm' | 'scheduled' | 'privacy-center' | 'activity' | 'account'

export interface Ride {
  pickup: string | null
  destination: string | null
  rideType: RideTypeId | null
  status: 'draft' | 'booked' | 'cancelled' | 'complete'
  destHistory: string[] // every destination chosen, in order (used by task goals)
  driverAssigned: boolean
  editing: 'pickup' | 'destination' | null // picker opened from the confirm step; return there after choosing
  scheduledFor: Schedule
  sharedWith: string | null // contact id
}
export const NEW_RIDE: Ride = {
  pickup: null, destination: null, rideType: null, status: 'draft', destHistory: [], driverAssigned: false, editing: null,
  scheduledFor: 'now', sharedWith: null,
}

// First booking step: A = separate pickup screen; B = merged "Where" screen, or the step-by-step wizard.
export const startScreen = (profile: Profile, guided: boolean): ScreenId => (profile === 'A' ? 'pickup' : guided ? 'g-pickup' : 'where')

export interface Ctx {
  profile: Profile
  screen: ScreenId
  ride: Ride
  setRide: (patch: Partial<Ride>) => void
  go: (s: ScreenId) => void
  pop: () => void // programmatic return, not a user "back"
  back: (source?: 'app' | 'browser') => void // user pressed back (logged)
  reset: (to: ScreenId[], ride?: Ride) => void
  toast: (msg: string) => void
  location: 'unknown' | 'allowed' | 'denied'
  setLocation: (v: 'allowed' | 'denied') => void
  showUndo: (msg: string, undo: () => void, ms?: number) => void
  prefs: Prefs // effective prefs: STANDARD_PREFS in A, the participant's adaptive prefs in B
  setPrefs: (patch: Partial<Prefs>, source?: 'user' | 'adaptation') => void
  lang: Lang
  t: (key: StrKey, vars?: Vars) => string
  pn: (placeId: string | null) => string // localised place name
  pa: (placeId: string | null) => string // localised area
  money: (n: number) => string
  arr: string // route arrow, flipped for right-to-left
  nm: (o: { name: string; ur?: string }) => string // localised person name
  openPanel: () => void
  openHelp: () => void
}
export const AppCtx = createContext<Ctx>(null!)
export const useApp = () => useContext(AppCtx)

const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  work: 'M3 7h18v13H3zM8 7V4h8v3',
  pin: 'M12 21s-7-7-7-12a7 7 0 0114 0c0 5-7 12-7 12zM12 11a2 2 0 100-4 2 2 0 000 4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
  phone: 'M5 4h4l2 5-3 2a11 11 0 005 5l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 6a2 2 0 012-2',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  list: 'M4 6h16M4 12h16M4 18h16',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  tag: 'M3 12V3h9l9 9-9 9zM8 8h.01',
  plus: 'M12 5v14M5 12h14',
  locate: 'M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v3M12 19v3M2 12h3M19 12h3M12 14a2 2 0 100-4 2 2 0 000 4',
  bike: 'M5 18a3 3 0 100-6 3 3 0 000 6zM19 18a3 3 0 100-6 3 3 0 000 6zM5 15l4-7h6l4 7M9 8l3 7',
  car: 'M3 16v-4l2-5h14l2 5v4zM3 16v2h3v-2M18 16v2h3v-2M7 13h.01M17 13h.01',
  cash: 'M2 7h20v10H2zM12 14a2 2 0 100-4 2 2 0 000 4',
  check: 'M5 12l5 5 9-10',
  alert: 'M12 3l10 18H2zM12 10v4M12 17h.01',
  chevron: 'M6 9l6 6 6-6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6',
  hand: 'M8 13V5a1.5 1.5 0 013 0v6M11 11V4a1.5 1.5 0 013 0v7M14 11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7 6 6 0 01-5-3l-2-4a1.5 1.5 0 012.5-1.5L8 14',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4',
  minus: 'M5 12h14',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2',
  plane: 'M2 13l20-8-6 16-4-6zM12 15l4-10',
  train: 'M6 3h12v12H6zM6 10h12M9 18l-2 3M15 18l2 3M9 13h.01M15 13h.01',
  wave: 'M2 10c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-1.5 5 0M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-1.5 5 0',
  landmark: 'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-7 10 7z',
  shop: 'M4 9l1-5h14l1 5M4 9h16v11H4zM9 20v-6h6v6',
  share: 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  refresh: 'M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12',
  mic: 'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v3',
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

// Labelled icons: icon-only in A (label is aria only); visible words in B unless the user turned them off.
// `text` = shorter visible label when the aria label is long.
export function IconBtn({ id, icon, label, text, onClick, className = '' }: { id: string; icon: IconName; label: string; text?: string; onClick: () => void; className?: string }) {
  const { prefs } = useApp()
  return (
    <button data-id={id} className={`icon-btn ${className}`} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
      {prefs.labels && <span>{text ?? label}</span>}
    </button>
  )
}

export function ErrorMsg({ id }: { id: ErrorId }) {
  const { profile, prefs, lang } = useApp()
  useEffect(() => {
    log('error_shown', { detail: id })
    if (profile === 'B' && prefs.feedback) feedback('error')
    if (profile === 'B' && prefs.autoRead) speak(tr(lang, `err.${id}.b` as StrKey), lang)
  }, [id])
  return (
    <p className="error" role="alert" data-error={id}>
      {profile === 'B' && <Icon name="alert" />}
      <span>{tr(lang, `err.${id}.${profile === 'B' ? 'b' : 'a'}` as StrKey)}</span>
    </p>
  )
}

// B adds a labelled Help button on every screen (explicit help; recognition over recall)
// and, when enabled, Read aloud (assistive technology). Guided steps can speak their question on arrival.
export function Header({ title, noBack, autoSpeak }: { title: string; noBack?: boolean; autoSpeak?: boolean }) {
  const { back, profile, prefs, openHelp, t } = useApp()
  const read = useReadAloud()
  useEffect(() => { if (autoSpeak && profile === 'B' && prefs.autoRead) read(title) }, [title])
  return (
    <header className="header">
      {!noBack && <IconBtn id="btn-back" icon="back" label={t('common.back')} onClick={() => back('app')} />}
      <h1>{title}</h1>
      {profile === 'B' && prefs.readAloud && <IconBtn id="btn-read-aloud" icon="volume" label={t('tts.read')} onClick={() => read()} className="help-btn" />}
      {profile === 'B' && <IconBtn id="btn-help" icon="help" label={t('qa.help')} onClick={openHelp} className={prefs.readAloud ? '' : 'help-btn'} />}
    </header>
  )
}

// Read the current screen aloud: its heading plus the plain-language help for it (or a given text).
export function useReadAloud() {
  const { screen, lang } = useApp()
  return (text?: string) => {
    const key = `help.${screen}` as StrKey
    const heading = (document.querySelector('.screen h1')?.textContent ?? '').trim().replace(/[^.?!؟۔]$/, '$&.')
    const body = text ?? `${heading} ${tr(lang, ALL_KEYS.includes(key) ? key : 'help.default')}`
    if (speak(body, lang)) log('tts_used', { detail: screen })
  }
}

export const Screen = ({ id, children }: { id: string; children: ReactNode }) => (
  <main className="screen" data-screen={id}>{children}</main>
)

// Static stylised map. `car` animates the car marker toward the pickup pin (0..1).
export function MapView({ car, height = 220 }: { car?: number; height?: number }) {
  const cx = car === undefined ? 0 : 60 + car * 180
  return (
    <svg className="map" viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" style={{ height }} aria-hidden="true">
      <rect width="360" height="240" fill="var(--map-land)" />
      <path d="M0 200 Q90 170 160 215 T360 205 V240 H0z" fill="var(--map-water)" />
      <g stroke="var(--map-road)" strokeWidth="10" fill="none" strokeLinecap="round">
        <path d="M-10 60 L370 90" /><path d="M-10 140 L370 120" /><path d="M80 -10 L110 250" /><path d="M250 -10 L230 250" />
      </g>
      <g stroke="var(--map-road)" strokeWidth="4" fill="none">
        <path d="M0 30 L360 40" /><path d="M170 0 L180 200" /><path d="M300 0 L320 200" /><path d="M20 0 L40 190" />
      </g>
      <circle cx="240" cy="118" r="14" fill="var(--accent)" opacity=".2" />
      <circle cx="240" cy="118" r="6" fill="var(--accent)" stroke="#fff" strokeWidth="2" />
      {car !== undefined && (
        <g transform={`translate(${cx},${125 - (cx - 60) * 0.03})`}>
          <rect x="-11" y="-7" width="22" height="14" rx="4" fill="var(--fg)" />
          <rect x="-6" y="-4" width="12" height="8" rx="2" fill="#fff" opacity=".7" />
        </g>
      )}
    </svg>
  )
}

// Profile B Home: quick text-size stepper + entry to "Make the app easier" (paper strategy 2, personalised interface)
export function QuickControls() {
  const { prefs, setPrefs, go, t } = useApp()
  const size = (d: number) => setPrefs({ textSize: Math.min(3, Math.max(0, prefs.textSize + d)) as Prefs['textSize'] })
  return (
    <div className="quick-controls">
      <button data-id="btn-settings" className="settings-btn" onClick={() => go('settings')}>
        <Icon name="gear" /><span>{t('home.settings')}</span>
      </button>
      <div className="text-size" role="group" aria-label={t('home.textSize')}>
        <button data-id="text-size-down" aria-label={t('home.smaller')} disabled={prefs.textSize === 0} onClick={() => size(-1)}>A−</button>
        <button data-id="text-size-up" aria-label={t('home.bigger')} disabled={prefs.textSize === 3} onClick={() => size(1)}>A+</button>
      </div>
    </div>
  )
}

// Hold for `ms` to trigger (researcher entry points). Spread the result onto an element.
export function useLongPress(onLong: () => void, ms = 800) {
  const t = useRef<number>(undefined)
  const cancel = () => clearTimeout(t.current)
  return {
    onPointerDown: () => { cancel(); t.current = window.setTimeout(() => { skipNextTap(); onLong() }, ms) },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  }
}
