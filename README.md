# RideKHI – adaptive UI research prototype

A simulated ride-hailing PWA set in Karachi. It compares a **Standard** interface (Profile A) with an **Older-adult** interface (Profile B). Profile B implements the seven strategies from Othman, Mohamad Ali & Lee, *Toward Adaptive User Interface Design Strategies for Older Adults: A Thematic Analysis*, IEEE Access, 2026.

Everything is fake: there are no maps API, GPS, drivers, payments, accounts or backend. The app makes no network calls at runtime and works offline once loaded. Interaction logs stay on the device until you export them.

---

## 1. Run it

Requires Node 20.19+ (Vite 8).

```bash
npm install
npm run dev              # http://localhost:5173
npm run dev -- --host    # also on your Wi-Fi: open the "Network" URL on a phone
```

| Command | What it does |
|---|---|
| `npm test` | Logic checks: tap classification, summary maths, CSV escaping, task goals, adaptation rule |
| `npm run contrast` | WCAG contrast check of the colour tokens (A ≥ 4.5:1, B ≥ 7:1) |
| `npm run build` | Production build into `dist/` (includes service worker + manifest) |
| `npm run preview` | Serve `dist/` locally to test the real build / offline mode |

In dev mode, the browser console warns about any participant-facing button or input that has no `data-id`.

## 2. Deploy (static hosting)

The build uses relative paths (`base: './'`), so the same `dist/` folder works at a domain root or a sub-path. All three hosts below serve over HTTPS, which the service worker needs.

- **Netlify:** drag the `dist/` folder onto <https://app.netlify.com/drop>. Or connect the repo with build command `npm run build` and publish directory `dist`.
- **Vercel:** import the repo. It detects Vite automatically (output: `dist`).
- **GitHub Pages:** run `npm run build && npx gh-pages -d dist`. Then in the repo, go to Settings → Pages → branch `gh-pages`. The site is served at `https://<user>.github.io/<repo>/`.

### Install on the study phone

1. Open the deployed URL once while online.
2. Android (Chrome): ⋮ → **Install app**. iPhone (Safari): Share → **Add to Home Screen**.
3. Launch it from the home-screen icon. It now works offline, so aeroplane mode is fine.

> ⚠️ Logs are stored in the browser (`localStorage`) for that one origin and app. On iPhone, the home-screen app and Safari have **separate** storage. Always run the study and export from the same place, and **export after every participant**. Clearing site data deletes the logs.

## 3. Running a study session

### Open the researcher panel

You can open it in any of these ways:
- Add `?researcher=1` to the URL.
- **Long-press the RideKHI logo** (0.8 s) on the Home screen.
- **Long-press the top-right corner** (invisible, 36 × 36 px) on any screen. Use this mid-task.

Nothing you do in the panel, on the task instructions or on the "Task finished" screen is logged.

### Before the first participant
1. Open the panel and use **Clear all data** to remove any test runs.
2. If you like, run one practice task yourself, export it and check the CSVs, then clear again.

### Per participant
1. In the panel, set the **Participant ID** (e.g. `P01`), then **Set**. Setting a new ID resets text size to normal.
2. Choose the **Profile** (A or B) and the **Task set** (1 or 2). These are locked while a task runs and survive a page reload.
3. Press **Start** next to T1. The participant reads the full-screen instruction and taps **Start**. Timing starts at that tap, from a freshly reset Home screen.
4. The task **ends automatically** when its goal is met, and a neutral "Task finished" screen appears. Tap **Continue** to return to the panel.
   - If the participant gives up or hits your time limit: long-press the top-right corner → **Mark failed / gave up**.
   - If a booked ride needs to finish quickly: panel → **Simulate arrival**.
5. Repeat for T2 and T3. The panel's summary table shows each attempt. A retried task gets attempt #2.
6. For a within-subjects design, switch the profile **and** the task set, then run T1–T3 again.
7. **Export** (panel → Data): *Events CSV*, *Task summary CSV* and *All (JSON)*. Exports contain **all** participants.

**Suggested counterbalancing** (within-subjects): rotate four orders across participants.

| Order | First block | Second block |
|---|---|---|
| 1 | A + Set 1 | B + Set 2 |
| 2 | B + Set 1 | A + Set 2 |
| 3 | A + Set 2 | B + Set 1 |
| 4 | B + Set 2 | A + Set 1 |

### Tasks
Defined in [`src/tasks.ts`](src/tasks.ts), where you can edit the instruction text or the goal conditions.

| | Set 1 | Set 2 | Ends when |
|---|---|---|---|
| T1 | Mini, Home → Dolmen Mall Clifton | Mini, Home → Lucky One Mall | ride booked with exactly that pickup / destination / type |
| T2 | Bike, Work → Saddar, change to Tariq Road | Bike, Work → Clifton Beach, change to Boat Basin | booked with the new destination **and** the first one was chosen earlier |
| T3 | AC Car → Airport, cancel after driver assigned | AC Car → Karachi Cantt Station, cancel after driver assigned | cancelled **after** a driver was assigned (any pickup) |

## 4. Data dictionary

### Events CSV: one row per event
| Column | Meaning |
|---|---|
| `participantId`, `profile`, `taskSet`, `taskId` | Session context |
| `timestamp` | Epoch milliseconds |
| `time` | The same moment in ISO format (added for readability) |
| `screenId` | `home`, `pickup`, `destination`, `ride-type`, `confirm` (A) · `where`, `privacy`, `ride` (B) · `driver`, `complete` (both) |
| `eventType` | See below |
| `targetId` | `data-id` of the tapped element (e.g. `btn-confirm-ride`, `dest-saddar`) |
| `x`, `y` | Tap position in CSS px, relative to the app frame's top-left |
| `detail` | Extra info, depending on the event type |

| `eventType` | When | `detail` |
|---|---|---|
| `task_start` / `task_complete` / `task_failed` | Task boundaries | `durationMs=…` on complete/failed |
| `screen_enter` / `screen_exit` | Screen changes | `dwellMs=…` on exit |
| `tap` | Finger down + up with < 10 px movement on an element with a `data-id` | |
| `mis_tap` | The same, but on nothing interactive | What was hit, e.g. `h1.greeting` |
| `repeated_tap` | The same `data-id` tapped again within 1500 ms (logged *in addition to* the `tap`) | |
| `back` | In-app back button or browser/Android back. Also logged where back does nothing (driver screen). | `app` / `browser` |
| `error_shown` | A validation/error message appeared | Error id, e.g. `err-same-place` |
| `undo` | Undo bar used (B) | The undo message |
| `text_size_change` | A / A+ / A++ changed (B) | `0->1` etc. |
| `switch_recommended` | Adaptation rule fired (A only, max once per task) | `rate=…;window=3;threshold=1.5` |
| `app_reload` | The page was reloaded mid-task | |

Scrolling is **not** a tap: a touch scroll never produces a tap or mis-tap. Logging only happens while a task is running.

### Task summary CSV: one row per task attempt
`participantId, profile, taskSet, taskId, attempt, completed (yes/no), durationMs, taps, misTaps, repeatedTaps, backs, errors, undos, switchRecommended (yes/no)`

- `taps` counts **all** taps, including mis-taps; `misTaps` is a subset of it.
- Each appearance of an error message counts once in `errors`.
- The summary is computed from the event log at export time, so the two files always agree.

## 5. What differs between the profiles

Both profiles have the same features and flow; only presentation and interaction differ.

| # | Strategy (paper) | Profile A – Standard | Profile B – Older-adult |
|---|---|---|---|
| 1 | Scalable typography | 16 px body | 21 px body, 1.55 line height, plus **A / A+ / A++** (×1.0 / 1.15 / 1.3) on Home |
| 2 | Enlarged touch targets | ≥ 44 px | ≥ 60 px, 16 px gaps, bordered buttons |
| 3 | Reduced navigation depth | Pickup → Destination → Ride type → Confirm | **Where** (pickup + destination) → **Ride** (type + confirm) |
| 4 | Text-labelled icons | Icon-only buttons and bottom nav | Every icon has a visible label |
| 5 | Explicit errors + undo | Short small red text, no undo | Plain-language boxed messages next to the problem; **Undo** bar after a destination change (8 s) or ride cancel (5 s); plain-language cancel dialog with the safe option first |
| 6 | Transparent privacy prompts | Android-style system prompt | Plain-language explanation screen: **Allow location** / **Enter address instead** |
| 7 | Progressive disclosure | Schedule / promo / add stop always visible | Behind a labelled **More options** button |
| – | Contrast | WCAG AA (lowest pair 4.6:1) | WCAG AAA (lowest pair 7.4:1) |

Minimum taps for T1 via a saved place: **A = 5, B = 4**.

## 6. Settings you may want to change

| What | Where |
|---|---|
| Task wording and goal conditions | `src/tasks.ts` |
| Places, fares, drivers, error texts | `src/data.ts` |
| Simulation speed (`SIM_SPEED = 4`: a 7-min ETA takes ~105 s), driver search time | `src/data.ts` |
| Repeated-tap window (1500 ms) | `REPEAT_WINDOW_MS` in `src/logger.ts` |
| Undo durations (8 s destination / 5 s cancel) | `showUndo` default in `src/App.tsx` / the call in `src/screens/Driver.tsx` |
| Adaptation window and threshold | `ADAPTATION` in `src/adaptation.ts` |
| Colours and sizes per profile | `src/tokens.css` (then run `npm run contrast`) |

## 7. Adaptation hook (logging only)

[`src/adaptation.ts`](src/adaptation.ts) computes the error rate over the last 3 completed screens of the current task: (mis-taps + repeated taps + backs) ÷ 3. If the rate is ≥ `THRESHOLD`, it logs `switch_recommended` once per task, for Profile A only. It **never** changes the UI. Calibrate the threshold from pilot data. To make switching live later, change the session profile at the `log('switch_recommended')` call.

## 8. Code map

```
src/
  App.tsx          screen stack, back handling, global tap logger, task goal detection, overlays
  ui.tsx           context, icons, IconBtn (labelled in B), ErrorMsg, Header, fake map, text-size control
  screens/         Home · Locations (A pickup/destination, B Where + Privacy) · Ride (A ride-type/confirm, B merged) · Driver/Complete
  Researcher.tsx   researcher panel, task instruction and "task finished" screens
  tasks.ts         task sets + goal conditions
  logger.ts        session, event log, summary, CSV/JSON export
  adaptation.ts    logging-only switch recommendation
  data.ts          places, ride types, fares, drivers, error texts
  tokens.css       design tokens (Profile B overrides)
scripts/           contrast.mjs (WCAG check), make-icons.mjs (PWA icons)
```

## 9. Real-phone checklist (do before the study)

- [ ] Install as an app on the actual study phone; open once online, then test in aeroplane mode.
- [ ] Run one full session in each profile and export. Open the CSVs in Excel and check the row counts look right.
- [ ] Check that scrolling the place list doesn't add taps, and that tapping blank space adds `mis_tap`.
- [ ] Check the Android/iPhone back gesture is logged as `back` (`detail=browser`).
- [ ] Check A++ text size on the study phone: nothing cut off, no sideways scrolling.
- [ ] Confirm the long-press on the top-right corner opens the panel, and practise it discreetly.
- [ ] Set screen brightness and auto-lock (e.g. "never") so the phone doesn't sleep mid-task.

## Known limitations

- Logs live in one browser's `localStorage` (~5 MB, roughly 20k events). Export after each participant. Switch to IndexedDB if a study needs more.
- Profile A's permission prompt imitates Android's; on iPhone it will look slightly foreign.
- Profile A input borders are light (typical of modern apps) and don't meet the 3:1 non-text contrast guideline. Text contrast is AA throughout.
- Time spent with the researcher panel open mid-task counts toward task duration.
- If the page reloads mid-task, the task keeps running but the app returns to Home (an `app_reload` event marks it).
