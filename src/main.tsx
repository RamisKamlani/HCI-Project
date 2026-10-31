import { createRoot } from 'react-dom/client'
// Urdu Nastaliq, bundled (offline). Only the Arabic-script subset, so English keeps the system font.
import '@fontsource/noto-nastaliq-urdu/arabic-400.css'
import '@fontsource/noto-nastaliq-urdu/arabic-700.css'
import './tokens.css'
import './app.css'
import App from './App'

createRoot(document.getElementById('root')!).render(<App />) // no StrictMode: its double-run effects would double-log events in dev

// Dev-only: warn about any participant-facing control without a data-id (logging would miss its identity).
if (import.meta.env.DEV) {
  const seen = new WeakSet<Element>()
  const audit = () => document.querySelectorAll('.app :is(button, a, input, select, textarea, [role=button])').forEach(el => {
    if (seen.has(el) || el.closest('[data-researcher]') || el.hasAttribute('data-id')) return
    seen.add(el)
    console.warn('[data-id audit] missing data-id:', el)
  })
  new MutationObserver(audit).observe(document.body, { childList: true, subtree: true })
}
