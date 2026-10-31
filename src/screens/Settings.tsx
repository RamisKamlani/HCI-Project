// "Make the app easier" – paper strategy 2 (adaptive customization & personalization: personalized interface).
// Version B only. Every change applies immediately and is logged as prefs_changed.
import { getParticipant, getSession } from '../logger'
import { decodeAnswers, prefsFor, type Category, type Prefs } from '../prefs'
import type { StrKey } from '../i18n'
import { Header, Icon, Screen, useApp } from '../ui'

type BoolKey = { [K in keyof Prefs]: Prefs[K] extends boolean ? K : never }[keyof Prefs]

function Toggle({ k, label }: { k: BoolKey; label: StrKey }) {
  const { prefs, setPrefs, t } = useApp()
  const on = prefs[k]
  return (
    <button data-id={`set-${k}`} role="switch" aria-checked={on} className="set-row" onClick={() => setPrefs({ [k]: !on })}>
      <span className="set-label">{t(label)}</span>
      <span className={`switch${on ? ' on' : ''}`} aria-hidden="true"><span /></span>
      <span className="switch-text">{t(on ? 'set.on' : 'set.off')}</span>
    </button>
  )
}

function Choice<K extends 'textSize' | 'buttonLevel' | 'layer'>({ k, label, options }: { k: K; label: StrKey; options: [Prefs[K], string][] }) {
  const { prefs, setPrefs, t } = useApp()
  return (
    <div className="set-choice" role="group" aria-label={t(label)}>
      <span className="set-label">{t(label)}</span>
      <div className="segmented">
        {options.map(([v, text]) => (
          <button key={String(v)} data-id={`set-${k}-${v}`} aria-pressed={prefs[k] === v} className={prefs[k] === v ? 'on' : ''}
            onClick={() => setPrefs({ [k]: v } as Partial<Prefs>)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

export default function Settings() {
  const { setPrefs, go, t } = useApp()
  const p = getParticipant(getSession().participantId)
  const cats = p.categories ? p.categories.split(';').map(c => t(`cat.${c as Category}`)).join(', ') : t('cat.experienced')

  return (
    <Screen id="settings">
      <Header title={t('set.title')} />
      <div className="scroll settings">
        <p className="set-why">{t('set.why', { cats })}</p>

        <h2 className="section-title">{t('set.sec.reading')}</h2>
        <Choice k="textSize" label="set.textSize" options={[[0, 'A'], [1, 'A+'], [2, 'A++'], [3, 'A+++']]} />
        <Toggle k="highContrast" label="set.contrast" />
        <Toggle k="readAloud" label="set.readAloud" />
        <Toggle k="autoRead" label="set.autoRead" />

        <h2 className="section-title">{t('set.sec.touch')}</h2>
        <Choice k="buttonLevel" label="set.buttonSize" options={[[1, t('set.size1')], [2, t('set.size2')], [3, t('set.size3')]]} />
        <Toggle k="touchAssist" label="set.touchAssist" />
        <Toggle k="tremorFilter" label="set.tremorFilter" />

        <h2 className="section-title">{t('set.sec.simple')}</h2>
        <Choice k="layer" label="set.layer" options={[[1, t('set.layer1')], [2, t('set.layer2')], [3, t('set.layer3')]]} />
        <Toggle k="guided" label="set.guided" />
        <Toggle k="labels" label="set.labels" />

        <h2 className="section-title">{t('set.sec.feedback')}</h2>
        <Toggle k="autoAdapt" label="set.autoAdapt" />
        <Toggle k="hints" label="set.hints" />
        <Toggle k="voiceSearch" label="set.voiceSearch" />
        <Toggle k="feedback" label="set.feedback" />

        <button data-id="btn-privacy-center" className="secondary set-reset" onClick={() => go('privacy-center')}>
          <Icon name="shield" /><span>{t('pcen.title')}</span>
        </button>
        <button data-id="btn-reset-prefs" className="secondary set-reset" onClick={() => setPrefs(prefsFor(decodeAnswers(p.screener)))}>
          {t('set.reset')}
        </button>
      </div>
    </Screen>
  )
}
