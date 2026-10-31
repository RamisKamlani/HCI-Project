import { useState } from 'react'
import { AREA_UR, PLACES, PLACE_UR, place, type ErrorId, type PlaceKind } from '../data'
import { ErrorMsg, Header, Icon, Screen, useApp, type IconName } from '../ui'
import type { StrKey } from '../i18n'
import { listen, matchPlace, type ListenError } from '../assist'
import { log } from '../logger'

type Kind = 'pickup' | 'destination'

const KIND_ICON: Record<PlaceKind, IconName> = { saved: 'star', shopping: 'bag', travel: 'plane', seaside: 'wave', landmark: 'landmark', area: 'shop' }
const placeIcon = (id: string, kind: PlaceKind): IconName =>
  id === 'home' ? 'home' : id === 'work' ? 'work' : id === 'cantt-station' ? 'train' : KIND_ICON[kind]

// Shared "a place was chosen" logic for every flow. Returns an error id, or null on success.
export function usePick() {
  const { ride, setRide, go, pop, profile, prefs, showUndo, pn, t } = useApp()
  return (kind: Kind, id: string): ErrorId | null => {
    const isPickup = kind === 'pickup'
    if (id === (isPickup ? ride.destination : ride.pickup)) return 'err-same-place'
    const prev = ride.destination
    setRide(isPickup
      ? { pickup: id, editing: null }
      : { destination: id, destHistory: [...ride.destHistory, id], editing: null })
    const otherSet = isPickup ? ride.destination : ride.pickup
    if (ride.editing) {
      pop()
      // Explicit feedback + undo: a destination change can be undone (B only)
      if (profile === 'B' && !isPickup && prev && prev !== id)
        showUndo(t('undo.destChanged', { name: pn(id) }), () => setRide({ destination: prev }))
    } else if (profile === 'A') go(!isPickup || ride.destination ? 'ride-type' : 'destination')
    else if (prefs.guided) go(otherSet ? 'g-ride' : isPickup ? 'g-dest' : 'g-pickup') // one decision per screen
    else if (otherSet) go('ride') // merged flow: skip straight to ride + confirm
    return null
  }
}

// Voice search (paper strategy 6). A recognised place is offered as one big row to confirm – never chosen
// automatically – so a mishearing cannot book the wrong trip. Offline / no mic → plain-language fallback.
type VoiceState = { kind: 'idle' } | { kind: 'listening' } | { kind: 'heard'; text: string; id: string } | { kind: 'error'; key: StrKey }
const VOICE_ERR: Record<ListenError, StrKey> = { offline: 'voice.offline', denied: 'voice.denied', unsupported: 'voice.unsupported', nothing: 'voice.none' }

function VoiceSearch({ kind, onPick }: { kind: Kind; onPick: (id: string) => void }) {
  const { lang, t, pn, pa } = useApp()
  const [v, setV] = useState<VoiceState>({ kind: 'idle' })
  async function start() {
    setV({ kind: 'listening' })
    try {
      const heard = await listen(lang)
      const id = matchPlace(heard)
      log('voice_search', { targetId: id ?? '', detail: heard[0] ?? '' })
      setV(id ? { kind: 'heard', text: heard[0], id } : { kind: 'error', key: 'voice.none' })
    } catch (e) {
      log('voice_search', { detail: `error:${e}` })
      setV({ kind: 'error', key: VOICE_ERR[e as ListenError] ?? 'voice.none' })
    }
  }
  const p = v.kind === 'heard' ? place(v.id) : null // existence check; text below is localised
  return (
    <div className="voice">
      <button data-id="btn-voice" className={`voice-btn${v.kind === 'listening' ? ' on' : ''}`} disabled={v.kind === 'listening'} onClick={start}>
        <Icon name="mic" /><span>{t(v.kind === 'listening' ? 'voice.listening' : 'voice.button')}</span>
      </button>
      {v.kind === 'heard' && p && (
        <>
          <p className="note">{t('voice.heard', { text: v.text })}</p>
          <button data-id={`voice-result-${v.id}`} className="row voice-result" onClick={() => onPick(v.id)}>
            <span className="row-icon accent"><Icon name={kind === 'pickup' ? 'locate' : 'pin'} /></span>
            <span className="row-text"><strong>{pn(v.id)}</strong><small>{pa(v.id)}</small></span>
          </button>
        </>
      )}
      {v.kind === 'error' && <p className="note warn" role="alert">{t(v.key)}</p>}
    </div>
  )
}

const CHIPS: (PlaceKind | 'all')[] = ['all', 'saved', 'shopping', 'travel', 'seaside', 'landmark', 'area']

function PlacePicker({ kind, onPick, onCurrent, usual }: { kind: Kind; onPick: (id: string) => void; onCurrent: () => void; usual?: string }) {
  const { profile, prefs, t, pn, pa } = useApp()
  const B = profile === 'B'
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState<PlaceKind | 'all'>('all')
  // Layer 1 (basic) hides free-text search until asked for: browse by content first (paper strategy 3)
  const [typing, setTyping] = useState(!B || prefs.layer > 1)
  const isPickup = kind === 'pickup'
  const q = query.trim().toLowerCase()
  // Search matches English and Urdu names/areas, whatever the UI language
  const results = PLACES.filter(p => (!q || `${p.name} ${p.area} ${PLACE_UR[p.id]} ${AREA_UR[p.id]}`.toLowerCase().includes(q)) && (!B || q || cat === 'all' || p.kind === cat))
  return (
    <>
      {typing ? (
        <div className="search">
          <Icon name="search" />
          <input data-id={isPickup ? 'input-pickup-search' : 'input-dest-search'} value={query}
            onChange={e => setQuery(e.target.value)} aria-label={t(isPickup ? 'loc.searchPickup' : 'loc.searchDest')}
            placeholder={B ? t('loc.typeName') : t(isPickup ? 'loc.searchPickup' : 'loc.searchDest')} />
          {query && (
            <button data-id="btn-clear-search" className="clear" aria-label={t('loc.clearSearch')} onClick={() => setQuery('')}>
              <Icon name="close" size={18} />{B && <span>{t('loc.clear')}</span>}
            </button>
          )}
        </div>
      ) : (
        <button data-id="btn-type-instead" className="type-instead" onClick={() => setTyping(true)}>
          <Icon name="search" /><span>{t('pc.typeInstead')}</span>
        </button>
      )}
      {B && prefs.voiceSearch && !q && <VoiceSearch kind={kind} onPick={onPick} />}
      {B && !q && (
        <div className="chips" role="group" aria-label={t('loc.categories')}>
          {CHIPS.map(c => (
            <button key={c} data-id={`cat-${c}`} aria-pressed={cat === c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>
              {c !== 'all' && <Icon name={KIND_ICON[c]} size={18} />}<span>{t(`pc.${c}` as StrKey)}</span>
            </button>
          ))}
        </div>
      )}
      {q && results.length === 0 && <ErrorMsg id="err-no-results" />}
      <ul className="list scroll">
        {isPickup && !q && (cat === 'all' || cat === 'saved') && (
          <li>
            <button data-id="loc-current" className="row" onClick={onCurrent}>
              <span className="row-icon accent"><Icon name="locate" /></span>
              <span className="row-text"><strong>{t(B ? 'loc.currentB' : 'loc.current')}</strong><small>{t('loc.gps')}</small></span>
            </button>
          </li>
        )}
        {results.map(p => (
          <li key={p.id}>
            <button data-id={`${isPickup ? 'pickup' : 'dest'}-${p.id}`} className="row" onClick={() => onPick(p.id)}>
              <span className="row-icon"><Icon name={B ? placeIcon(p.id, p.kind) : p.id === 'home' ? 'home' : p.id === 'work' ? 'work' : 'pin'} /></span>
              <span className="row-text"><strong>{pn(p.id)}</strong><small>{pa(p.id)}</small></span>
              {usual === p.id && <span className="badge">{t('g.usual')}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

// Profile A: separate Pickup and Destination steps
export function LocationList({ kind }: { kind: Kind }) {
  const { ride, location, setLocation, t, pn } = useApp()
  const pick = usePick()
  const [error, setError] = useState<ErrorId | null>(null)
  const [prompt, setPrompt] = useState(false)
  const choose = (id: string) => setError(pick(kind, id))

  function useCurrent() {
    if (location === 'allowed') return choose('current')
    if (location === 'denied') return setError('err-location-denied')
    setPrompt(true)
  }

  return (
    <Screen id={kind}>
      <Header title={t(kind === 'pickup' ? 'loc.pickupTitle' : 'loc.destTitle')} />
      {kind === 'destination' && ride.pickup && (
        <p className="from-chip"><span className="dot" />{t('loc.from')} <strong>{pn(ride.pickup)}</strong></p>
      )}
      {error && <ErrorMsg id={error} />}
      <PlacePicker kind={kind} onPick={choose} onCurrent={useCurrent} />
      {prompt && (
        <SystemLocationPrompt
          onAllow={() => { setPrompt(false); setLocation('allowed'); choose('current') }}
          onDeny={() => { setPrompt(false); setLocation('denied'); setError('err-location-denied') }} />
      )}
    </Screen>
  )
}

// Profile A: the usual OS-style prompt with minimal explanation.
function SystemLocationPrompt({ onAllow, onDeny }: { onAllow: () => void; onDeny: () => void }) {
  const { t } = useApp()
  return (
    <div className="scrim">
      <div className="sys-dialog" role="dialog" aria-label={t('priv.title')}>
        <Icon name="locate" />
        <p>{t('perm.q')}</p>
        <button data-id="perm-allow-while" onClick={onAllow}>{t('perm.while')}</button>
        <button data-id="perm-allow-once" onClick={onAllow}>{t('perm.once')}</button>
        <button data-id="perm-deny" onClick={onDeny}>{t('perm.deny')}</button>
      </div>
    </div>
  )
}

// Profile B merged flow: pickup and destination on one screen. Pickup is pre-filled with Home (minimal interactivity).
export function Where() {
  const { ride, location, go, t, pn } = useApp()
  const pick = usePick()
  const [active, setActive] = useState<Kind>(ride.editing ?? (ride.pickup ? 'destination' : 'pickup'))
  const [error, setError] = useState<ErrorId | null>(null)

  function choose(id: string) {
    const err = pick(active, id)
    setError(err)
    if (!err) setActive(active === 'pickup' ? 'destination' : 'pickup')
  }

  const field = (kind: Kind) => {
    const id = kind === 'pickup' ? ride.pickup : ride.destination
    return (
      <button data-id={kind === 'pickup' ? 'field-pickup' : 'field-dest'} aria-pressed={active === kind}
        className={`field${active === kind ? ' active' : ''}`} onClick={() => { setActive(kind); setError(null) }}>
        <span className={`dot${kind === 'destination' ? ' square' : ''}`} />
        <span className="row-text">
          <small>{t(kind === 'pickup' ? 'where.pickFrom' : 'where.takeTo')}</small>
          <strong>{id ? pn(id) : t(kind === 'pickup' ? 'where.choosePickup' : 'where.chooseDest')}</strong>
        </span>
      </button>
    )
  }

  return (
    <Screen id="where">
      <Header title={t('where.title')} />
      <div className="fields">
        {field('pickup')}
        {field('destination')}
      </div>
      {ride.pickup === 'home' && active === 'destination' && !ride.editing && <p className="note">{t('home.pickupHome')}</p>}
      <p className="hint">
        {t(active === 'pickup' ? 'where.hintPickup' : 'where.hintDest')}
      </p>
      {error && <ErrorMsg id={error} />}
      <PlacePicker key={active} kind={active} onPick={choose} usual={active === 'pickup' ? 'home' : undefined}
        onCurrent={() => (location === 'allowed' ? choose('current') : go('privacy'))} />
    </Screen>
  )
}

// Profile B guided mode, steps 1–2: one question per screen with a progress bar (paper strategy 1).
export function GuidedPlace({ kind }: { kind: Kind }) {
  const { location, go, t } = useApp()
  const pick = usePick()
  const [error, setError] = useState<ErrorId | null>(null)
  const step = kind === 'pickup' ? 1 : 2
  const choose = (id: string) => setError(pick(kind, id))
  return (
    <Screen id={kind === 'pickup' ? 'g-pickup' : 'g-dest'}>
      <Header title={t(kind === 'pickup' ? 'g.pickupQ' : 'g.destQ')} autoSpeak />
      <Progress step={step} />
      {error && <ErrorMsg id={error} />}
      <PlacePicker kind={kind} onPick={choose} usual={kind === 'pickup' ? 'home' : undefined}
        onCurrent={() => (location === 'allowed' ? choose('current') : go('privacy'))} />
    </Screen>
  )
}

export function Progress({ step }: { step: number }) {
  const { t } = useApp()
  return (
    <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step}>
      <span className="progress-label">{t('g.step', { n: step })}</span>
      <span className="progress-track">{[1, 2, 3, 4].map(n => <span key={n} className={n <= step ? 'on' : ''} />)}</span>
    </div>
  )
}

// Profile B: explain location use in plain language before asking (perceived trust)
export function Privacy() {
  const { setLocation, pop, t } = useApp()
  const pick = usePick()
  return (
    <Screen id="privacy">
      <Header title={t('priv.title')} />
      <div className="privacy scroll">
        <span className="big-check"><Icon name="locate" size={48} /></span>
        <h2>{t('priv.q')}</h2>
        <ul className="bullets">
          <li>{t('priv.b1')}</li>
          <li>{t('priv.b2')}</li>
          <li>{t('priv.b3')}</li>
          <li>{t('priv.b4')}</li>
        </ul>
      </div>
      <footer className="footer stack">
        <button data-id="privacy-allow" className="primary"
          onClick={() => { setLocation('allowed'); pop(); pick('pickup', 'current') }}>
          {t('priv.allow')}
        </button>
        <button data-id="privacy-enter-address" className="secondary" onClick={pop}>{t('priv.enter')}</button>
      </footer>
    </Screen>
  )
}
