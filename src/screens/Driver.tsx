import { useEffect, useState } from 'react'
import { CONTACTS, DRIVERS, DRIVER_SEARCH_MS, RIDE_PIN, RIDE_TYPES, SIM_SPEED, contact, fare } from '../data'
import { Icon, IconBtn, MapView, NEW_RIDE, Screen, useApp } from '../ui'
import { log } from '../logger'
import type { StrKey } from '../i18n'

export function Driver() {
  const { ride, setRide, reset, toast, profile, showUndo, prefs, t, pn, arr, money, nm } = useApp()
  const type = RIDE_TYPES.find(t => t.id === ride.rideType)!
  const d = DRIVERS[type.id]
  const total = type.eta * 60 // simulated seconds until driver arrives
  const [left, setLeft] = useState(total)
  const [confirming, setConfirming] = useState(false)
  const [sharing, setSharing] = useState(false)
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
    if (B) showUndo(t('undo.cancelled'), () => { setRide({ status: 'booked' }); reset(['driver']) }, 5000) // strategy 5; short, the driver would soon move on
    else toast(t('toast.cancelled'))
  }

  const mins = Math.max(0, Math.ceil(left / 60))
  return (
    <Screen id="driver">
      <MapView car={ride.driverAssigned ? Math.min(1, 1 - left / total) : undefined} height={320} />
      <section className="sheet">
        {!ride.driverAssigned ? (
          <div className="finding"><span className="spinner" /><h1>{t('drv.finding')}</h1></div>
        ) : (
          <>
            <h1 className="eta">{left > 0 ? t('drv.arriving', { n: mins }) : t('drv.arrived')}</h1>
            <div className="driver-card">
              <span className="avatar">{nm(d)[0]}</span>
              <span className="row-text">
                <strong>{nm(d)}</strong>
                {B && <span className="verified"><Icon name="shield" size={18} />{t('drv.verified')}</span>}
                <small>★ {d.rating} · {t(`drv.vehicle.${type.id}` as StrKey)}</small>
              </span>
              <span className="plate">{d.plate}{!B && <small className="pin-a">PIN {RIDE_PIN}</small>}</span>
            </div>
            {B && (
              // Perceived trust: verify the car, and a PIN the driver must know
              <div className="trust-box">
                <p><Icon name="car" size={20} />{t('drv.plateCheck', { plate: d.plate })}</p>
                <p className="pin"><span>{t('drv.pin')}</span><strong dir="ltr">{RIDE_PIN}</strong></p>
                <small>{t('drv.pinNote')}</small>
              </div>
            )}
          </>
        )}
        <p className="route-line">{pn(ride.pickup)} {arr} {pn(ride.destination)} · {t('drv.cash', { fare: money(fare(ride.pickup, ride.destination, type.id)) })}</p>
        <div className="actions">
          {ride.driverAssigned && <IconBtn id="btn-call-driver" icon="phone" label={t('drv.call')}
            onClick={() => toast(t(B ? 'drv.callMasked' : 'drv.calling', { name: nm(d) }))} />}
          <IconBtn id="btn-share-trip" icon="share" label={t('drv.share')} onClick={() => setSharing(true)} />
          <IconBtn id="btn-cancel-ride" icon="close" label={t('drv.cancel')} className="danger" onClick={() => setConfirming(true)} />
        </div>
      </section>
      {sharing && (
        <ShareSheet onClose={() => setSharing(false)} onPick={id => {
          setSharing(false)
          setRide({ sharedWith: id })
          log('share_trip', { targetId: id })
          toast(t('share.done', { name: nm(contact(id)!) }))
        }} emphasis={B && prefs.privacyEmphasis} />
      )}
      {confirming && (
        <div className="scrim">
          <div className="dialog" role="alertdialog" aria-labelledby="cancel-title">
            <h2 id="cancel-title">{t(B ? 'cx.qB' : 'cx.qA')}</h2>
            {B && <p>{ride.driverAssigned ? t('cx.onWay', { name: nm(d) }) : t('cx.finding')}</p>}
            <div className="dialog-actions">
              <button data-id="btn-keep-ride" onClick={() => setConfirming(false)}>{t(B ? 'cx.keepB' : 'cx.keepA')}</button>
              <button data-id="btn-confirm-cancel" className="danger-solid" onClick={cancel}>{t(B ? 'cx.yesB' : 'cx.yesA')}</button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  )
}

// WhatsApp-style contact sheet (familiar elements) for sharing the live trip with family.
function ShareSheet({ onPick, onClose, emphasis }: { onPick: (id: string) => void; onClose: () => void; emphasis: boolean }) {
  const { t, nm } = useApp()
  return (
    <div className="scrim bottom" onClick={onClose}>
      <div className="sheet-modal" role="dialog" aria-label={t('share.title')} onClick={e => e.stopPropagation()}>
        <h2>{t('share.title')}</h2>
        <ul className="list">
          {CONTACTS.map(c => (
            <li key={c.id}>
              <button data-id={`sharesheet-${c.id}`} className="row" onClick={() => onPick(c.id)}>
                <span className="avatar small">{nm(c)[0]}</span>
                <span className="row-text"><strong>{nm(c)}</strong><small>{t(`rel.${c.id}` as StrKey)}</small></span>
              </button>
            </li>
          ))}
        </ul>
        {emphasis && <p className="trust-note"><Icon name="lock" size={20} />{t('share.noteAny')}</p>}
        <button data-id="btn-share-close" className="secondary" onClick={onClose}>{t('common.close')}</button>
      </div>
    </div>
  )
}

export function Complete() {
  const { ride, reset, t: tr, pn, money } = useApp()
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)!
  return (
    <Screen id="complete">
      <section className="complete">
        <span className="big-check"><Icon name="check" size={48} /></span>
        <h1>{tr('done.title')}</h1>
        <p>{pn(ride.destination)}</p>
        <div className="confirm-ride">
          <Icon name={t.icon} />
          <span className="row-text"><strong>{tr(`ride.name.${t.id}` as StrKey)}</strong><small>{tr('done.paid')}</small></span>
          <span className="price">{money(fare(ride.pickup, ride.destination, t.id))}</span>
        </div>
        <button data-id="btn-done" className="primary" onClick={() => reset(['home'], NEW_RIDE)}>{tr('common.done')}</button>
      </section>
    </Screen>
  )
}
