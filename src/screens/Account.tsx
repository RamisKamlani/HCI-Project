// Bottom-navigation destinations, available in BOTH versions (A plain, B labelled with links to the B-only tools).
import { getSession } from '../logger'
import { getHistory } from '../history'
import { Header, Icon, IconBtn, NEW_RIDE, Screen, useApp, type IconName } from '../ui'

export function Activity() {
  const { setRide, go, profile, prefs, t, pn, arr } = useApp()
  const trips = [...getHistory(getSession().participantId).trips].reverse() // newest first
  return (
    <Screen id="activity">
      <Header title={t('act.title')} />
      <ul className="list scroll">
        {trips.length === 0 && <li className="empty">{t('act.empty')}</li>}
        {trips.map((trip, i) => (
          <li key={i} className="suggestion">
            <div className="row static">
              <span className="row-icon"><Icon name="clock" /></span>
              <span className="row-text"><strong>{pn(trip.destination)}</strong><small>{pn(trip.pickup)} {arr} {pn(trip.destination)}</small></span>
            </div>
            <IconBtn id={`act-again-${i}`} icon="refresh" label={t('act.again')} onClick={() => {
              setRide({ ...NEW_RIDE, pickup: trip.pickup, destination: trip.destination, destHistory: [trip.destination] })
              go(profile === 'A' ? 'ride-type' : prefs.guided ? 'g-ride' : 'ride')
            }} />
          </li>
        ))}
      </ul>
    </Screen>
  )
}

const Row = ({ icon, title, value }: { icon: IconName; title: string; value: string }) => (
  <div className="row static">
    <span className="row-icon"><Icon name={icon} /></span>
    <span className="row-text"><strong>{title}</strong><small>{value}</small></span>
  </div>
)

export function Account() {
  const { profile, go, t } = useApp()
  const pid = getSession().participantId || 'guest'
  return (
    <Screen id="account">
      <Header title={t('acc.title')} />
      <div className="scroll settings">
        <div className="account-head"><span className="avatar">{pid[0]?.toUpperCase()}</span><strong>{t('acc.rider', { id: pid })}</strong></div>
        <Row icon="phone" title={t('acc.phone')} value={`+92 3•• ••• ••12 · ${t('acc.phoneHidden')}`} />
        <Row icon="cash" title={t('acc.payment')} value={t('acc.cash')} />
        <Row icon="user" title={t('acc.contact')} value={t('acc.contactVal')} />
        <Row icon="help" title={t('acc.language')} value={t('acc.langName')} />
        {profile === 'B' && (
          <>
            <button data-id="acc-settings" className="secondary set-reset" onClick={() => go('settings')}><Icon name="gear" /><span>{t('set.title')}</span></button>
            <button data-id="acc-privacy" className="secondary set-reset" onClick={() => go('privacy-center')}><Icon name="shield" /><span>{t('pcen.title')}</span></button>
          </>
        )}
      </div>
    </Screen>
  )
}
