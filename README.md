# RideKHI – an adaptive ride-hailing app for older adults (HCI research prototype)

RideKHI is a simulated Careem/Uber-style app set in Karachi. We built it to test, with older adults, the **seven adaptive user-interface (AUI) strategies** of:

> Othman, S., Mohamad Ali, N., & Lee, H. (2026). *Toward Adaptive User Interface Design Strategies for Older Adults: A Thematic Analysis.* IEEE Access, 14, 43472–43490.

There are two versions with identical features:

- **A – Standard:** a realistic modern ride-hailing app (the baseline).
- **B – Adaptive:** sets itself up for the participant's **category of older adult**, **keeps adapting while they use it**, and **explains every change**.

The app logs every interaction and runs in-app questionnaires: SEQ after each task, and SUS and NASA-TLX after each version. All data exports as CSV/JSON. It works offline, in **English and Urdu**.

| | |
|---|---|
| **Live app** | <https://ride-khi.vercel.app/> (researcher panel: <https://ride-khi.vercel.app/?researcher=1>) |
| **Experimental plan** | [docs/experimental-plan.pdf](docs/experimental-plan.pdf) |
| **Presentation guide** | [docs/presentation-guide.md](docs/presentation-guide.md) |
| **For developers / AI agents** | [CLAUDE.md](CLAUDE.md) |
| **Team** | Ramis Kamlani (29071), Agha Mohsin Hussain (29070), Ammar Danish Shaikh (28304) · Instructor: Ms. Afshan Ejaz · IBA Karachi |

---

# Part 1 – User guide

## 1.1 Try it in three minutes
1. Open <https://ride-khi.vercel.app/?researcher=1>. The **researcher panel** opens.
2. Type `DEMO`, press **Set**, then **Run category screener**. Answer the five questions on the phone, for example *Yes* to "Is small writing hard to read?" and *Yes* to "Do your hands shake?".
3. Choose **B – Adaptive** and **Close**. The app now has big text, high contrast, extra-large buttons and touch help, because of your answers.
4. Book a ride: **Where to?** → a place → a ride → **Book**.
   - Pause for 12 seconds to get a hint.
   - Tap just beside a button twice, and the app enlarges the buttons and tells you why.
   - Try **Read aloud** and **Speak** (voice search; it needs the internet).
5. Long-press the **RideKHI logo** (1 second) to reopen the panel. Switch to **A – Standard** and repeat to see the conventional design.

Nothing is recorded unless a **task** is running, so you can explore freely.

## 1.2 Version B: the paper's seven strategies

| Paper strategy | What Version B does |
|---|---|
| **1 Simplified learning** | Three layers (Basic / Standard / Everything); **step-by-step mode** (one question per screen with a progress bar); **Book again** and "your frequent places" suggestions; a first-use tutorial |
| **2 Customisation & personalisation** | Starts from the participant's category (screener); a **Make the app easier** settings page; a Quick-actions strip next to the fixed menu |
| **3 Usability-based design** | Places browsed by category with pictograms; plain-language ride descriptions; familiar icons; a WhatsApp-style share sheet; full Urdu |
| **4 Just-in-time support** | A hint appears and highlights the next step when the user pauses; fuller explanations of repeated errors; reminders for booked rides |
| **5 Adapting to capabilities** | Near-miss taps → bigger buttons plus **touch help** (a near miss still presses the button); accidental double taps are ignored; large, high-contrast text |
| **6 Assistive technology** | **Read aloud** on every screen; **voice search** for places (English, Roman Urdu, Urdu); sound and vibration feedback |
| **7 Perceived trust** | Location explained before asking; a **Privacy & safety** page (see and delete trip history); verified driver, plate check and **ride PIN**; hidden phone number; **share trip** with family; every automatic change says *why* and can be **undone** or switched off |

Version A has the same features presented conventionally: icon-only buttons, separate screens, every option always visible, short errors, and the standard OS location prompt.

## 1.3 Categories of older adults (screener)
Five picture questions, in English or Urdu, place each participant in one or more categories. These follow the paper's challenge categories (Table 1 / Fig. 1). Version B then starts from that profile:

| Category | Version B starts with |
|---|---|
| Memory & navigation | Basic layer, step-by-step mode, earlier hints, instructions read aloud |
| Hand steadiness | Extra-large buttons, touch help, double-tap filter |
| Eyesight | Largest text, high-contrast colours, read-aloud |
| Privacy-concerned | Privacy explanations everywhere, Privacy & safety on Home |
| New to apps | Tutorial, simpler layer, step-by-step mode |
| Experienced | Everything shown, minimal adaptation |

## 1.4 Adaptations while the app is in use

| When the app notices… | Version B… (Version A only logs it) |
|---|---|
| 2 near-miss taps within 10 s | Enlarges buttons and turns on touch help (**Undo**) |
| No touch for 12 s (8 s for the memory category) | Shows a tip and outlines the next step |
| Back pressed twice in a task | Offers step-by-step mode (**Yes / No**) |
| The same error twice | Explains in more detail what to do |
| The same button pressed 3 times quickly | Explains that pressing again won't help |
| 2 tasks in a row with almost no mistakes | Offers more options at the start of the next task (**Yes / No**) |

Every banner has **Don't do this again**. Settings has a master switch, **Let the app adjust itself to help me**.

## 1.5 The researcher panel
Open it with `?researcher=1`, a long-press on the RideKHI logo, or a long-press on the **invisible top-right corner** of any screen (use this mid-task). Nothing done in the panel is logged.

| Section | Purpose |
|---|---|
| Session | Participant ID, version (A/B), language (English/Urdu, same for both versions), task set (1/2). Locked while a task runs. |
| Participant | Demographics; **Run category screener**; **Reset B settings** to the category defaults |
| Tasks | Start T1–T4; while a task runs: **Resume**, **Simulate arrival**, **Mark failed**. Also the **SUS** and **NASA-TLX** buttons. |
| Summary | Per task: done, time, taps, mis-taps, repeats, backs, errors, hesitation, help, adaptations, SEQ. Plus SUS and Raw TLX scores. |
| Adaptation feed | The last few adaptations applied, offered, undone or "would apply" for this participant |
| Data | Export **Events CSV**, **Task summary CSV**, **SUS CSV**, **TLX CSV**, **All (JSON)**; **Clear all data** |

## 1.6 Running a session (about 50 minutes)
1. **Consent**, then enter the participant code and details in the panel.
2. **Run category screener.** The participant also chooses the language.
3. **Version 1:**
   - Set the version and task set from the group table (plan, Table 6).
   - One **practice** ride to Port Grand (not recorded).
   - **T1–T4**, each followed by the in-app SEQ.
   - Then **SUS** and **NASA-TLX**.
4. **Version 2:** the same with the other version and task set.
5. **Preference and three questions** (on paper), then **export** all files.

Rules: no help during tasks ("Please do what you think is right"), and a 5-minute limit per task.

## 1.7 Install on the study phone
Open the live URL once while online, then: **Android (Chrome)** ⋮ → *Install app*; **iPhone (Safari)** Share → *Add to Home Screen*. Turn auto-lock off and the volume up.
- Everything works offline, including the Urdu font. Voice search is the exception: it needs the internet.
- Data is stored in the browser on that phone, so **export after every participant**.

---

# Part 2 – Experimental plan (summary)
The full, simple-to-run plan is in **[docs/experimental-plan.pdf](docs/experimental-plan.pdf)** (source: `docs/experimental-plan.html`).

- **RQ1:** Does the Adaptive version improve performance and **reduce cognitive load** vs. the Standard version?
- **RQ2:** Does the benefit differ between **categories of older adults**?
- **RQ3:** Do older adults **keep or undo** the automatic adaptations?
- **Design:** within-subjects; **6 adults aged 60+ (pilot), run by a helper ([guide](docs/helper-guide.md))**; four counterbalanced groups; two matched task sets of **four tasks**:
  - T1 book
  - T2 change destination
  - T3 cancel after a driver is assigned
  - T4 book for tomorrow 9 AM and share with family
- **Measures** (automatic):
  - completion, time, **hesitation** (time to first touch per screen), mistakes, help and hints
  - adaptations kept or undone
  - **SEQ** (1–7), **SUS** (0–100), **NASA-TLX** (0–100)
  - category on every row
- **Analysis:** averages per version; Wilcoxon signed-rank test (A vs B); a descriptive B−A table per category; the percentage of adaptations kept; SUS vs. the benchmark of 68.

---

# Part 3 – Technical reference

## Run, test, deploy
```bash
npm install
npm run dev -- --port 5199     # 5173 may be taken by another local project
npm test                       # vitest: logging, summary, categories→prefs, adaptation rules, voice matching, Urdu coverage, tasks
npm run contrast               # WCAG check: A ≥ 4.5:1; B and B-high-contrast ≥ 7:1
npm run build                  # production build + PWA service worker
node scripts/cdp.mjs steps.mjs # headless-Chrome end-to-end driver
```
Vercel deploys automatically from `main`. Netlify, or any static host, also works (build `npm run build`, output `dist`).

## Data files
**Events CSV:** one row per event: `participantId, profile, taskSet, taskId, timestamp, time, screenId, eventType, targetId, x, y, detail`. Event types:

| Group | Event types |
|---|---|
| Task | `task_start`, `task_complete`, `task_failed` (`durationMs`), `seq` |
| Screens and taps | `screen_enter`, `screen_exit` (`dwellMs`), `tap`, `mis_tap`, `repeated_tap`, `back` (`app`/`browser`), `error_shown` |
| Adaptation | `adaptation_applied` / `_offered` / `_accepted` / `_declined` / `_undone` / `_muted` / `_would_apply` (A), `hint_shown`, `assisted_tap`, `filtered_tap`, `prefs_changed` (`old->new;user/adaptation/undo`) |
| Assistive and trust | `tts_used`, `voice_search` (transcript, matched place), `help_opened`, `help_call_family`, `share_trip`, `suggestion_used`, `suggestion_dismissed`, `tutorial_step`, `history_deleted`, `history_saving` |
| Other | `undo`, `app_reload` |

Scrolling never counts as a tap. Events are recorded only while a task runs. A near miss is always logged as `mis_tap`, even when touch help pressed the button, so mis-taps stay comparable between A and B.

**Task summary CSV:** one row per task attempt:
- `completed, durationMs, taps, misTaps, repeatedTaps, backs, errors, undos`
- `hesitationMs, helps, hints`
- `adaptationsApplied, adaptationsRejected, wouldAdapt, assistedTaps, filteredTaps`
- `voiceSearches, readAlouds, prefsChanges, seq`

Every row is joined with demographics, `categories`, `primaryCategory` and `screener`.

**SUS CSV:** `q1…q10`, `score` (0–100). **TLX CSV:** `mental, physical, temporal, performance, effort, frustration` (1–10) and `rawTlx` (0–100, higher = more workload). Both carry demographics and categories. **All (JSON):** participants, tasks, SUS, TLX and events.

## Results report (after the sessions)
1. On every study phone: researcher panel → **Data → All (JSON)**. Copy each file into a `data/` folder in the project. This folder is git-ignored, so participant data never goes to GitHub.
2. Optional: type the paper preference notes into `data/preferences.csv`. Start from the [template](docs/preferences-template.csv) (`participantId,preferred,comment`, where `preferred` is A or B).
3. Run `npm run report`. This writes **`report/results.pdf`** (and `results.html`) with all six required sections:
   - title and objective, methodology, data collection
   - results: tables, bar charts, per-task, per-category and adaptation results
   - analysis and discussion (Wilcoxon tests), and the conclusion (hypotheses table)

Every number is computed from the exports. With fewer than 8 participants who used both versions, the report automatically calls the study a **pilot**.

## Settings you may want to change

| What | Where |
|---|---|
| Tasks (English + Urdu) and goals | `src/tasks.ts` |
| Places, fares, drivers, contacts, simulation speed | `src/data.ts` |
| Category → default settings | `prefsFor()` in `src/prefs.ts` |
| Adaptation thresholds | `RULES`, `ASSIST_PX`, `TREMOR_MS` in `src/adaptation.ts` |
| All text, English and Urdu | `src/i18n.ts` (a test requires every key to have Urdu) |
| Colours and sizes | `src/tokens.css` (then run `npm run contrast`) |

The architecture, file map and rules that protect the study data are in **[CLAUDE.md](CLAUDE.md)**.

## Known limitations
- Logs live in one browser's `localStorage` (about 5 MB), so export after each participant.
- Voice search needs the internet. Read-aloud voices, especially Urdu, depend on the phone. Vibration is Android-only.
- The Urdu SUS and TLX are our own translations, not validated versions.
- Time spent with the researcher panel open mid-task counts toward task duration.
