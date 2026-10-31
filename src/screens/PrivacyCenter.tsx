// Privacy & safety centre – paper strategy 7 (perceived trust): show what is kept, give the user control over it.
import { useState, type ReactNode } from 'react'
import { getSession, log } from '../logger'
import { getHistory, patchHistory } from '../history'
import { Header, Icon, Screen, useApp, type IconName } from '../ui'

const Item = ({ icon, title, note, children }: { icon: IconName; title: string; note: string; children?: ReactNode }) => (
  <div className="pc-item">
    <span className="row-icon accent"><Icon name={icon} /></span>
    <div className="row-text"><strong>{title}</strong><small>{note}</small>{children}</div>
  </div>
)

export default function PrivacyCenter() {
  const { location, setLocation, toast, t } = useApp()
  const pid = getSession().participantId
  const [hist, setHist] = useState(() => getHistory(pid))
  const [confirming, setConfirming] = useState(false)
  const save = (patch: Parameters<typeof patchHistory>[1]) => { patchHistory(pid, patch); setHist(getHistory(pid)) }

  return (
    <Screen id="privacy-center">
      <Header title={t('pcen.title')} />
      <div className="scroll settings">
        <p className="set-why">{t('pcen.intro')}</p>
        <Item icon="locate" title={t('pcen.loc')} note={t('pcen.locNote')}>
          <button data-id="pc-location" role="switch" aria-checked={location === 'allowed'} className="set-row compact"
            onClick={() => setLocation(location === 'allowed' ? 'denied' : 'allowed')}>
            <span className="set-label">{t('pcen.locAllow')}</span>
            <span className={`switch${location === 'allowed' ? ' on' : ''}`} aria-hidden="true"><span /></span>
          </button>
        </Item>
        <Item icon="clock" title={t('pcen.history')} note={t('pcen.historyNote', { n: hist.trips.length })}>
          <button data-id="pc-history" role="switch" aria-checked={hist.saving} className="set-row compact"
            onClick={() => { log('history_saving', { detail: String(!hist.saving) }); save({ saving: !hist.saving }) }}>
            <span className="set-label">{t(hist.saving ? 'set.on' : 'set.off')}</span>
            <span className={`switch${hist.saving ? ' on' : ''}`} aria-hidden="true"><span /></span>
          </button>
          <button data-id="pc-delete" className="secondary danger-outline" disabled={!hist.trips.length} onClick={() => setConfirming(true)}>
            {t('pcen.delete')}
          </button>
        </Item>
        <Item icon="phone" title={t('pcen.phone')} note={t('pcen.phoneNote')} />
        <Item icon="share" title={t('pcen.share')} note={t('pcen.shareNote')} />
      </div>
      {confirming && (
        <div className="scrim">
          <div className="dialog" role="alertdialog" aria-label={t('pcen.delete')}>
            <h2>{t('pcen.delete')}</h2>
            <p>{t('pcen.deleteQ')}</p>
            <div className="dialog-actions">
              <button data-id="pc-delete-no" onClick={() => setConfirming(false)}>{t('pcen.deleteNo')}</button>
              <button data-id="pc-delete-yes" className="danger-solid" onClick={() => {
                log('history_deleted'); save({ trips: [], dismissed: [] }); setConfirming(false); toast(t('pcen.deleted'))
              }}>{t('pcen.deleteYes')}</button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  )
}
