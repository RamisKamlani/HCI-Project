import { useCallback, useEffect, useRef, useState } from 'react'
import { AppCtx, Icon, NEW_RIDE, useLongPress, type Ctx, type Ride, type ScreenId } from './ui'
import Home from './screens/Home'
import { GuidedPlace, LocationList, Privacy, Where } from './screens/Locations'
import { RideType, Confirm, RideAndConfirm, GuidedRide, GuidedConfirm, Scheduled } from './screens/Ride'
import PrivacyCenter from './screens/PrivacyCenter'
import HelpSheet from './screens/Help'
import { Driver, Complete } from './screens/Driver'
import Settings from './screens/Settings'
import { Account, Activity } from './screens/Account'
import { feedback } from './assist'
import { ResearcherPanel, Screener, SusForm, TaskDone, TaskIntro, TlxForm } from './Researcher'
import { endTask, enterScreen, exportFiles, getParticipant, getSession, log, logSeq, onLog, pointerStarted, recordTap, saveParticipant, saveSus, saveTlx, startTask, updateSession, type Session } from './logger'
import { STANDARD_PREFS, TAP_SIZES, TEXT_SCALES, classify, decodeAnswers, encodeAnswers, loadPrefs, prefsFor, savePrefs, type Prefs } from './prefs'
import { tr } from './i18n'
import { arrow, nameIn, placeArea, placeName, pkr } from './data'
import { TASK_SETS, type TaskId } from './tasks'
import { ASSIST_PX, AdaptationEngine, TREMOR_MS, hintTarget, type Action } from './adaptation'
import { AdaptBanner, type AdaptState } from './screens/AdaptBanner'

// Nearest visible, enabled participant control to a point (0 = inside it). When a dialog/sheet is open,
// only its own controls count. Used for touch assist and for classifying near misses (R1).
function nearestControl(x: number, y: number): { el: HTMLElement; id: string; dist: number } | null {
  const scope = [...document.querySelectorAll('.app .scrim')].at(-1) ?? document.querySelector('.app')
  let best: { el: HTMLElement; id: string; dist: number } | null = null
  scope?.querySelectorAll<HTMLElement>('[data-id]').forEach(el => {
    if (el.closest('[data-researcher]') || (el as HTMLButtonElement).disabled) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    const dist = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))
    if (!best || dist < best.dist) best = { el, id: el.dataset.id!, dist }
  })
  return best
}

type Overlay = { kind: 'none' } | { kind: 'panel' } | { kind: 'intro'; id: TaskId } | { kind: 'done' } | { kind: 'sus' } | { kind: 'tlx' } | { kind: 'screener' }

const prefsOf = (pid: string) => loadPrefs(pid, decodeAnswers(getParticipant(pid).screener))

export default function App() {
  const [session, setSession] = useState(getSession)
  const profile = session.profile // locked: only the researcher panel changes it
  const [overlay, setOverlay] = useState<Overlay>(
    new URLSearchParams(window.location.search).has('researcher') ? { kind: 'panel' } : { kind: 'none' })
  const [undo, setUndo] = useState<{ msg: string; fn: () => void; ms: number; id: number } | null>(null)
  const [stack, setStack] = useState<ScreenId[]>(['home'])
  const [ride, setRideState] = useState<Ride>(NEW_RIDE)
  const [location, setLocation] = useState<Ctx['location']>('unknown')
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [adapt, setAdapt] = useState<AdaptState | null>(null)
  const screen = stack[stack.length - 1]

  const patchSession = (p: Partial<Session>) => setSession(updateSession(p))
  const syncSession = () => setSession(getSession())

  // Version B prefs belong to the participant and persist across tasks (the interface "learns").
  const [prefsB, setPrefsB] = useState<Prefs>(() => prefsOf(session.participantId))
  useEffect(() => { setPrefsB(prefsOf(session.participantId)); setAdapt(null); pendingOffer.current = null }, [session.participantId])
  const prefs = profile === 'B' ? prefsB : STANDARD_PREFS
  const lang = session.lang

  // Reads the latest prefs through a ref: the adaptation engine calls this from outside React's render cycle.
  const prefsRef = useRef(prefsB)
  prefsRef.current = prefsB
  function setPrefs(patch: Partial<Prefs>, source: 'user' | 'adaptation' | 'undo' = 'user') {
    const cur = prefsRef.current
    const changed = (Object.keys(patch) as (keyof Prefs)[]).filter(k => JSON.stringify(patch[k]) !== JSON.stringify(cur[k]))
    if (getSession().profile !== 'B' || !changed.length) return
    changed.forEach(k => log('prefs_changed', { targetId: k, detail: `${cur[k]}->${patch[k]};${source}` }))
    const next = { ...cur, ...patch }
    prefsRef.current = next
    setPrefsB(next)
    savePrefs(getSession().participantId, next)
  }

  // Prefs → design tokens (sizes come from tokens.css; B scales them).
  useEffect(() => {
    const el = document.documentElement
    el.dataset.profile = profile
    el.dataset.contrast = prefs.highContrast ? 'high' : 'normal'
    el.lang = lang
    el.dir = lang === 'ur' ? 'rtl' : 'ltr'
    el.style.setProperty('--scale', String(TEXT_SCALES[prefs.textSize]))
    if (profile === 'B') el.style.setProperty('--tap', `${TAP_SIZES[prefs.buttonLevel]}px`)
    else el.style.removeProperty('--tap')
  }, [profile, lang, prefs.textSize, prefs.highContrast, prefs.buttonLevel])

  const undoTimer = useRef<number>(undefined)
  const showUndo = useCallback((msg: string, fn: () => void, ms = 8000) => {
    setUndo({ msg, fn, ms, id: Date.now() })
    clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => setUndo(null), ms)
  }, [])

  const pop = useCallback(() => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)), [])
  const back = useCallback((source: 'app' | 'browser' = 'app') => {
    log('back', { detail: source })
    // A booked/finished ride can't be "backed" out of; the press is still logged as a back attempt.
    if (screen === 'driver' || screen === 'complete') return
    pop()
  }, [screen, pop])

  // Browser / Android back: keep one sentinel history entry and route popstate into back().
  const backRef = useRef(back)
  backRef.current = back
  useEffect(() => {
    history.pushState({ sentinel: true }, '')
    const onPop = () => { history.pushState({ sentinel: true }, ''); backRef.current('browser') }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const toastTimer = useRef<number>(undefined)
  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2500)
  }, [])

  // ── Adaptation engine (adaptation.ts). B: transparent adaptations. A: shadow mode, logs only.
  const engine = useRef(new AdaptationEngine(profile === 'A'))
  useEffect(() => { engine.current = new AdaptationEngine(profile === 'A') }, [profile, session.participantId])
  const live = useRef({ prefs, profile, screen, ride, busy: false })
  live.current = { prefs, profile, screen, ride, busy: overlay.kind !== 'none' || helpOpen }

  const handle = useRef((_a: Action, _queued = false) => {})
  // R6 fires as a task ends (behind the "task finished" screen): hold it and offer it when the next task starts.
  const pendingOffer = useRef<Action | null>(null)
  handle.current = (a: Action, queued = false) => {
    if (live.current.profile === 'A') return log('adaptation_would_apply', { targetId: a.rule, detail: a.kind })
    if (a.rule === 'R6' && !queued) { pendingOffer.current = a; return }
    if (a.kind === 'hint' && !hintTarget(a.screen, !!live.current.ride.rideType)) return
    if (a.kind === 'apply') setPrefs(a.patch, 'adaptation')
    log(a.kind === 'offer' ? 'adaptation_offered' : a.kind === 'hint' ? 'hint_shown' : 'adaptation_applied',
      { targetId: a.rule, detail: a.kind === 'explain' ? a.errorId : a.kind === 'hint' ? a.screen : JSON.stringify(a.patch) })
    setAdapt({ action: a, id: Date.now() })
  }
  // Remember what R1 changed so Undo can restore it.
  const undoPatch = useRef<Partial<Prefs>>({})
  useEffect(() => onLog(e => {
    const before = prefsRef.current
    const a = engine.current.event(e, live.current.prefs)
    if (!a) return
    if (a.kind === 'apply') undoPatch.current = Object.fromEntries(Object.keys(a.patch).map(k => [k, before[k as keyof Prefs]]))
    handle.current(a)
  }), [])

  // R2: hesitation. Re-armed by every touch and screen change; skipped while an overlay is open.
  const idleTimer = useRef<number>(undefined)
  const armIdle = useCallback(() => {
    clearTimeout(idleTimer.current)
    const delay = engine.current.hintDelay(live.current.prefs)
    if (!delay) return
    idleTimer.current = window.setTimeout(() => {
      const L = live.current
      if (L.busy || !hintTarget(L.screen, !!L.ride.rideType)) return
      const a = engine.current.idle(L.screen, L.prefs)
      if (a) handle.current(a)
    }, delay)
  }, [])
  useEffect(() => { armIdle(); return () => clearTimeout(idleTimer.current) }, [screen, overlay.kind, helpOpen, armIdle])

  // A hint belongs to its screen; drop it when the screen changes. Highlight its target while visible.
  useEffect(() => { setAdapt(cur => (cur?.action.kind === 'hint' ? null : cur)) }, [screen])
  useEffect(() => {
    if (adapt?.action.kind !== 'hint') return
    const target = hintTarget(adapt.action.screen, !!ride.rideType)
    const el = target && document.querySelector<HTMLElement>(target.selector)
    el?.classList.add('hint-target')
    return () => el?.classList.remove('hint-target')
  }, [adapt, ride.rideType])

  useEffect(() => { enterScreen(screen) }, [screen])

  // Global tap logging. A tap = pointerdown→pointerup with <10px movement (so scroll gestures aren't taps;
  // a touch scroll fires pointercancel instead of pointerup). Researcher UI is excluded.
  useEffect(() => {
    let down: { x: number; y: number; el: Element } | null = null
    let lastUp = { id: '', t: 0 }
    let suppressClick = false
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element
      pointerStarted()
      down = el.closest('[data-researcher]') ? null : { x: e.clientX, y: e.clientY, el }
      if (down) armIdle()
    }
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return void (down = null)
      const P = live.current.prefs
      const hit = down.el.closest('[data-id]') ?? down.el.closest('label')?.querySelector('[data-id]')
      const id = hit?.getAttribute('data-id') ?? null
      const box = document.querySelector('.app')!.getBoundingClientRect() // coords relative to the phone frame
      const x = Math.round(down.x - box.left), y = Math.round(down.y - box.top)
      const now = Date.now()
      // Tremor filter (B setting): an accidental second tap on the same control is swallowed and logged separately.
      if (id && P.tremorFilter && id === lastUp.id && now - lastUp.t < TREMOR_MS) {
        log('filtered_tap', { targetId: id, x, y })
        suppressClick = true
        return void (down = null)
      }
      lastUp = { id: id ?? '', t: now }
      const fb = live.current.profile === 'B' && P.feedback
      if (id) { recordTap(id, x, y); if (fb) feedback('tap') }
      else {
        const cls = down.el.getAttribute('class')?.split(' ')[0]
        const near = nearestControl(down.x, down.y)
        recordTap(null, x, y, down.el.tagName.toLowerCase() + (cls ? `.${cls}` : ''), near ? Math.round(near.dist) : undefined)
        // Touch assist (B, paper's "bubble cursor" idea): a near miss still activates the closest control.
        // The miss stays logged as mis_tap; the help is logged as assisted_tap.
        if (P.touchAssist && near && near.dist <= ASSIST_PX) {
          log('assisted_tap', { targetId: near.id, x, y, detail: `${Math.round(near.dist)}px` })
          if (fb) feedback('tap')
          if (near.el.matches('input, select, textarea')) near.el.focus()
          else near.el.click()
        }
      }
      down = null
    }
    const onCancel = () => { down = null }
    const onClick = (e: MouseEvent) => { if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault() } }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('pointerup', onUp, true)
    document.addEventListener('pointercancel', onCancel, true)
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('pointerup', onUp, true)
      document.removeEventListener('pointercancel', onCancel, true)
      document.removeEventListener('click', onClick, true)
    }
  }, [])

  // A reload mid-task is worth knowing about when reading the data.
  useEffect(() => { log('app_reload') }, [])

  function resetApp() {
    setStack(['home']); setRideState(NEW_RIDE); setLocation('unknown'); setUndo(null); setToastMsg(null); setHelpOpen(false); setAdapt(null)
  }

  // Task end detection: check the running task's goal on every ride change.
  useEffect(() => {
    const t = session.task
    if (t && TASK_SETS[session.taskSet].find(x => x.id === t.id)?.goal(ride)) {
      endTask('task_complete'); syncSession(); setOverlay({ kind: 'done' })
    }
  }, [ride])

  const openPanel = () => setOverlay({ kind: 'panel' })
  const hotspot = useLongPress(openPanel)

  const ctx: Ctx = {
    profile, screen, ride, location, setLocation, toast, pop, back, showUndo, openPanel,
    prefs, setPrefs, lang,
    openHelp: () => setHelpOpen(true),
    t: (k, v) => tr(lang, k, v),
    pn: id => placeName(id, lang),
    pa: id => placeArea(id, lang),
    money: n => pkr(n, lang),
    arr: arrow(lang),
    nm: o => nameIn(o, lang),
    setRide: patch => setRideState(r => ({ ...r, ...patch })),
    go: s => setStack(st => [...st, s]),
    reset: (to, r) => { setStack(to); if (r) setRideState(r) },
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        {adapt && profile === 'B' && (
          <AdaptBanner state={adapt}
            onOk={() => setAdapt(null)}
            onUndo={() => { setPrefs(undoPatch.current, 'undo'); log('adaptation_undone', { targetId: adapt.action.rule }); setAdapt(null); toast(tr(lang, 'ad.undone')) }}
            onMute={() => {
              setPrefs({ mutedRules: [...prefsRef.current.mutedRules, adapt.action.rule] })
              log('adaptation_muted', { targetId: adapt.action.rule }); setAdapt(null); toast(tr(lang, 'ad.muted'))
            }}
            onDecline={() => { log('adaptation_declined', { targetId: adapt.action.rule }); setAdapt(null) }}
            onAccept={() => {
              const a = adapt.action
              if (a.kind !== 'offer') return
              setPrefs(a.patch, 'adaptation')
              log('adaptation_accepted', { targetId: a.rule })
              setAdapt(null)
              // Switching to step-by-step mid-booking: continue at the matching guided step.
              if (a.rule === 'R3' && (screen === 'where' || screen === 'ride'))
                setStack(s => [...s.slice(0, -1), screen === 'ride' ? 'g-ride' : !ride.pickup ? 'g-pickup' : !ride.destination ? 'g-dest' : 'g-ride'])
            }} />
        )}
        {screen === 'home' && <Home />}
        {screen === 'pickup' && <LocationList kind="pickup" />}
        {screen === 'destination' && <LocationList kind="destination" />}
        {screen === 'ride-type' && <RideType />}
        {screen === 'confirm' && <Confirm />}
        {screen === 'where' && <Where />}
        {screen === 'privacy' && <Privacy />}
        {screen === 'ride' && <RideAndConfirm />}
        {screen === 'driver' && <Driver />}
        {screen === 'complete' && <Complete />}
        {screen === 'settings' && <Settings />}
        {screen === 'g-pickup' && <GuidedPlace kind="pickup" />}
        {screen === 'g-dest' && <GuidedPlace kind="destination" />}
        {screen === 'g-ride' && <GuidedRide />}
        {screen === 'g-confirm' && <GuidedConfirm />}
        {screen === 'scheduled' && <Scheduled />}
        {screen === 'privacy-center' && <PrivacyCenter />}
        {screen === 'activity' && <Activity />}
        {screen === 'account' && <Account />}
        {helpOpen && <HelpSheet onClose={() => setHelpOpen(false)} />}
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
        {undo && (
          <div className="undo-bar" role="status" key={undo.id}>
            <span className="undo-timer" style={{ animationDuration: `${undo.ms}ms` }} />
            <span>{undo.msg}</span>
            <button data-id="btn-undo" onClick={() => { log('undo', { detail: undo.msg }); undo.fn(); setUndo(null); clearTimeout(undoTimer.current) }}>
              <Icon name="undo" /><span>{tr(lang, 'ad.undo')}</span>
            </button>
          </div>
        )}

        {/* Invisible top-right corner: long-press opens the researcher panel from any screen */}
        <div className="rp-hotspot" data-researcher aria-hidden="true" {...hotspot} />

        {overlay.kind === 'panel' && (
          <ResearcherPanel
            session={session}
            onPatch={p => { patchSession(p); if (p.profile && p.profile !== profile) resetApp() }}
            onStart={id => setOverlay({ kind: 'intro', id })}
            onFail={() => { endTask('task_failed'); syncSession(); resetApp(); setOverlay({ kind: 'done' }) }}
            onSimulateArrival={() => {
              if (ride.status !== 'booked') return alert('No booked ride to complete.')
              setRideState(r => ({ ...r, status: 'complete' })); setStack(['complete']); setOverlay({ kind: 'none' })
            }}
            onCleared={() => { syncSession(); resetApp() }}
            onExport={exportFiles}
            onSus={() => setOverlay({ kind: 'sus' })}
            onTlx={() => setOverlay({ kind: 'tlx' })}
            onScreener={() => setOverlay({ kind: 'screener' })}
            onResetPrefs={() => {
              const p = prefsFor(decodeAnswers(getParticipant(session.participantId).screener))
              savePrefs(session.participantId, p); setPrefsB(p)
            }}
            onClose={() => setOverlay({ kind: 'none' })}
          />
        )}
        {overlay.kind === 'intro' && (
          <TaskIntro id={overlay.id}
            lang={lang} instruction={(t => (lang === 'ur' ? t.ur : t.instruction))(TASK_SETS[session.taskSet].find(t => t.id === overlay.id)!)}
            onStart={() => {
              resetApp(); startTask(overlay.id); syncSession(); setOverlay({ kind: 'none' })
              const offer = pendingOffer.current
              pendingOffer.current = null
              if (offer) handle.current(offer, true)
            }}
            onCancel={openPanel} />
        )}
        {overlay.kind === 'done' && <TaskDone lang={lang} onSeq={logSeq} onContinue={openPanel} />}
        {overlay.kind === 'screener' && (
          <Screener initialLang={lang} onCancel={openPanel} onDone={(a, l) => {
            const { categories, primary } = classify(a)
            saveParticipant(session.participantId, { screener: encodeAnswers(a), categories: categories.join(';'), primaryCategory: primary })
            const p = prefsFor(a)
            savePrefs(session.participantId, p); setPrefsB(p)
            patchSession({ lang: l }); openPanel()
          }} />
        )}
        {overlay.kind === 'tlx' && (
          <TlxForm lang={lang} profile={profile} onDone={v => { saveTlx(v); openPanel() }} onCancel={openPanel} />
        )}
        {overlay.kind === 'sus' && (
          <SusForm lang={lang} profile={profile} onDone={a => { saveSus(a); openPanel() }} onCancel={openPanel} />
        )}
      </div>
    </AppCtx.Provider>
  )
}
