# RideKHI – adaptive UI for older adults (HCI research prototype)

RideKHI is a simulated ride-hailing app (in the style of Careem or Uber) set in Karachi. We use it to test whether **interface adaptations for older adults** make a real-world mobile task easier. The app has two interface profiles with identical features:

- **Profile A – Standard:** a realistic, modern ride-hailing design.
- **Profile B – Older-adult:** the same app with the seven adaptive-UI strategies from Othman, Mohamad Ali & Lee, *Toward Adaptive User Interface Design Strategies for Older Adults: A Thematic Analysis*, IEEE Access, 2026.

The app records every interaction (taps, mis-taps, back presses, errors, time on each screen) and in-app questionnaires (SEQ, SUS). It exports everything as CSV and JSON for analysis. Everything else is simulated: no real maps, GPS, drivers, payments or accounts. It installs as an app and works fully offline.

**Live app:** `<your deployed URL>` · **Source:** <https://github.com/RamisKamlani/HCI-Project>

**Contents**
- [Part 1 – User guide](#part-1--user-guide)
- [Part 2 – Experimental plan](#part-2--experimental-plan)
- [Part 3 – Technical reference](#part-3--technical-reference)

---

# Part 1 – User guide

## 1.1 Try it in two minutes

1. Open the live app with `?researcher=1` added to the URL, e.g. `<your deployed URL>/?researcher=1`. The **researcher panel** opens.
2. Type a participant ID such as `DEMO` and press **Set**.
3. Leave **Profile A – Standard** selected and press **Close**. You are now looking at the app as a participant would.
4. Book a ride:
   1. Tap **Where to?**
   2. Pick a pickup, e.g. **Home**.
   3. Pick a destination, e.g. **Dolmen Mall Clifton**.
   4. Choose **Mini**, then **Choose Mini**, then **Confirm ride**.
   5. Watch the driver being found and the countdown. Try **Cancel ride**.
5. Long-press the **RideKHI logo** (about 1 second) to reopen the panel. Switch to **Profile B – Older-adult**, close the panel, and book the same ride again. Notice the differences:
   - larger text, with an A / A+ / A++ text-size control
   - bigger, labelled buttons
   - pickup and destination on one screen
   - ride type and confirm on one screen
   - plain-language error messages
   - an **Undo** bar after cancelling
   - a privacy explanation before location is used

Nothing is recorded unless a **task** is running, so you can explore freely.

## 1.2 Booking a ride – the two profiles side by side

| Step | Profile A – Standard | Profile B – Older-adult |
|---|---|---|
| Start | Home → **Where to?** (or tap a saved place) | Same, plus a **Text size** control at the top |
| Choose places | **Pickup** screen, then a separate **Destination** screen | One **"Where are you going?"** screen with both fields |
| Use current location | Android-style "Allow RideKHI to access location?" prompt | A plain-language screen explaining why, with **Allow location** or **Enter address instead** |
| Choose ride | **Choose a ride** screen (schedule, promo code and add stop always visible), then a **Confirm** screen | One **Choose your ride** screen; extras hidden behind **More options**; a single **Book Mini · Rs 240** button |
| Change destination | Pencil icon on Confirm | **Change** button, then an 8-second **Undo** bar |
| Driver on the way | Map, driver, car, plate, ETA; icon buttons for call and cancel | The same, with labelled **Call driver** and **Cancel ride** buttons |
| Cancel | Small "Cancel ride?" dialog | Plain-language dialog with **No, keep my ride** first, then a 5-second **Undo** bar |
| Mistakes | Short small red text (e.g. "Select a ride") | Large boxed message saying what to do next |

## 1.3 The researcher panel

**How to open it**

| Method | When to use it |
|---|---|
| Add `?researcher=1` to the URL | At the start of a session |
| Long-press the **RideKHI logo** on Home | Between tasks |
| Long-press the **invisible top-right corner** (36 × 36 px) of any screen | Mid-task, discreetly |

Nothing you do in the panel, on the task instruction screen or on the questionnaires is counted as participant interaction.

**What's in it**

| Section | Purpose |
|---|---|
| **Session** | Participant ID, **Profile** (A/B) and **Task set** (1/2). Locked while a task runs; kept even if the page reloads. The participant can never change the profile. |
| **Participant** | Demographics: age, gender, smartphone use, ride-hailing app use, reading glasses, notes. Press **Save details**. |
| **Tasks** | **Start** each task (T1–T3). While a task runs: **Resume task**, **Simulate arrival**, **Mark failed / gave up**. Also the **SUS questionnaire** button for the current profile. |
| **Summary** | One row per task attempt: done, time, taps, mis-taps, repeated taps, backs, errors and SEQ. Also SUS scores. |
| **Data** | Export **Events CSV**, **Task summary CSV**, **SUS CSV**, **All (JSON)**, and **Clear all data**. |

## 1.4 Running a study session, step by step

**Before the study day**
- Install the app on the study phone (see 1.5). Open the panel and press **Clear all data** to remove test runs.
- Turn auto-lock off, set brightness to a fixed level, and turn on aeroplane mode. The app works offline.

**For each participant**
1. **Set up.** Open the panel and enter the Participant ID (`P01`, `P02`, …) → **Set**. Fill in the **Participant** details → **Save details**.
2. **Choose the first block** from the counterbalancing table (§2.3): set the **Profile** and **Task set**.
3. **Practice (not recorded).** Close the panel and let the participant book one practice ride to **Port Grand**, which isn't used in any task. Nothing is logged outside tasks.
4. **Run T1.** Panel → **Start** next to T1. Read the instruction aloud while the participant reads it on screen, then they tap **Start**.
   - The task **ends automatically** when its goal is reached.
   - If the participant is stuck for 5 minutes or gives up, long-press the top-right corner → **Mark failed / gave up**.
5. **SEQ.** After every task, completed or failed, the participant answers *"Overall, how easy or difficult was this task?"* (1–7), then hands the phone back. Tap **Continue**.
6. Repeat steps 4–5 for **T2** and **T3**.
7. **SUS.** Panel → **SUS questionnaire – Profile X**. The participant answers 10 statements, one per page, and the score is calculated automatically.
8. **Second block.** Switch to the other **Profile** **and** the other **Task set**, do a short practice, then T1–T3 again (each followed by SEQ) and the SUS.
9. **Interview and preference** (on paper; questions in §2.12).
10. **Export.** Panel → Data → download all four files. Do this **after every participant**.

## 1.5 Installing on the study phone

1. Open the live app URL once while online.
2. **Android (Chrome):** ⋮ menu → **Install app**. **iPhone (Safari):** Share → **Add to Home Screen**.
3. Always open it from the home-screen icon. It now runs full-screen and offline.

> ⚠️ Data is stored inside the browser on that phone. On iPhone, the home-screen app and Safari keep **separate** data, so run sessions and export from the same place. Clearing the browser's site data deletes the logs; **export after every participant**.

---

# Part 2 – Experimental plan

## 2.1 Background and research question

Older adults increasingly rely on smartphone services such as ride-hailing, but mainstream app designs assume young users: small text and targets, icon-only controls, deep multi-step flows, terse errors and opaque permission prompts. Othman, Mohamad Ali & Lee (2026) identify seven adaptive-UI strategies for older adults through a thematic analysis. We test them in a realistic task.

**Research question.** Does an interface applying the seven strategies (Profile B) improve older adults' task performance and perceived usability in a ride-hailing app, compared with a standard modern interface (Profile A)?

## 2.2 Hypotheses

| | Hypothesis (Profile B vs Profile A) | Main strategies involved |
|---|---|---|
| **H1** | Higher task **completion rate** | All |
| **H2** | Shorter **time on task** for completed tasks | 3 Reduced depth, 7 Progressive disclosure |
| **H3** | Fewer **mis-taps** and **repeated taps** (also as a share of all taps) | 1 Typography, 2 Touch targets, 4 Labelled icons |
| **H4** | Fewer **back presses** and **errors shown** | 3, 5 Explicit errors + undo, 7 |
| **H5** | Higher perceived ease (**SEQ**) and usability (**SUS**) | All |
| **H6** | Most participants **prefer** Profile B | All |

Exploratory: how participants respond to the location-privacy screen (strategy 6) and to Undo (strategy 5), and whether the logging-only **adaptation rule** fires for participants who visibly struggle in Profile A (§2.8).

## 2.3 Design

- **Within-subjects.** Every participant uses **both** profiles. This controls for large individual differences between older adults.
- **Independent variable:** interface profile (A Standard / B Older-adult).
- **Tasks:** three tasks per profile, from two **matched task sets** with the same steps and difficulty but different places. No participant repeats the same destinations.
- **Counterbalancing:** a 2 × 2 Latin square crosses profile order with task-set order, giving 4 orders, each used 3 times (n = 12):

| Order | Participants | First block | Second block |
|---|---|---|---|
| 1 | P01, P05, P09 | A + Set 1 | B + Set 2 |
| 2 | P02, P06, P10 | B + Set 1 | A + Set 2 |
| 3 | P03, P07, P11 | A + Set 2 | B + Set 1 |
| 4 | P04, P08, P12 | B + Set 2 | A + Set 1 |

## 2.4 Participants

- **Target:** 12 adults aged **60 or over**, aiming for a balanced mix of genders and of smartphone experience.
- **Inclusion:** owns or regularly uses a smartphone (any amount); can read the screen with their usual glasses; can hold a phone and tap.
- **Exclusion:** diagnosed cognitive impairment; uncorrected severe visual impairment; prior exposure to this prototype.
- **Recruitment:** relatives of IBA students and staff, neighbourhood and community groups, and senior citizens' gatherings in Karachi. Convenience sampling.
- **Recorded per participant** (in the app): age, gender, smartphone-use frequency, ride-hailing-app use, reading glasses, notes.

## 2.5 Apparatus and setting

- One Android smartphone (≈ 6.5" screen) with RideKHI installed as an app, running offline in aeroplane mode. Brightness fixed and auto-lock off.
- A quiet room with good lighting; the participant seated and holding the phone.
- The researcher sits beside the participant. A second team member (optional) takes notes.

## 2.6 Tasks

| | Set 1 | Set 2 | Ends when |
|---|---|---|---|
| **T1** – simple booking | Book a **Mini** from **Home** to **Dolmen Mall Clifton** | Mini, Home → **Lucky One Mall** | ride booked with exactly that pickup, destination and ride type |
| **T2** – booking with a correction | Book a **Bike** from **Work** to **Saddar**, change the destination to **Tariq Road**, then confirm | Bike, Work → **Clifton Beach**, change to **Boat Basin** | booked with the new destination, after the first one was chosen |
| **T3** – cancellation | Book an **AC Car** to the **Airport**; when a driver is assigned, **cancel** | AC Car → **Karachi Cantt Station**, then cancel | ride cancelled **after** a driver was assigned |

The app detects completion automatically. The researcher marks a task **failed** if the participant gives up or after **5 minutes**.

## 2.7 Procedure (≈ 50 minutes)

| # | Step | Time |
|---|---|---|
| 1 | Welcome, study explanation, informed consent | 5 min |
| 2 | Demographics (entered by the researcher in the app) | 3 min |
| 3 | **Block 1:** practice booking to Port Grand (not recorded) | 3 min |
| 4 | **Block 1:** T1, T2, T3, each followed by the SEQ | ≈ 10 min |
| 5 | **Block 1:** SUS questionnaire | 3 min |
| 6 | Short break | 2 min |
| 7 | **Block 2:** practice, T1–T3 with SEQ, then SUS (other profile and task set) | ≈ 16 min |
| 8 | Preference question and short interview | 6 min |
| 9 | Debrief and thanks | 2 min |

**Moderator rules (same for every session)**
- Read each task instruction aloud from the screen, translating into Urdu if needed with the same wording every time.
- Give **no help** during a task. If asked, say: *"Please do what you think is right."* Note any request for help.
- No think-aloud during tasks, because it changes timing; comments are collected in the interview.
- Mark a task failed after 5 minutes or if the participant says they want to stop.

## 2.8 Measures

| Measure | Type | Source | Column |
|---|---|---|---|
| Task completion | Effectiveness | automatic goal detection | `completed` |
| Time on task | Efficiency | task start → end | `durationMs` |
| Total taps | Efficiency | event log | `taps` |
| Mis-taps (and mis-tap rate = misTaps ÷ taps) | Errors / accuracy | taps on non-interactive areas | `misTaps` |
| Repeated taps (same control within 1.5 s) | Errors / uncertainty | event log | `repeatedTaps` |
| Back presses | Navigation errors | in-app and phone back | `backs` |
| Error messages shown | Errors | validation messages | `errors` |
| Undo used (B) | Recovery | event log | `undos` |
| Time per screen | Efficiency, hesitation | `screen_exit` dwell time | events CSV |
| **SEQ** (1–7) after each task | Satisfaction (task) | in-app | `seq` |
| **SUS** (0–100) after each profile | Satisfaction (system) | in-app | SUS CSV `score` |
| Preference A / B and reasons | Satisfaction | interview | paper |
| Adaptation recommendation (Profile A only) | Exploratory | rule: (mis-taps + repeated taps + backs) ÷ 3 screens ≥ 1.5 | `switchRecommended` |

## 2.9 Analysis

All analysis is paired (each participant is their own control). We use α = .05, with Holm correction across the primary measures. Tools: Python (pandas, SciPy) or SPSS.

| Measure | Test |
|---|---|
| Completion (per task) | McNemar test |
| Completion (tasks completed out of 3, per participant) | Wilcoxon signed-rank |
| Time on task (completed tasks; per-participant mean per profile) | Paired t-test on log-time, or Wilcoxon if not normal (Shapiro–Wilk) |
| Mis-taps, repeated taps, backs, errors (per-participant totals) | Wilcoxon signed-rank; also mis-tap rate |
| SEQ (per-participant mean) | Wilcoxon signed-rank |
| SUS | Paired t-test or Wilcoxon; each profile also compared with the SUS benchmark of 68 |
| Preference | Binomial (sign) test against 50 % |

- **Effect sizes:** r = Z/√N for Wilcoxon tests, Cohen's d<sub>z</sub> for paired t-tests, with 95 % confidence intervals.
- **Order and learning effects:** compare the B − A difference between participants who started with A and those who started with B (Mann–Whitney). Also compare task-set 1 and task-set 2 performance.
- **Qualitative:** interview answers are coded thematically and mapped to the seven strategies.
- **Exploratory:** we check how often `switch_recommended` fires in Profile A, and whether it matches tasks that were failed or slow.

**Note on interpretation.** Profile B needs fewer taps by design (strategy 3; for example, T1 via a saved place takes 4 taps in B and 5 in A). Lower tap counts and time in B are therefore partly the intended effect of the treatment. We report mis-tap **rates** alongside raw counts.

## 2.10 Pilot

Before the main study, 1–2 pilot participants (60+) run the full procedure. We use the pilot to:
- check the 5-minute limit and the overall session length;
- confirm the driver countdown leaves enough time for T3 (`SIM_SPEED` in `src/data.ts`; currently ≈ 105 s for the AC Car);
- calibrate the adaptation threshold (`ADAPTATION.THRESHOLD`, currently 1.5);
- check the wording of instructions, the Urdu translation, and the SEQ and SUS screens.

Pilot data is cleared before real sessions.

## 2.11 Ethics

- Written informed consent: voluntary, can stop at any time without giving a reason, and the session can be paused.
- The app stores **no names or contact details**, only an ID (P01…) and coarse demographics. The ID-to-name list (if any) is kept separately on paper.
- Data stays on the study phone until exported, and is then stored in the team's private course folder and GitHub repository.
- No real location, payment or personal account is used; all ride data is fictional.
- Course supervisor approval will be obtained before recruitment.

## 2.12 Interview guide (after both blocks)

1. Which version did you prefer, the first or the second? Why?
2. Was anything hard to read or hard to press? Where?
3. Did you ever feel lost or unsure what to do next? When?
4. When something went wrong, did the app help you understand what to do?
5. What did you think about the screen explaining location use? Would you allow it?
6. (If used) What did you think of the **Undo** option?
7. Is there anything you would change to make this app easier for you?

## 2.13 Threats to validity

| Threat | Mitigation |
|---|---|
| Learning and fatigue effects between blocks | Counterbalanced order, matched task sets, practice ride, short break |
| English-only interface | Instructions read aloud (Urdu if needed, scripted); English literacy noted in demographics notes |
| Simulated app, not a real ride | Realistic Karachi places, fares and drivers; the standard profile is a fair modern design, not a strawman |
| Small, convenience sample | Report effect sizes and CIs; treat results as indicative, not generalisable |
| Researcher influence | Same moderator script and no-help rule for everyone |
| Profile B has fewer steps by design | Report rates as well as counts (§2.9) |

---

# Part 3 – Technical reference

## 3.1 Run and test

Requires Node 20.19+ (Vite 8).

```bash
npm install
npm run dev              # http://localhost:5173
npm run dev -- --host    # also on your Wi-Fi: open the "Network" URL on a phone
```

| Command | What it does |
|---|---|
| `npm test` | Logic checks: tap classification, summary maths, CSV escaping, task goals, adaptation rule, SUS scoring, SEQ/demographics in exports |
| `npm run contrast` | WCAG contrast check of the colour tokens (A ≥ 4.5:1, B ≥ 7:1) |
| `npm run build` | Production build into `dist/` (includes service worker and manifest) |
| `npm run preview` | Serve `dist/` locally to test the real build and offline mode |

In dev mode, the browser console warns about any participant-facing button or input without a `data-id`.

## 3.2 Deploy (static hosting)

The build uses relative paths (`base: './'`), so `dist/` works at a domain root or a sub-path. HTTPS is required for the service worker (all of these provide it).

- **Netlify / Vercel:** import the GitHub repo. Build command `npm run build`, output directory `dist`. Works with a private repo.
- **GitHub Pages:** `npm run build && npx gh-pages -d dist`, then Settings → Pages → branch `gh-pages`. Needs a public repo on a free plan.

## 3.3 Data files

**Events CSV:** one row per event.

| Column | Meaning |
|---|---|
| `participantId`, `profile`, `taskSet`, `taskId` | Session context |
| `timestamp`, `time` | Epoch ms, and the same moment in ISO format |
| `screenId` | `home`, `pickup`, `destination`, `ride-type`, `confirm` (A) · `where`, `privacy`, `ride` (B) · `driver`, `complete` (both) · `questionnaire` (SEQ) |
| `eventType` | See below |
| `targetId` | `data-id` of the tapped element (e.g. `btn-confirm-ride`) |
| `x`, `y` | Tap position in CSS px from the app frame's top-left |
| `detail` | Extra info, depending on the event type |

| `eventType` | When | `detail` |
|---|---|---|
| `task_start` / `task_complete` / `task_failed` | Task boundaries | `durationMs=…` |
| `screen_enter` / `screen_exit` | Screen changes | `dwellMs=…` on exit |
| `tap` | Finger down + up with < 10 px movement on a control | |
| `mis_tap` | The same, but on nothing interactive | What was hit, e.g. `h1.greeting` |
| `repeated_tap` | The same control tapped again within 1500 ms (logged in addition to `tap`) | |
| `back` | In-app or phone back (also where back does nothing) | `app` / `browser` |
| `error_shown` | A validation message appeared | Error ID, e.g. `err-same-place` |
| `undo` | Undo bar used (B) | The message |
| `text_size_change` | A / A+ / A++ changed (B) | `0->1` etc. |
| `switch_recommended` | Adaptation rule fired (A only, at most once per task) | `rate=…;window=3;threshold=1.5` |
| `seq` | SEQ answer after a task | 1–7 |
| `app_reload` | Page reloaded mid-task | |

Scrolling never produces a tap or mis-tap. Interaction is only logged while a task runs.

**Task summary CSV:** one row per task attempt:
`participantId, profile, taskSet, taskId, attempt, completed, durationMs, taps, misTaps, repeatedTaps, backs, errors, undos, switchRecommended, seq`, plus the demographics (`age, gender, smartphoneUse, rideHailingUse, glasses, notes`).
- `taps` includes mis-taps.
- Each error message appearance counts once.
- The summary is derived from the event log at export time.

**SUS CSV:** one row per questionnaire:
`participantId, profile, taskSet, timestamp, q1…q10 (1–5), score (0–100)`, plus the demographics.

**All (JSON):** `participants`, `tasks`, `sus` and `events` together.

## 3.4 What differs between the profiles

| # | Strategy (paper) | Profile A – Standard | Profile B – Older-adult |
|---|---|---|---|
| 1 | Scalable typography | 16 px body | 21 px body, 1.55 line height, A / A+ / A++ (×1.0 / 1.15 / 1.3) |
| 2 | Enlarged touch targets | ≥ 44 px | ≥ 60 px, 16 px gaps, bordered buttons |
| 3 | Reduced navigation depth | Pickup → Destination → Ride type → Confirm | Where (both places) → Ride (type + confirm) |
| 4 | Text-labelled icons | Icon-only buttons and bottom nav | Every icon labelled |
| 5 | Explicit errors + undo | Short red text, no undo | Plain-language boxed messages; Undo after a destination change (8 s) or cancel (5 s); safe option first in the cancel dialog |
| 6 | Transparent privacy prompts | Android-style system prompt | Plain-language explanation: Allow / Enter address instead |
| 7 | Progressive disclosure | Schedule, promo and add stop always visible | Behind **More options** |
| – | Contrast | WCAG AA (lowest pair 4.6:1) | WCAG AAA (lowest pair 7.4:1) |

## 3.5 Settings

| What | Where |
|---|---|
| Task wording and goal conditions | `src/tasks.ts` |
| Places, fares, drivers, error texts | `src/data.ts` |
| Simulation speed (`SIM_SPEED = 4`), driver search time | `src/data.ts` |
| Repeated-tap window (1500 ms) | `REPEAT_WINDOW_MS` in `src/logger.ts` |
| SUS statements | `SUS_ITEMS` in `src/logger.ts` |
| Undo durations (8 s / 5 s) | `showUndo` in `src/App.tsx`, and the call in `src/screens/Driver.tsx` |
| Adaptation window and threshold | `ADAPTATION` in `src/adaptation.ts` |
| Colours and sizes per profile | `src/tokens.css` (then run `npm run contrast`) |

## 3.6 Adaptation hook (logging only)

`src/adaptation.ts` computes (mis-taps + repeated taps + backs) over the last 3 completed screens of the current task, divided by 3. If the rate is ≥ 1.5, it logs `switch_recommended` once per task (Profile A only). It **never** changes the UI. To make switching live later, change the session profile at that `log` call.

## 3.7 Code map

```
src/
  App.tsx          screen stack, back handling, global tap logger, goal detection, overlays
  ui.tsx           context, icons, IconBtn (labelled in B), ErrorMsg, Header, fake map, text-size control
  screens/         Home · Locations (A pickup/destination, B Where + Privacy) · Ride (A ride-type/confirm, B merged) · Driver/Complete
  Researcher.tsx   researcher panel, demographics, task instructions, SEQ, SUS
  tasks.ts         task sets + goal conditions
  logger.ts        session, event log, summary, SUS, participants, CSV/JSON export
  adaptation.ts    logging-only switch recommendation
  data.ts          places, ride types, fares, drivers, error texts
  tokens.css       design tokens (Profile B overrides)
scripts/           contrast.mjs (WCAG check), make-icons.mjs (PWA icons)
```

## 3.8 Real-phone checklist

- [ ] Install on the study phone; open once online, then test in aeroplane mode.
- [ ] Run one full session in each profile including SEQ and SUS; export and open the CSVs in Excel.
- [ ] Scrolling the place list adds no taps; tapping blank space adds `mis_tap`.
- [ ] The phone's back gesture is logged as `back` (`browser`).
- [ ] A++ text size: nothing cut off, no sideways scrolling.
- [ ] Practise the top-right-corner long-press.

## 3.9 Known limitations

- Logs live in one browser's `localStorage` (~5 MB, about 20k events). Export after each participant.
- Profile A's permission prompt imitates Android's; on iPhone it looks slightly foreign.
- Profile A input borders are light (typical of modern apps) and below the 3:1 non-text contrast guideline. Text contrast is AA throughout.
- Time with the researcher panel open mid-task counts toward task duration.
- A reload mid-task keeps the task running, but the app returns to Home (marked by `app_reload`).
