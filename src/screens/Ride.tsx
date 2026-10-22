import { useState } from 'react'
import { RIDE_TYPES, fare, pkr, place, type ErrorId } from '../data'
import { ErrorMsg, Header, Icon, IconBtn, Screen, useApp } from '../ui'

export function RideOptions() {
  const { ride, setRide } = useApp()
  return (
    <ul className="list ride-options">
      {RIDE_TYPES.map(t => (
        <li key={t.id}>
          <button data-id={`ride-${t.id}`} className={`row ride${ride.rideType === t.id ? ' selected' : ''}`}
            aria-pressed={ride.rideType === t.id} onClick={() => setRide({ rideType: t.id })}>
            <span className="row-icon"><Icon name={t.icon} /></span>
            <span className="row-text"><strong>{t.name}</strong><small>{t.seats} · {t.eta} min away</small></span>
            <span className="price">{pkr(fare(ride.pickup, ride.destination, t.id))}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function AdvancedOptions() {
  const [promo, setPromo] = useState('')
  const [error, setError] = useState<ErrorId | null>(null)
  return (
    <div className="advanced">
      <label className="adv-row">
        <Icon name="clock" />
        <select data-id="select-schedule" aria-label="Schedule" defaultValue="now">
          <option value="now">Now</option>
          <option value="30">In 30 minutes</option>
          <option value="60">In 1 hour</option>
          <option value="tomorrow">Tomorrow, 9:00 AM</option>
        </select>
      </label>
      <div className="adv-row">
        <Icon name="tag" />
        <input data-id="input-promo" placeholder="Promo code" value={promo} aria-label="Promo code"
          onChange={e => { setPromo(e.target.value); setError(null) }} />
        <button data-id="btn-apply-promo" className="link" disabled={!promo.trim()} onClick={() => setError('err-promo')}>Apply</button>
      </div>
      <button data-id="btn-add-stop" className="adv-row link-row" onClick={() => setError('err-add-stop')}>
        <Icon name="plus" /><span>Add stop</span>
      </button>
      {error && <ErrorMsg id={error} />}
    </div>
  )
}

export function RouteSummary() {
  const { ride, setRide, go, profile } = useApp()
  const edit = (what: 'pickup' | 'destination') => { setRide({ editing: what }); go(profile === 'B' ? 'where' : what) }
  return (
    <div className="route">
      <div className="route-row">
        <span className="dot" />
        <span className="row-text"><small>Pickup</small><strong>{place(ride.pickup)?.name ?? '—'}</strong></span>
        <IconBtn id="btn-change-pickup" icon="edit" label="Change pickup" text="Change" onClick={() => edit('pickup')} />
      </div>
      <div className="route-row">
        <span className="dot square" />
        <span className="row-text"><small>Destination</small><strong>{place(ride.destination)?.name ?? '—'}</strong></span>
        <IconBtn id="btn-change-dest" icon="edit" label="Change destination" text="Change" onClick={() => edit('destination')} />
      </div>
    </div>
  )
}

// Profile A step 3
export function RideType() {
  const { ride, go } = useApp()
  const [error, setError] = useState<ErrorId | null>(null)
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  return (
    <Screen id="ride-type">
      <Header title="Choose a ride" />
      <p className="route-line">{place(ride.pickup)?.name} → {place(ride.destination)?.name}</p>
      <div className="scroll">
        <RideOptions />
        <AdvancedOptions />
      </div>
      <footer className="footer">
        {error && !t && <ErrorMsg id={error} />}
        <button data-id="btn-next-ride" className="primary" onClick={() => (t ? go('confirm') : setError('err-no-ride'))}>
          {t ? `Choose ${t.name}` : 'Choose a ride'}
        </button>
      </footer>
    </Screen>
  )
}

export function useBook() {
  const { ride, setRide, reset } = useApp()
  return (): ErrorId | null => {
    if (!ride.destination) return 'err-no-dest'
    if (!ride.rideType) return 'err-no-ride'
    setRide({ status: 'booked', driverAssigned: false, editing: null })
    reset(['driver'])
    return null
  }
}

export function Payment() {
  return <p className="payment"><Icon name="cash" /><span>Cash</span></p>
}

// Profile A step 4
export function Confirm() {
  const { ride } = useApp()
  const book = useBook()
  const [error, setError] = useState<ErrorId | null>(null)
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  return (
    <Screen id="confirm">
      <Header title="Confirm your ride" />
      <div className="scroll">
        <RouteSummary />
        {t && (
          <div className="confirm-ride">
            <Icon name={t.icon} />
            <span className="row-text"><strong>{t.name}</strong><small>{t.eta} min away</small></span>
            <span className="price">{pkr(fare(ride.pickup, ride.destination, t.id))}</span>
          </div>
        )}
        <Payment />
      </div>
      <footer className="footer">
        {error && <ErrorMsg id={error} />}
        <button data-id="btn-confirm-ride" className="primary" onClick={() => setError(book())}>Confirm ride</button>
      </footer>
    </Screen>
  )
}

// Profile B, strategies 3 + 7: ride type and confirm on one screen, extras behind "More options"
export function RideAndConfirm() {
  const { ride } = useApp()
  const book = useBook()
  const [error, setError] = useState<ErrorId | null>(null)
  const [more, setMore] = useState(false)
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  return (
    <Screen id="ride">
      <Header title="Choose your ride" />
      <div className="scroll">
        <RouteSummary />
        <h2 className="section-title">1. Choose a ride type</h2>
        <RideOptions />
        <button data-id="btn-more-options" className="more-toggle" aria-expanded={more} onClick={() => setMore(m => !m)}>
          <span>{more ? 'Hide extra options' : 'More options'}</span>
          <small>Schedule, promo code, add a stop</small>
          <Icon name="chevron" />
        </button>
        {more && <AdvancedOptions />}
        <h2 className="section-title">2. Pay the driver</h2>
        <Payment />
      </div>
      <footer className="footer">
        {error && !(error === 'err-no-ride' && t) && <ErrorMsg id={error} />}
        <button data-id="btn-confirm-ride" className="primary" onClick={() => setError(book())}>
          {t ? `Book ${t.name} · ${pkr(fare(ride.pickup, ride.destination, t.id))}` : 'Book ride'}
        </button>
      </footer>
    </Screen>
  )
}
