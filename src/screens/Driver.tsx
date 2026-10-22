import { useEffect, useState } from 'react'
import { DRIVERS, DRIVER_SEARCH_MS, RIDE_TYPES, SIM_SPEED, fare, pkr, place } from '../data'
import { Icon, IconBtn, MapView, NEW_RIDE, Screen, useApp } from '../ui'

export function Driver() {
  const { ride, setRide, reset, toast, profile, showUndo } = useApp()
  const type = RIDE_TYPES.find(t => t.id === ride.rideType)!
  const d = DRIVERS[type.id]
  const total = type.eta * 60 // simulated seconds until driver arrives
  const [left, setLeft] = useState(total)
  const [confirming, setConfirming] = useState(false)
  const B = profile === 'B'

  useEffect(() => {
    if (ride.driverAssigned) return
    const t = setTimeout(() => setRide({ driverAssigned: true }), DRIVER_SEARCH_MS)
    return () => clearTimeout(t)
  }, [ride.driverAssigned])

  useEffect(() => {
    if (!ride.driverAssigned) return
    if (left <= -20) { setRide({ status: 'complete' }); reset(['complete']); return } // driver waited, trip done
    const t = setTimeout(() => setLeft(l => l - SIM_SPEED), 1000)
    return () => clearTimeout(t)
  }, [ride.driverAssigned, left])

  function cancel() {
    setConfirming(false)
    setRide({ status: 'cancelled' })
    reset(['home'])
    if (B) showUndo('Your ride was cancelled', () => { setRide({ status: 'booked' }); reset(['driver']) }, 5000) // strategy 5; short, the driver would soon move on
    else toast('Ride cancelled')
  }

  const mins = Math.max(0, Math.ceil(left / 60))
  return (
    <Screen id="driver">
      <MapView car={ride.driverAssigned ? Math.min(1, 1 - left / total) : undefined} height={320} />
      <section className="sheet">
        {!ride.driverAssigned ? (
          <div className="finding"><span className="spinner" /><h1>Finding your driver…</h1></div>
        ) : (
          <>
            <h1 className="eta">{left > 0 ? `Arriving in ${mins} min` : 'Your driver has arrived'}</h1>
            <div className="driver-card">
              <span className="avatar">{d.name[0]}</span>
              <span className="row-text"><strong>{d.name}</strong><small>★ {d.rating} · {d.vehicle}</small></span>
              <span className="plate">{d.plate}</span>
            </div>
          </>
        )}
        <p className="route-line">{place(ride.pickup)?.name} → {place(ride.destination)?.name} · {pkr(fare(ride.pickup, ride.destination, type.id))} cash</p>
        <div className="actions">
          {ride.driverAssigned && <IconBtn id="btn-call-driver" icon="phone" label="Call driver" onClick={() => toast(`Calling ${d.name}… (simulated)`)} />}
          <IconBtn id="btn-cancel-ride" icon="close" label="Cancel ride" className="danger" onClick={() => setConfirming(true)} />
        </div>
      </section>
      {confirming && (
        <div className="scrim">
          <div className="dialog" role="alertdialog" aria-labelledby="cancel-title">
            <h2 id="cancel-title">{B ? 'Do you want to cancel this ride?' : 'Cancel ride?'}</h2>
            {B && <p>{ride.driverAssigned ? `${d.name} is already on the way to pick you up.` : 'We are still finding you a driver.'}</p>}
            <div className="dialog-actions">
              <button data-id="btn-keep-ride" onClick={() => setConfirming(false)}>{B ? 'No, keep my ride' : 'Keep ride'}</button>
              <button data-id="btn-confirm-cancel" className="danger-solid" onClick={cancel}>{B ? 'Yes, cancel ride' : 'Cancel ride'}</button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  )
}

export function Complete() {
  const { ride, reset } = useApp()
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)!
  return (
    <Screen id="complete">
      <section className="complete">
        <span className="big-check"><Icon name="check" size={48} /></span>
        <h1>You have arrived</h1>
        <p>{place(ride.destination)?.name}</p>
        <div className="confirm-ride">
          <Icon name={t.icon} />
          <span className="row-text"><strong>{t.name}</strong><small>Paid in cash</small></span>
          <span className="price">{pkr(fare(ride.pickup, ride.destination, t.id))}</span>
        </div>
        <button data-id="btn-done" className="primary" onClick={() => reset(['home'], NEW_RIDE)}>Done</button>
      </section>
    </Screen>
  )
}
