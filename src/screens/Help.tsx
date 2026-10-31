// Per-screen plain-language help (Version B). Explicit help reduces the "fear of making mistakes" and
// reliance on family that the paper's preliminary study observed (Table 1); a family call is one tap away.
import { useEffect } from 'react'
import { log } from '../logger'
import { ALL_KEYS, type StrKey } from '../i18n'
import { Icon, useApp } from '../ui'

export default function HelpSheet({ onClose }: { onClose: () => void }) {
  const { screen, toast, t } = useApp()
  const key = `help.${screen}` as StrKey
  useEffect(() => log('help_opened', { detail: screen }), [screen])
  return (
    <div className="scrim bottom" onClick={onClose}>
      <div className="sheet-modal" role="dialog" aria-label={t('help.title')} onClick={e => e.stopPropagation()}>
        <h2><Icon name="help" />{t('help.title')}</h2>
        <p className="help-text">{t(ALL_KEYS.includes(key) ? key : 'help.default')}</p>
        <button data-id="help-call-family" className="secondary" onClick={() => { log('help_call_family'); toast(t('help.calling')) }}>
          <Icon name="phone" /><span>{t('help.callFamily')}</span>
        </button>
        <button data-id="help-close" className="primary" onClick={onClose}>{t('common.close')}</button>
      </div>
    </div>
  )
}
