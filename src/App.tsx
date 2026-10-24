import { useCallback, useEffect, useRef, useState } from 'react'
import { AppCtx, Icon, NEW_RIDE, useLongPress, type Ctx, type Ride, type ScreenId } from './ui'
import Home from './screens/Home'
import { LocationList, Privacy, Where } from './screens/Locations'
import { RideType, Confirm, RideAndConfirm } from './screens/Ride'
import { Driver, Complete } from './screens/Driver'
import { ResearcherPanel, SusForm, TaskDone, TaskIntro } from './Researcher'
import { endTask, enterScreen, exportFiles, getSession, log, logSeq, pointerStarted, recordTap, saveSus, startTask, updateSession, type Session } from './logger'
import { TASK_SETS, type TaskId } from './tasks'
import { checkAdaptation } from './adaptation'

type Overlay = { kind: 'none' } | { kind: 'panel' } | { kind: 'intro'; id: TaskId } | { kind: 'done' } | { kind: 'sus' }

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
  const screen = stack[stack.length - 1]

  const patchSession = (p: Partial<Session>) => setSession(updateSession(p))
  const syncSession = () => setSession(getSession())

  useEffect(() => { document.documentElement.dataset.profile = profile }, [profile])
  useEffect(() => {
    document.documentElement.style.setProperty('--scale', String([1, 1.15, 1.3][session.textSize]))
  }, [session.textSize])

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

  useEffect(() => { enterScreen(screen); checkAdaptation() }, [screen])

  // Global tap logging. A tap = pointerdown→pointerup with <10px movement (so scroll gestures aren't taps;
  // a touch scroll fires pointercancel instead of pointerup). Researcher UI is excluded.
  useEffect(() => {
    let down: { x: number; y: number; el: Element } | null = null
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element
      pointerStarted()
      down = el.closest('[data-researcher]') ? null : { x: e.clientX, y: e.clientY, el }
    }
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return void (down = null)
      const hit = down.el.closest('[data-id]') ?? down.el.closest('label')?.querySelector('[data-id]')
      const box = document.querySelector('.app')!.getBoundingClientRect() // coords relative to the phone frame
      const x = Math.round(down.x - box.left), y = Math.round(down.y - box.top)
      const cls = down.el.getAttribute('class')?.split(' ')[0]
      recordTap(hit?.getAttribute('data-id') ?? null, x, y, down.el.tagName.toLowerCase() + (cls ? `.${cls}` : ''))
      down = null
    }
    const onCancel = () => { down = null }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('pointerup', onUp, true)
    document.addEventListener('pointercancel', onCancel, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('pointerup', onUp, true)
      document.removeEventListener('pointercancel', onCancel, true)
    }
  }, [])

  // A reload mid-task is worth knowing about when reading the data.
  useEffect(() => { log('app_reload') }, [])

  function resetApp() {
    setStack(['home']); setRideState(NEW_RIDE); setLocation('unknown'); setUndo(null); setToastMsg(null)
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
    textSize: session.textSize,
    setTextSize: n => { log('text_size_change', { detail: `${session.textSize}->${n}` }); patchSession({ textSize: n }) },
    setRide: patch => setRideState(r => ({ ...r, ...patch })),
    go: s => setStack(st => [...st, s]),
    reset: (to, r) => { setStack(to); if (r) setRideState(r) },
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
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
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
        {undo && (
          <div className="undo-bar" role="status" key={undo.id}>
            <span className="undo-timer" style={{ animationDuration: `${undo.ms}ms` }} />
            <span>{undo.msg}</span>
            <button data-id="btn-undo" onClick={() => { log('undo', { detail: undo.msg }); undo.fn(); setUndo(null); clearTimeout(undoTimer.current) }}>
              <Icon name="undo" /><span>Undo</span>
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
            onClose={() => setOverlay({ kind: 'none' })}
          />
        )}
        {overlay.kind === 'intro' && (
          <TaskIntro id={overlay.id}
            instruction={TASK_SETS[session.taskSet].find(t => t.id === overlay.id)!.instruction}
            onStart={() => { resetApp(); startTask(overlay.id); syncSession(); setOverlay({ kind: 'none' }) }}
            onCancel={openPanel} />
        )}
        {overlay.kind === 'done' && <TaskDone onSeq={logSeq} onContinue={openPanel} />}
        {overlay.kind === 'sus' && (
          <SusForm profile={profile} onDone={a => { saveSus(a); openPanel() }} onCancel={openPanel} />
        )}
      </div>
    </AppCtx.Provider>
  )
}
