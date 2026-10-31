// Transparent adaptation banner (Version B). Every automatic change says WHY it happened and gives control:
// Undo / OK / "Don't do this again" for applied changes, Yes / No for offers (paper [43]: transparency,
// controllability; strategy 7: perceived trust). Shown in-flow at the top so it never covers a button.
import { hintTarget, type Action } from '../adaptation'
import type { StrKey } from '../i18n'
import { useEffect } from 'react'
import { Icon, useApp, type IconName } from '../ui'
import { speak } from '../assist'

export interface AdaptState { action: Action; id: number }

const ICON: Record<Action['kind'], IconName> = { apply: 'hand', offer: 'star', hint: 'help', explain: 'alert' }

export function AdaptBanner({ state, onUndo, onAccept, onDecline, onMute, onOk }: {
  state: AdaptState; onUndo: () => void; onAccept: () => void; onDecline: () => void; onMute: () => void; onOk: () => void
}) {
  const { ride, prefs, lang, t } = useApp()
  const a = state.action
  let text = ''
  if (a.kind === 'apply') text = t('ad.r1')
  else if (a.kind === 'offer') text = t(a.rule === 'R3' ? 'ad.r3' : 'ad.r6')
  else if (a.kind === 'explain') text = `${t('ad.r4')} ${t(`err.${a.errorId}.b` as StrKey)}`
  else {
    const target = hintTarget(a.screen, !!ride.rideType)
    text = `${a.rule === 'R5' ? t('hint.rage') + ' ' : ''}${target ? t(target.key as StrKey) : ''}`
  }
  useEffect(() => { if (prefs.autoRead) speak(text, lang) }, [state.id])
  return (
    <div className={`adapt-banner ${a.kind}`} role="status" aria-live="polite" data-rule={a.rule} key={state.id}>
      <p>
        <Icon name={ICON[a.kind]} />
        <span>{a.kind === 'hint' && <strong>{t('hint.title')}: </strong>}{text}</span>
      </p>
      <div className="adapt-actions">
        {a.kind === 'offer' ? (
          <>
            <button data-id="ad-yes" className="primary-sm" onClick={onAccept}>{t('ad.yes')}</button>
            <button data-id="ad-no" onClick={onDecline}>{t('ad.no')}</button>
          </>
        ) : (
          <>
            <button data-id="ad-ok" className="primary-sm" onClick={onOk}>{t('ad.ok')}</button>
            {a.kind === 'apply' && <button data-id="ad-undo" onClick={onUndo}>{t('ad.undo')}</button>}
          </>
        )}
        <button data-id="ad-mute" className="link-sm" onClick={onMute}>{t('ad.mute')}</button>
      </div>
    </div>
  )
}
