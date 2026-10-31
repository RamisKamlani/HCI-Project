import { useState } from 'react'
import { CONTACTS, RIDE_TYPES, SCHEDULES, contact, fare, type ErrorId, type Schedule } from '../data'
import { ErrorMsg, Header, Icon, IconBtn, NEW_RIDE, Screen, useApp } from '../ui'
import { getSession } from '../logger'
import { addTrip } from '../history'
import { feedback } from '../assist'
import { Progress } from './Locations'
import type { StrKey } from '../i18n'

// B explains every ride in plain words (content-oriented, familiar terms) and marks the most chosen one.
export function RideOptions({ onChosen }: { onChosen?: () => void }) {
  const { ride, setRide, profile, t, money } = useApp()
  const B = profile === 'B'
  return (
    <ul className="list ride-options">
      {RIDE_TYPES.map(rt => (
        <li key={rt.id}>
          <button data-id={`ride-${rt.id}`} className={`row ride${ride.rideType === rt.id ? ' selected' : ''}`}
            aria-pressed={ride.rideType === rt.id} onClick={() => { setRide({ rideType: rt.id }); onChosen?.() }}>
            <span className="row-icon"><Icon name={rt.icon} /></span>
            <span className="row-text">
              <strong>{t(`ride.name.${rt.id}` as StrKey)}{B && rt.id === 'mini' && <span className="badge">{t('ride.popular')}</span>}</strong>
              <small>{t(B ? `ride.desc.${rt.id}` as StrKey : `ride.seats.${rt.id}` as StrKey)} · {t('ride.minAway', { n: rt.eta })}</small>
            </span>
            <span className="price">{money(fare(ride.pickup, ride.destination, rt.id))}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// Profile A: conventional compact controls, all always visible.
function AdvancedA() {
  const { ride, setRide, t, nm } = useApp()
  const [promo, setPromo] = useState('')
  const [error, setError] = useState<ErrorId | null>(null)
  return (
    <div className="advanced">
      <label className="adv-row">
        <Icon name="clock" />
        <select data-id="select-schedule" aria-label={t('a.schedule')} value={ride.scheduledFor} onChange={e => setRide({ scheduledFor: e.target.value as Schedule })}>
          {SCHEDULES.map(s => <option key={s} value={s}>{t(`sched.${s}` as StrKey)}</option>)}
        </select>
      </label>
      <label className="adv-row">
        <Icon name="share" />
        <select data-id="select-share" aria-label={t('a.shareTrip')} value={ride.sharedWith ?? ''} onChange={e => setRide({ sharedWith: e.target.value || null })}>
          <option value="">{t('a.shareOff')}</option>
          {CONTACTS.map(c => <option key={c.id} value={c.id}>{t('a.shareWith', { name: nm(c), rel: t(`rel.${c.id}` as StrKey) })}</option>)}
        </select>
      </label>
      <PromoStop promo={promo} setPromo={setPromo} setError={setError} />
      {error && <ErrorMsg id={error} />}
    </div>
  )
}

function PromoStop({ promo, setPromo, setError }: { promo: string; setPromo: (s: string) => void; setError: (e: ErrorId | null) => void }) {
  const { t } = useApp()
  return (
    <>
      <div className="adv-row">
        <Icon name="tag" />
        <input data-id="input-promo" placeholder={t('promo.placeholder')} value={promo} aria-label={t('promo.placeholder')}
          onChange={e => { setPromo(e.target.value); setError(null) }} />
        <button data-id="btn-apply-promo" className="link" disabled={!promo.trim()} onClick={() => setError('err-promo')}>{t('promo.apply')}</button>
      </div>
      <button data-id="btn-add-stop" className="adv-row link-row" onClick={() => setError('err-add-stop')}>
        <Icon name="plus" /><span>{t('stop.add')}</span>
      </button>
    </>
  )
}

// Profile B: big choices, one question each. Layer 1 shows only "when" and "share"; higher layers add promo and stops.
function AdvancedB() {
  const { ride, setRide, prefs, t, nm } = useApp()
  const [promo, setPromo] = useState('')
  const [error, setError] = useState<ErrorId | null>(null)
  const who = contact(ride.sharedWith)
  return (
    <div className="advanced b">
      <h3>{t('opt.when')}</h3>
      <div className="segmented wrap">
        {SCHEDULES.map(s => (
          <button key={s} data-id={`sched-${s}`} aria-pressed={ride.scheduledFor === s} className={ride.scheduledFor === s ? 'on' : ''}
            onClick={() => setRide({ scheduledFor: s })}>{t(`sched.${s}` as StrKey)}</button>
        ))}
      </div>
      <h3>{t('opt.share')}</h3>
      <div className="contacts">
        <button data-id="share-none" aria-pressed={!ride.sharedWith} className={!ride.sharedWith ? 'on' : ''} onClick={() => setRide({ sharedWith: null })}>
          <span className="avatar small muted">–</span><span>{t('share.nobody')}</span>
        </button>
        {CONTACTS.map(c => (
          <button key={c.id} data-id={`share-${c.id}`} aria-pressed={ride.sharedWith === c.id} className={ride.sharedWith === c.id ? 'on' : ''}
            onClick={() => setRide({ sharedWith: c.id })}>
            <span className="avatar small">{nm(c)[0]}</span><span>{nm(c)}<small>{t(`rel.${c.id}` as StrKey)}</small></span>
          </button>
        ))}
      </div>
      {(prefs.privacyEmphasis || who) && <p className="trust-note"><Icon name="lock" size={20} />{who ? t('share.note', { name: nm(who) }) : t('share.noteAny')}</p>}
      {prefs.layer > 1 && <PromoStop promo={promo} setPromo={setPromo} setError={setError} />}
      {error && <ErrorMsg id={error} />}
    </div>
  )
}

// Progressive disclosure: hidden behind "More options" (layers 1–2) or shown inline (layer 3 = everything).
function MoreOptions() {
  const { prefs, t } = useApp()
  const [open, setOpen] = useState(false)
  if (prefs.layer === 3) return <AdvancedB />
  return (
    <>
      <button data-id="btn-more-options" className="more-toggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span>{t(open ? 'opt.less' : 'opt.more')}</span>
        <small>{t(prefs.layer === 1 ? 'opt.moreSub1' : 'opt.moreSub2')}</small>
        <Icon name="chevron" />
      </button>
      {open && <AdvancedB />}
    </>
  )
}

export function RouteSummary() {
  const { ride, setRide, go, profile, prefs, t, pn } = useApp()
  const edit = (what: 'pickup' | 'destination') => {
    setRide({ editing: what })
    go(profile === 'A' ? what : prefs.guided ? (what === 'pickup' ? 'g-pickup' : 'g-dest') : 'where')
  }
  return (
    <div className="route">
      <div className="route-row">
        <span className="dot" />
        <span className="row-text"><small>{t('route.pickup')}</small><strong>{pn(ride.pickup)}</strong></span>
        <IconBtn id="btn-change-pickup" icon="edit" label={t('route.changePickup')} text={t('route.change')} onClick={() => edit('pickup')} />
      </div>
      <div className="route-row">
        <span className="dot square" />
        <span className="row-text"><small>{t('route.dest')}</small><strong>{pn(ride.destination)}</strong></span>
        <IconBtn id="btn-change-dest" icon="edit" label={t('route.changeDest')} text={t('route.change')} onClick={() => edit('destination')} />
      </div>
    </div>
  )
}

// Profile A step 3
export function RideType() {
  const { ride, go, t: tr, pn, arr } = useApp()
  const [error, setError] = useState<ErrorId | null>(null)
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  return (
    <Screen id="ride-type">
      <Header title={tr('rt.title')} />
      <p className="route-line">{pn(ride.pickup)} {arr} {pn(ride.destination)}</p>
      <div className="scroll">
        <RideOptions />
        <AdvancedA />
      </div>
      <footer className="footer">
        {error && !t && <ErrorMsg id={error} />}
        <button data-id="btn-next-ride" className="primary" onClick={() => (t ? go('confirm') : setError('err-no-ride'))}>
          {t ? tr('rt.chooseName', { name: tr(`ride.name.${t.id}` as StrKey) }) : tr('rt.title')}
        </button>
      </footer>
    </Screen>
  )
}

export function useBook() {
  const { ride, setRide, reset, profile, prefs } = useApp()
  return (): ErrorId | null => {
    if (!ride.destination) return 'err-no-dest'
    if (!ride.rideType) return 'err-no-ride'
    setRide({ status: 'booked', driverAssigned: false, editing: null })
    addTrip(getSession().participantId, { pickup: ride.pickup!, destination: ride.destination })
    if (profile === 'B' && prefs.feedback) feedback('success')
    reset([ride.scheduledFor === 'now' ? 'driver' : 'scheduled'])
    return null
  }
}

export function Payment() {
  const { t } = useApp()
  return <p className="payment"><Icon name="cash" /><span>{t('pay.cash')}</span></p>
}

function ChosenRide() {
  const { ride, t: tr, money } = useApp()
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  if (!t) return null
  return (
    <div className="confirm-ride">
      <Icon name={t.icon} />
      <span className="row-text"><strong>{tr(`ride.name.${t.id}` as StrKey)}</strong><small>{tr('ride.minAway', { n: t.eta })}</small></span>
      <span className="price">{money(fare(ride.pickup, ride.destination, t.id))}</span>
    </div>
  )
}

// Profile A step 4
export function Confirm() {
  const { t } = useApp()
  const book = useBook()
  const [error, setError] = useState<ErrorId | null>(null)
  return (
    <Screen id="confirm">
      <Header title={t('cf.title')} />
      <div className="scroll">
        <RouteSummary />
        <ChosenRide />
        <Payment />
      </div>
      <footer className="footer">
        {error && <ErrorMsg id={error} />}
        <button data-id="btn-confirm-ride" className="primary" onClick={() => setError(book())}>{t('cf.btn')}</button>
      </footer>
    </Screen>
  )
}

function BookButton({ error, setError }: { error: ErrorId | null; setError: (e: ErrorId | null) => void }) {
  const { ride, t: tr, money } = useApp()
  const book = useBook()
  const t = RIDE_TYPES.find(r => r.id === ride.rideType)
  return (
    <footer className="footer">
      {error && !(error === 'err-no-ride' && t) && <ErrorMsg id={error} />}
      <button data-id="btn-confirm-ride" className="primary" onClick={() => setError(book())}>
        {t ? tr('bk.btn', { name: tr(`ride.name.${t.id}` as StrKey), fare: money(fare(ride.pickup, ride.destination, t.id)) }) : tr('bk.ride')}
      </button>
    </footer>
  )
}

// Profile B merged flow: ride type and confirm on one screen.
export function RideAndConfirm() {
  const { t } = useApp()
  const [error, setError] = useState<ErrorId | null>(null)
  return (
    <Screen id="ride">
      <Header title={t('rc.title')} />
      <div className="scroll">
        <RouteSummary />
        <h2 className="section-title">{t('rc.step1')}</h2>
        <RideOptions />
        <MoreOptions />
        <h2 className="section-title">{t('rc.step2')}</h2>
        <Payment />
      </div>
      <BookButton error={error} setError={setError} />
    </Screen>
  )
}

// Profile B guided mode, step 3: choosing a ride moves on by itself (minimal interactivity).
export function GuidedRide() {
  const { go, t } = useApp()
  return (
    <Screen id="g-ride">
      <Header title={t('g.rideQ')} autoSpeak />
      <Progress step={3} />
      <div className="scroll">
        <RideOptions onChosen={() => go('g-confirm')} />
      </div>
    </Screen>
  )
}

// Profile B guided mode, step 4: review everything, then book.
export function GuidedConfirm() {
  const { pop, t } = useApp()
  const [error, setError] = useState<ErrorId | null>(null)
  return (
    <Screen id="g-confirm">
      <Header title={t('g.confirmQ')} autoSpeak />
      <Progress step={4} />
      <div className="scroll">
        <RouteSummary />
        <ChosenRide />
        <button data-id="btn-change-ride" className="secondary inline" onClick={pop}>{t('g.changeRide')}</button>
        <MoreOptions />
        <Payment />
      </div>
      <BookButton error={error} setError={setError} />
    </Screen>
  )
}

// Booked for later (T4): calm confirmation + just-in-time reminder promise.
export function Scheduled() {
  const { ride, reset, profile, t, pn, arr, money, nm } = useApp()
  const rt = RIDE_TYPES.find(r => r.id === ride.rideType)!
  const who = contact(ride.sharedWith)
  return (
    <Screen id="scheduled">
      <section className="complete">
        <span className="big-check"><Icon name="clock" size={48} /></span>
        <h1>{t(profile === 'B' ? 'sch.title' : 'sch.titleA')}</h1>
        <p><strong>{t(`sched.${ride.scheduledFor}` as StrKey)}</strong></p>
        <p>{pn(ride.pickup)} {arr} {pn(ride.destination)} · {t(`ride.name.${rt.id}` as StrKey)} · {money(fare(ride.pickup, ride.destination, rt.id))}</p>
        {who && <p className="trust-note"><Icon name="share" size={20} />{t('sch.shared', { name: nm(who) })}</p>}
        {profile === 'B' && <p className="note">{t('sch.remind')}</p>}
        <button data-id="btn-done-scheduled" className="primary" onClick={() => reset(['home'], NEW_RIDE)}>{t('common.done')}</button>
      </section>
    </Screen>
  )
}
