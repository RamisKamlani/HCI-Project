import { useState } from 'react'
import { PLACES, place, type ErrorId } from '../data'
import { ErrorMsg, Header, Icon, Screen, useApp } from '../ui'

type Kind = 'pickup' | 'destination'

// Shared "a place was chosen" logic for both profiles. Returns an error id, or null on success.
export function usePick() {
  const { ride, setRide, go, pop, profile, showUndo } = useApp()
  return (kind: Kind, id: string): ErrorId | null => {
    const isPickup = kind === 'pickup'
    if (id === (isPickup ? ride.destination : ride.pickup)) return 'err-same-place'
    const prev = ride.destination
    setRide(isPickup
      ? { pickup: id, editing: null }
      : { destination: id, destHistory: [...ride.destHistory, id], editing: null })
    if (ride.editing) {
      pop()
      // Strategy 5: destination change can be undone (B only)
      if (profile === 'B' && !isPickup && prev && prev !== id)
        showUndo(`Destination changed to ${place(id)!.name}`, () => setRide({ destination: prev }))
    } else if (profile === 'A') go(!isPickup || ride.destination ? 'ride-type' : 'destination')
    else if (isPickup ? ride.destination : ride.pickup) go('ride') // Strategy 3: skip straight to ride+confirm
    return null
  }
}

function PlacePicker({ kind, onPick, onCurrent }: { kind: Kind; onPick: (id: string) => void; onCurrent: () => void }) {
  const { profile } = useApp()
  const [query, setQuery] = useState('')
  const isPickup = kind === 'pickup'
  const q = query.trim().toLowerCase()
  const results = PLACES.filter(p => !q || `${p.name} ${p.area}`.toLowerCase().includes(q))
  const B = profile === 'B'
  return (
    <>
      <div className="search">
        <Icon name="search" />
        <input data-id={isPickup ? 'input-pickup-search' : 'input-dest-search'} value={query}
          onChange={e => setQuery(e.target.value)} aria-label={isPickup ? 'Search pickup location' : 'Search destination'}
          placeholder={B ? 'Type a place name' : isPickup ? 'Search pickup location' : 'Search destination'} />
        {query && (
          <button data-id="btn-clear-search" className="clear" aria-label="Clear search" onClick={() => setQuery('')}>
            <Icon name="close" size={18} />{B && <span>Clear</span>}
          </button>
        )}
      </div>
      {q && results.length === 0 && <ErrorMsg id="err-no-results" />}
      <ul className="list scroll">
        {isPickup && !q && (
          <li>
            <button data-id="loc-current" className="row" onClick={onCurrent}>
              <span className="row-icon accent"><Icon name="locate" /></span>
              <span className="row-text"><strong>{B ? 'Use my current location' : 'Use current location'}</strong><small>GPS</small></span>
            </button>
          </li>
        )}
        {results.map(p => (
          <li key={p.id}>
            <button data-id={`${isPickup ? 'pickup' : 'dest'}-${p.id}`} className="row" onClick={() => onPick(p.id)}>
              <span className="row-icon"><Icon name={p.id === 'home' ? 'home' : p.id === 'work' ? 'work' : 'pin'} /></span>
              <span className="row-text"><strong>{p.name}</strong><small>{p.area}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

// Profile A: separate Pickup and Destination steps
export function LocationList({ kind }: { kind: Kind }) {
  const { ride, location, setLocation } = useApp()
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
      <Header title={kind === 'pickup' ? 'Pickup location' : 'Where to?'} />
      {kind === 'destination' && ride.pickup && (
        <p className="from-chip"><span className="dot" />From: <strong>{place(ride.pickup)?.name}</strong></p>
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
  return (
    <div className="scrim">
      <div className="sys-dialog" role="dialog" aria-label="Location permission">
        <Icon name="locate" />
        <p>Allow <strong>RideKHI</strong> to access this device's location?</p>
        <button data-id="perm-allow-while" onClick={onAllow}>While using the app</button>
        <button data-id="perm-allow-once" onClick={onAllow}>Only this time</button>
        <button data-id="perm-deny" onClick={onDeny}>Don't allow</button>
      </div>
    </div>
  )
}

// Profile B, strategy 3: pickup and destination on one screen
export function Where() {
  const { ride, location, go } = useApp()
  const pick = usePick()
  const [active, setActive] = useState<Kind>(ride.editing ?? (ride.pickup ? 'destination' : 'pickup'))
  const [error, setError] = useState<ErrorId | null>(null)

  function choose(id: string) {
    const err = pick(active, id)
    setError(err)
    if (!err) setActive(active === 'pickup' ? 'destination' : 'pickup')
  }

  const field = (kind: Kind) => {
    const p = place(kind === 'pickup' ? ride.pickup : ride.destination)
    return (
      <button data-id={kind === 'pickup' ? 'field-pickup' : 'field-dest'} aria-pressed={active === kind}
        className={`field${active === kind ? ' active' : ''}`} onClick={() => { setActive(kind); setError(null) }}>
        <span className={`dot${kind === 'destination' ? ' square' : ''}`} />
        <span className="row-text">
          <small>{kind === 'pickup' ? 'Pick me up from' : 'Take me to'}</small>
          <strong>{p?.name ?? (kind === 'pickup' ? 'Choose pickup' : 'Choose destination')}</strong>
        </span>
      </button>
    )
  }

  return (
    <Screen id="where">
      <Header title="Where are you going?" />
      <div className="fields">
        {field('pickup')}
        {field('destination')}
      </div>
      <p className="hint">
        {active === 'pickup' ? 'Choose where we should pick you up.' : 'Choose where you want to go.'}
      </p>
      {error && <ErrorMsg id={error} />}
      <PlacePicker key={active} kind={active} onPick={choose}
        onCurrent={() => (location === 'allowed' ? choose('current') : go('privacy'))} />
    </Screen>
  )
}

// Profile B, strategy 6: explain location use in plain language before asking
export function Privacy() {
  const { setLocation, pop } = useApp()
  const pick = usePick()
  return (
    <Screen id="privacy">
      <Header title="Your location" />
      <div className="privacy scroll">
        <span className="big-check"><Icon name="locate" size={48} /></span>
        <h2>Can we use your location?</h2>
        <ul className="bullets">
          <li>We use it <strong>only</strong> to find where the driver should pick you up.</li>
          <li>We use it <strong>only while</strong> you are booking or riding.</li>
          <li>We <strong>do not</strong> share it with anyone except your driver.</li>
          <li>You can say no. You can type your address instead.</li>
        </ul>
      </div>
      <footer className="footer stack">
        <button data-id="privacy-allow" className="primary"
          onClick={() => { setLocation('allowed'); pop(); pick('pickup', 'current') }}>
          Allow location
        </button>
        <button data-id="privacy-enter-address" className="secondary" onClick={pop}>Enter address instead</button>
      </footer>
    </Screen>
  )
}
