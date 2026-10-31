import { useState } from 'react'
import { SAVED } from '../data'
import { Icon, IconBtn, MapView, NEW_RIDE, Screen, QuickControls, startScreen, useApp, useLongPress, useReadAloud, type IconName } from '../ui'
import { getSession, log } from '../logger'
import { frequentPlaces, getHistory, patchHistory } from '../history'

const savedIcon = (id: string): IconName => (id === 'home' ? 'home' : id === 'work' ? 'work' : 'star')

export default function Home() {
  const { go, setRide, profile, prefs, openPanel, openHelp, t, pn, pa, } = useApp()
  const read = useReadAloud()
  const logoPress = useLongPress(openPanel)
  const B = profile === 'B'
  const pid = getSession().participantId
  const [hist, setHist] = useState(() => getHistory(pid))
  const frequent = B ? frequentPlaces(hist) : []
  const last = hist.trips.at(-1)

  // B pre-fills pickup with Home (minimal interactivity); guided mode still asks, one question at a time.
  function startBooking(destination: string | null) {
    const pickup = B && !prefs.guided && destination !== 'home' ? 'home' : null
    setRide({ ...NEW_RIDE, pickup, destination, destHistory: destination ? [destination] : [] })
    if (B && pickup && destination) go('ride')
    else go(startScreen(profile, prefs.guided))
  }

  function bookAgain(trip: { pickup: string; destination: string }, source: string) {
    log('suggestion_used', { targetId: trip.destination, detail: source })
    setRide({ ...NEW_RIDE, pickup: trip.pickup, destination: trip.destination, destHistory: [trip.destination] })
    go(prefs.guided ? 'g-ride' : 'ride')
  }

  function dismiss(dest: string) {
    log('suggestion_dismissed', { targetId: dest })
    patchHistory(pid, { dismissed: [...hist.dismissed, dest] })
    setHist(getHistory(pid))
  }

  return (
    <Screen id="home">
      <header className="topbar">
        <div className="logo" {...logoPress}>{/* not a participant control: taps here are mis-taps */}<span className="logo-dot" />RideKHI</div>
      </header>
      {B && <QuickControls />}
      <MapView height={B ? 110 : 200} />
      <section className="sheet">
        <h1 className="greeting">{t('home.greeting')}</h1>
        <button data-id="btn-where-to" className="where-to" onClick={() => startBooking(null)}>
          <Icon name="search" /><span>{t('home.whereTo')}</span>
        </button>

        {B && (
          // Split adaptive interface: a predicted-actions strip next to the stable menu (paper strategy 2)
          <div className="quick-actions" role="group" aria-label={t('qa.title')}>
            {last && hist.saving && (
              <button data-id="qa-book-again" onClick={() => bookAgain(last, 'quick-action')}>
                <Icon name="refresh" /><span>{t('qa.bookAgain', { from: pn(last.pickup), to: pn(last.destination) })}</span>
              </button>
            )}
            <button data-id="qa-help" onClick={openHelp}><Icon name="help" /><span>{t('qa.help')}</span></button>
            {prefs.readAloud && <button data-id="qa-read" onClick={() => read()}><Icon name="volume" /><span>{t('tts.read')}</span></button>}
            {(prefs.privacyEmphasis || prefs.layer === 3) && (
              <button data-id="qa-privacy" onClick={() => go('privacy-center')}><Icon name="shield" /><span>{t('qa.privacy')}</span></button>
            )}
          </div>
        )}

        {frequent.length > 0 && (
          // User-specific suggestions ranked by how often the user went there; each can be dismissed (paper strategy 1)
          <>
            <h2 className="section-title">{t('home.frequent')}</h2>
            <ul className="list">
              {frequent.map(f => (
                <li key={f.destination} className="suggestion">
                  <button data-id={`freq-${f.destination}`} className="row" onClick={() => bookAgain(f, 'frequent')}>
                    <span className="row-icon accent"><Icon name="star" /></span>
                    <span className="row-text"><strong>{pn(f.destination)}</strong><small>{t('home.frequentWhy', { n: f.count })}</small></span>
                  </button>
                  <IconBtn id={`freq-dismiss-${f.destination}`} icon="close" label={t('home.dismiss')} text="" onClick={() => dismiss(f.destination)} />
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className="section-title">{t('home.saved')}</h2>
        <ul className="list">
          {SAVED.map(id => {
            return (
              <li key={id}>
                <button data-id={`saved-${id}`} className="row" onClick={() => startBooking(id)}>
                  <span className="row-icon"><Icon name={savedIcon(id)} /></span>
                  <span className="row-text"><strong>{pn(id)}</strong><small>{pa(id)}</small></span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <nav className="bottom-nav">
        <IconBtn id="nav-home" icon="home" label={t('nav.home')} onClick={() => {}} className="active" />
        <IconBtn id="nav-activity" icon="list" label={t('nav.activity')} onClick={() => go('activity')} />
        <IconBtn id="nav-account" icon="user" label={t('nav.account')} onClick={() => go('account')} />
      </nav>
      {B && prefs.tutorial && !hist.tutorialSeen && (
        <Tutorial onDone={() => { patchHistory(pid, { tutorialSeen: true }); setHist(getHistory(pid)) }} />
      )}
    </Screen>
  )
}

// First-run walkthrough for people new to apps: three plain steps (paper strategy 1, structured instructions).
function Tutorial({ onDone }: { onDone: () => void }) {
  const { t } = useApp()
  const [n, setN] = useState(1)
  const icons: IconName[] = ['search', 'pin', 'car']
  return (
    <div className="scrim">
      <div className="dialog tutorial" role="dialog" aria-label={t('tut.title')}>
        <p className="tut-step">{t('tut.step', { n })}</p>
        <span className="big-check"><Icon name={icons[n - 1]} size={44} /></span>
        <h2>{t('tut.title')}</h2>
        <p>{t(`tut.${n}` as 'tut.1')}</p>
        <button data-id={n < 3 ? 'tut-next' : 'tut-done'} className="primary"
          onClick={() => { log('tutorial_step', { detail: String(n) }); if (n < 3) setN(n + 1); else onDone() }}>
          {t(n < 3 ? 'tut.next' : 'tut.done')}
        </button>
      </div>
    </div>
  )
}
