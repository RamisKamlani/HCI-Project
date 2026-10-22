import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { log, skipNextTap } from './logger'
import { ERRORS, type ErrorId, type RideTypeId } from './data'

export type Profile = 'A' | 'B'
export type ScreenId = 'home' | 'pickup' | 'destination' | 'where' | 'ride-type' | 'confirm' | 'ride' | 'privacy' | 'driver' | 'complete'

export interface Ride {
  pickup: string | null
  destination: string | null
  rideType: RideTypeId | null
  status: 'draft' | 'booked' | 'cancelled' | 'complete'
  destHistory: string[] // every destination chosen, in order (used by task goals)
  driverAssigned: boolean
  editing: 'pickup' | 'destination' | null // picker opened from the confirm step; return there after choosing
}
export const NEW_RIDE: Ride = { pickup: null, destination: null, rideType: null, status: 'draft', destHistory: [], driverAssigned: false, editing: null }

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
  textSize: number // 0 | 1 | 2 → A / A+ / A++ (Profile B)
  setTextSize: (n: number) => void
  openPanel: () => void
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
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

// Strategy 4: icon-only in A (label is aria only), icon + visible text in B.
// `text` = shorter visible label when the aria label is long.
export function IconBtn({ id, icon, label, text, onClick, className = '' }: { id: string; icon: IconName; label: string; text?: string; onClick: () => void; className?: string }) {
  const { profile } = useApp()
  return (
    <button data-id={id} className={`icon-btn ${className}`} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
      {profile === 'B' && <span>{text ?? label}</span>}
    </button>
  )
}

export function ErrorMsg({ id }: { id: ErrorId }) {
  const { profile } = useApp()
  useEffect(() => log('error_shown', { detail: id }), [id])
  return (
    <p className="error" role="alert" data-error={id}>
      {profile === 'B' && <Icon name="alert" />}
      <span>{ERRORS[id][profile === 'B' ? 'b' : 'a']}</span>
    </p>
  )
}

export function Header({ title, noBack }: { title: string; noBack?: boolean }) {
  const { back } = useApp()
  return (
    <header className="header">
      {!noBack && <IconBtn id="btn-back" icon="back" label="Back" onClick={() => back('app')} />}
      <h1>{title}</h1>
    </header>
  )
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

// Profile B, strategy 1: in-app text size control
export function TextSizeControl() {
  const { textSize, setTextSize } = useApp()
  return (
    <div className="text-size" role="group" aria-label="Text size">
      <span>Text size</span>
      {['A', 'A+', 'A++'].map((l, i) => (
        <button key={l} data-id={`text-size-${i}`} aria-pressed={textSize === i}
          className={textSize === i ? 'on' : ''} onClick={() => setTextSize(i)}>{l}</button>
      ))}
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
