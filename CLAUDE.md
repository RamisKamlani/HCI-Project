# CLAUDE.md – context for agents working on this repo

## What this is
**RideKHI**: a simulated Karachi ride-hailing PWA built for an IBA Karachi HCI course project. Team: Ramis Kamlani, Agha Mohsin Hussain, Ammar Danish Shaikh. Instructor: Ms. Afshan Ejaz.

The app exists to run a **user study with older adults (60+)**. It compares two interface conditions:
- **A – Standard:** a realistic modern ride-hailing app. It must stay a fair, well-designed baseline, never a strawman.
- **B – Adaptive:** an Adaptive UI implementing the seven strategies of **Othman, Mohamad Ali & Lee, "Toward Adaptive User Interface Design Strategies for Older Adults: A Thematic Analysis", IEEE Access 2026**. It personalises itself per *category of older adult* and adapts while in use.

Nothing is real: no maps API, GPS, payments, accounts or backend. It works fully offline. All data lives in `localStorage` until the researcher exports it.

- Live: https://ride-khi.vercel.app/. Vercel auto-deploys `main` from the private GitHub repo `RamisKamlani/HCI-Project`.
- Docs: `README.md` (user guide + plan summary), `docs/experimental-plan.html` → `docs/experimental-plan.pdf` (Milestone 1 plan). Regenerate the PDF with headless Edge; the command is in the HTML's top comment.

## Current status (updated November 2026) – read this first
- **The app is finished and deployed** (all 7 phases below are done). The project is now in the **data-collection and results-report** stage.
- **Course deliverable in progress:** a results report covering title and objective, methodology, data collection, results with tables and charts, analysis and discussion, and conclusion. It is produced by **`scripts/report.mjs`** from the app's real exports (see "Results report" below).
- **🚫 Never fabricate, simulate or "fill in" participant data or results for a submission.** The user once asked for invented results; that was declined. The agreed path is to run real sessions (even a small pilot of 3–6 older adults) and generate the report from the exports. If there are fewer than 8 participants, the report calls the study a **pilot** instead of padding numbers. Test fixtures for the generator live in `scripts/report.test.mjs` only, and anything built from them is watermarked **TEST DATA – NOT REAL RESULTS**.
- **Study protocol:** see `docs/experimental-plan.pdf`. In short: within-subjects, 6 adults aged 60+ (pilot, helper-run per `docs/helper-guide.md`; data comes back as WhatsApp JSON files), four counterbalanced groups, T1–T4, SEQ after each task, SUS and NASA-TLX after each version, and three preference questions recorded on paper (`docs/preferences-template.csv`).

## Results report
```bash
# 1. In each phone's researcher panel: Data → "All (JSON)". Put every exported file in data/ (git-ignored).
# 2. Optional: data/preferences.csv (participantId,preferred,comment) from the paper notes; template in docs/.
node scripts/report.mjs data            # → report/results.html + report/results.pdf (headless Edge)
```
- `scripts/report-lib.mjs` is pure and tested: it merges JSON exports (deduplicating events and task rows), builds per-participant A/B metrics, runs the Wilcoxon signed-rank test (exact for n ≤ 20), and produces the category table, the adaptation-kept percentage, SVG bar charts, and rule-based discussion and conclusion text that reflects the actual direction and significance.
- Only the first attempt of each task counts in the comparisons. Time is averaged over completed tasks. Mistakes = misTaps + repeatedTaps + backs + errors.

## Commands
```bash
npm run dev            # Vite dev server. Port 5173 is often taken by another project here: use --port 5199
npm test               # vitest (logic: logging, summary, prefs/categories, tasks, i18n completeness, suggestions)
npm run contrast       # WCAG check of tokens: A ≥ 4.5:1, B and B-high-contrast ≥ 7:1
npm run build          # tsc + vite build + PWA service worker
node scripts/cdp.mjs steps.mjs   # headless-Chrome e2e driver (use when the Playwright MCP is unavailable)
```
Always run `npx tsc`, `npm test`, `npm run contrast` and `npm run build` before declaring work done.

## Architecture (src/)
| File | Role |
|---|---|
| `App.tsx` | Screen stack (no router), browser-back sentinel, **global tap logger** (pointerdown→pointerup, < 10 px = tap; scrolls never count), task goal detection, overlays (researcher panel, task intro, SEQ, SUS, screener, help), prefs → CSS tokens |
| `ui.tsx` | `AppCtx` (`useApp()`), `Ride` state + `NEW_RIDE`, `ScreenId`, icons, `IconBtn` (labels shown when `prefs.labels`), `Header` (B adds Help), `ErrorMsg` (logs `error_shown`), `startScreen()` |
| `prefs.ts` | `Prefs` model, older-adult **categories** (cognitive, dexterity, vision, privacy, novice), `classify()`, `prefsFor(answers)`, `STANDARD_PREFS` (always used in A), per-participant B prefs storage |
| `i18n.ts` | `{key: {en, ur}}` dictionary + `tr()`. Use `t()` from `useApp()`. **Every new key needs both `en` and `ur`**; a test enforces it. Language is per participant and applies to BOTH conditions (it must never confound A vs B). |
| `assist.ts` | Assistive tech: `speak()` (speechSynthesis), `listen()` (SpeechRecognition; offline → `'offline'` error), `matchPlace()` (fuzzy English / Roman Urdu / Urdu-script aliases, tested), `feedback()` (WebAudio tones + `navigator.vibrate`). Everything is feature-detected. |
| `history.ts` | Per-participant trip history (seeded `PAST_TRIPS`), dismissed suggestions, "tutorial seen", and `frequentPlaces()` ranking |
| `logger.ts` | Session, event log, `summarize()` (one row per task attempt), SEQ/SUS, participants (demographics + screener categories), CSV/JSON export |
| `adaptation.ts` | Pure `AdaptationEngine` (rules R1–R6, thresholds in `RULES`, `ASSIST_PX`, `TREMOR_MS`) and `hintTarget()`. It's fed by `onLog()` in `App.tsx`. B shows actions via `screens/AdaptBanner.tsx`; A runs in **shadow mode** and only logs `adaptation_would_apply`. |
| `tasks.ts` | Task sets 1 & 2, T1–T4, each with a `goal(ride)` predicate. The app ends a task automatically when its goal is true. |
| `data.ts` | Places (with `kind` content category), ride types and fares, drivers, contacts, schedules, error copy, `SIM_SPEED` |
| `Researcher.tsx` | Researcher panel, demographics, category **Screener**, task intro, SEQ, SUS (fixed styling, identical in both conditions) |
| `screens/` | `Home`, `Locations` (A pickup/destination, B `Where`, guided `GuidedPlace`, `Privacy`), `Ride` (A ride-type/confirm, B `RideAndConfirm`, guided `GuidedRide`/`GuidedConfirm`, `Scheduled`), `Driver`/`Complete`, `Settings`, `PrivacyCenter`, `Help` |
| `tokens.css` / `app.css` | Design tokens: `:root` = A, `[data-profile='B']` overrides, `[data-contrast='high']`. B sizes scale with `--scale`/`--tap`, which are set from prefs in `App.tsx`. |

## Paper strategy → implementation (keep this mapping true)
| Paper strategy | Where |
|---|---|
| 1 Simplified learning: multi-layered (layers 1–3), minimal interaction (Home pre-filled as pickup, Book again, auto-advance), user-specific suggestions, step-by-step | `prefs.layer`, `prefs.guided`, `screens/Home.tsx`, guided screens, `history.ts` |
| 2 Customisation: profile-based (screener → `prefsFor`), personalised interface (Settings), split adaptive interface (Home quick-actions strip) | `prefs.ts`, `Screener`, `screens/Settings.tsx`, `Home.tsx` |
| 3 Usability-based: content-oriented navigation (category chips with pictograms), familiar elements (WhatsApp-style share, landmarks, Urdu), plain-language ride descriptions | `screens/Locations.tsx`, `Ride.tsx`, `i18n.ts` |
| 4 Persuasive just-in-time: hesitation hints (R2), rage-tap help (R5), repeated-error explanation (R4), reminders on the scheduled screen | `adaptation.ts`, `AdaptBanner.tsx`, `Ride.Scheduled` |
| 5 Adapting to capabilities: R1 auto-enlarge + touch assist after near misses, tremor filter | `adaptation.ts` + the global pointer handler in `App.tsx` (`nearestControl`, `assisted_tap`, `filtered_tap`) |
| 6 Assistive tech: Read aloud (header button + Home quick action; reads heading + help), auto-read of guided questions / hints / errors (`prefs.autoRead`), voice search in the place picker (shows the match as a row to confirm, never auto-picks), tap/success/error tones + vibration | `assist.ts`, `ui.Header`/`useReadAloud`, `Locations.VoiceSearch`, `App.tsx` pointer handler |
| 7 Perceived trust: privacy explainer, privacy centre, verified driver, PIN, masked calls, share trip, transparent adaptations (why + Undo / Yes-No / Don't do this again, a master `autoAdapt` switch) | `Locations.Privacy`, `PrivacyCenter`, `Driver.tsx`, `AdaptBanner.tsx`, `Settings` |

## Rules that protect the study data (don't break these)
- **Every participant-facing interactive element needs a stable `data-id`.** In dev, a console warning flags any that are missing.
- **Researcher-only UI must carry `data-researcher`**, so its taps are never logged.
- **Logging happens only while a task runs** (`log()` is gated). New event types go through `log()` in `logger.ts`.
- **No React StrictMode.** Its double effects would double-log events.
- **Task goals must not be shortcut by B features.** `PAST_TRIPS` deliberately avoids every task destination, and a test checks this.
- **A and B must expose the same features;** only presentation and interaction differ. When adding a capability to B, give A a conventional equivalent. Examples: share and schedule in A's dropdowns, PIN shown small in A.
- **Toasts use `pointer-events: none`** so they never block a tap.
- **Git:** never add AI attribution (no `Co-Authored-By: Claude`, no "Generated with Claude Code") to commits or PRs.

## Status / roadmap (approved plan, built phase by phase)
1. ✅ Foundation: prefs, categories, screener, settings, prefs-driven tokens, i18n plumbing.
2. ✅ Paper UI: layers, guided wizard, suggestions and quick actions, content cards, Help, trust features (verified driver, PIN, share, privacy centre, masked calls), schedule state, **T4**.
3. ✅ Adaptation engine:
   - R1 near misses → bigger buttons + touch assist
   - R2 hesitation → hint + target outline
   - R3 ≥ 2 backs → offer guided mode
   - R4 the same error twice → explanation
   - R5 rage taps → hint
   - R6 two clean tasks → offer the next layer

   Also: transparency banners, touch assist, the tremor filter, and A's shadow mode.
4. ✅ Assistive tech (read-aloud, voice search, feedback). Also: real **Activity** (trip history + Book again) and **Account** screens in both versions; the bottom nav no longer says "Not part of this study".
5. ✅ Full Urdu: every participant-facing string, place/area/contact/driver names, errors (`err.<id>.a|b` keys), task instructions (`Task.ur`), SEQ/SUS (`SUS_ITEMS_UR`). RTL arrows (`arr`), Urdu prices (`money`), and a bundled Noto Nastaliq Urdu font (precached for offline use). The researcher panel stays English on purpose.
6. ✅ Research tooling:
   - NASA-TLX (raw, 6 items, 1–10 scale, `tlxScore` → 0–100) in English/Urdu, per condition.
   - Summary columns: `hesitationMs` (mean time to first touch per screen), `helps`, `hints`, `adaptationsApplied`/`Rejected`, `wouldAdapt` (A shadow), `assistedTaps`, `filteredTaps`, `voiceSearches`, `readAlouds`, `prefsChanges`. Categories and screener answers are joined onto every export row.
   - TLX CSV.
   - An adaptation feed in the panel.
7. ✅ Docs and deploy: README (user guide + paper map + data dictionary), the revised `docs/experimental-plan.pdf` (RQ1–RQ3, T4, TLX, categories), `docs/presentation-guide.md`, pushed to `main` (Vercel auto-deploys).

## Gotchas
- Port 5173 is used by an unrelated local project, so use another port.
- The Playwright MCP is often disconnected; `scripts/cdp.mjs` drives the installed Chrome instead. It dispatches real mouse events, so the app's tap logger sees them. Set React inputs with the native value setter plus an `input` or `change` event.
- **Adaptation event types:**
  - `hint_shown`
  - `adaptation_applied` / `_offered` / `_accepted` / `_declined` / `_undone` / `_muted` / `_would_apply`
  - `assisted_tap`, `filtered_tap`
  - `prefs_changed` (`detail` = `old->new;user|adaptation|undo`)

  A near miss is still logged as `mis_tap`, so misTaps stays comparable between A and B.
- **R6 timing:** the R6 offer fires as a task ends, so `App.tsx` queues it (`pendingOffer`) and shows it when the next task starts.
- **Layout:** fixed parts of a screen never shrink (`.screen > :not(.scroll)`). At large text sizes, B screens scroll as a whole.
- **Testing speech in headless Chrome:** mock `speechSynthesis.speak`, `navigator.vibrate`, and BOTH `window.SpeechRecognition` and `webkitSpeechRecognition` (this Chrome has the unprefixed one).
- **Known limitation:** an `ErrorMsg` that stays on screen logs `error_shown` once. R4 fires when the same error appears again after it had gone away.
- `localStorage` keys: `hci-session-v1`, `hci-log-v1`, `hci-participants-v1`, `hci-sus-v1`, `hci-tlx-v1`, `hci-prefs-v1`, `hci-history-v1`. **Clear all data** in the panel wipes all of them.
- **Localisation helpers** on `useApp()`:
  - `t()`
  - `pn(id)` / `pa(id)` for place name and area
  - `money(n)`
  - `arr` for the direction-aware route arrow
  - `nm(o)` for a person's name with its Urdu version

  Never render `place(x).name` or `RIDE_TYPES[].name` directly.
- **Urdu text** uses Nastaliq, which needs `line-height` ≥ 2 (`:root[lang='ur']` rules in `app.css`). Plates and the PIN are isolated as left-to-right.
