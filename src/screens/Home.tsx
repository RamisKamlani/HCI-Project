import { SAVED, place } from '../data'
import { Icon, IconBtn, MapView, NEW_RIDE, Screen, TextSizeControl, useApp, useLongPress, type IconName } from '../ui'

const savedIcon = (id: string): IconName => (id === 'home' ? 'home' : id === 'work' ? 'work' : 'star')

export default function Home() {
  const { go, setRide, toast, profile, openPanel } = useApp()
  const logoPress = useLongPress(openPanel)
  const next = () => go(profile === 'B' ? 'where' : 'pickup')

  return (
    <Screen id="home">
      <header className="topbar">
        <div className="logo" {...logoPress}>{/* not a participant control: taps here are mis-taps */}<span className="logo-dot" />RideKHI</div>
      </header>
      {profile === 'B' && <TextSizeControl />}
      <MapView height={profile === 'B' ? 130 : 200} />
      <section className="sheet">
        <h1 className="greeting">Good day! Where are you going?</h1>
        <button data-id="btn-where-to" className="where-to" onClick={() => { setRide(NEW_RIDE); next() }}>
          <Icon name="search" /><span>Where to?</span>
        </button>
        <h2 className="section-title">Saved places</h2>
        <ul className="list">
          {SAVED.map(id => {
            const p = place(id)!
            return (
              <li key={id}>
                <button data-id={`saved-${id}`} className="row"
                  onClick={() => { setRide({ ...NEW_RIDE, destination: id, destHistory: [id] }); next() }}>
                  <span className="row-icon"><Icon name={savedIcon(id)} /></span>
                  <span className="row-text"><strong>{p.name}</strong><small>{p.area}</small></span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <nav className="bottom-nav">
        <IconBtn id="nav-home" icon="home" label="Home" onClick={() => {}} className="active" />
        <IconBtn id="nav-activity" icon="list" label="Activity" onClick={() => toast('Not part of this study')} />
        <IconBtn id="nav-account" icon="user" label="Account" onClick={() => toast('Not part of this study')} />
      </nav>
    </Screen>
  )
}
