# Presentation guide: the revised RideKHI (about 12 minutes)

**Goal:** show Ms. Afshan Ejaz that her feedback has been addressed. The app is no longer "simple". It is a real **adaptive interface** built from the paper (Othman, Mohamad Ali & Lee, 2026). It **reduces and measures cognitive load**, and it **adapts to different categories of older adults**.

## Before you start (5 minutes)
- [ ] Open **https://ride-khi.vercel.app/?researcher=1** on a phone, or on a laptop in phone view (F12 → device toolbar).
- [ ] In the panel, press **Clear all data**, set participant **DEMO**, and keep **English**.
- [ ] Have **docs/experimental-plan.pdf** open in another tab.
- [ ] Phone volume up (for read-aloud); internet on (for voice search).
- [ ] Remember: **long-press the RideKHI logo (1 s)** opens the researcher panel.

## 1. Opening: what changed since last time (1 min, Ramis)
> "Last time you said our app was too simple, that it didn't show how cognitive load is reduced, and that it treated older adults as one group. We went back to the paper. It describes seven **adaptive** strategies and three categories of difficulty: cognitive, dexterity, and privacy. Our first version was only a fixed 'big-button' design. The new Version B:
> 1. identifies which **category** of older adult you are,
> 2. **sets itself up** for you,
> 3. keeps **adapting** while you use it,
> 4. **explains** every change,
> 5. and the study now **measures cognitive load** with NASA-TLX and hesitation time.
>
> This is exactly the evaluation the paper's future-work section asks for."

## 2. Demo: categories (3 min, Agha)
1. In the panel press **Run category screener**. Point out the language choice: *"the whole app also works in Urdu."*
2. Answer: Eyesight **Yes**, Hands **Yes**, Memory **No**, Privacy **No**, Ride apps **Often**.
3. The panel shows the result: *dexterity, vision · primary: vision*.
4. Choose **B – Adaptive** → **Close**. Point out the **largest text, high contrast, extra-large buttons**: *"set automatically from the answers (strategy 2: profile-based customisation)."*
5. Open **Settings**: *"the participant can change anything (personalised interface)."*
6. *Optional:* re-run the screener answering **Yes** to memory and **Never** to ride apps. Show the tutorial and the **step-by-step mode** with "Step 2 of 4": *"a different older adult gets a different app."*

## 3. Demo: adapting live (3 min, Agha)
1. **Hesitation (strategy 4):** stay on Home and touch nothing for about 12 seconds. A **Tip** appears and **"Where to?" is outlined**: *"just-in-time help when the user pauses."*
2. **Near misses (strategy 5):** tap twice just *below* "Where to?". A yellow banner appears: *"We made the buttons bigger and turned on touch help…"* Then point at **Undo** and **Don't do this again**: *"every change explains itself and can be reversed. That's the paper's trust and transparency point."*
3. **Lost (strategy 1):** in "Where to?", press **Back** twice. The app *offers* step-by-step mode. Choose **Yes**.
4. **Assistive technology (strategy 6):**
   - Press **Read aloud**.
   - Press **Speak** and say "Dolmen Mall".
5. **Trust (strategy 7):**
   - Book any ride and show the **verified driver**, **plate check**, **ride PIN** and **Share trip**.
   - Show **Account → Privacy & safety**.
6. **Version A, quickly:** panel → **A – Standard**. Show the same task with small icon-only buttons and separate screens: *"same features, conventional design. A runs the same rules silently, so we can see when a Standard user *would* have needed help."*

## 4. How we measure cognitive load (2 min, Ammar)
Start a task in the panel (**Start T1**), do it, and show:
- **SEQ** after the task (1–7).
- In the panel summary, the **Hesitation (s)**, **Help** and **Adapt** columns, and the **Adaptation feed**.
- Press **NASA-TLX**: the six cognitive-load questions (thinking, physical effort, rush, success, effort, stress), giving a 0–100 score.

> "Cognitive load is measured two ways: what people *tell* us (NASA-TLX and SEQ) and what they *do* (hesitation before each touch, help and hint use, mistakes). Every data row also carries the participant's category, so we can see *which kind of older adult* benefits."

## 5. Experimental plan (2 min, Ammar, PDF open)
- **RQ1:** Does the adaptive version improve performance and reduce cognitive load? **RQ2:** For which categories? **RQ3:** Do people keep or undo the adaptations?
- **≥ 8 adults aged 60+** (we aim to include each category), each using **both** versions; four counterbalanced groups (Table 6); two matched task sets.
- **Four tasks:** book; change destination; cancel; and a harder one, *book for tomorrow 9 AM and share with family* (T4).
- **Session about 50 minutes:** consent → screener → version 1 (practice, 4 tasks, SUS, TLX) → version 2 → three questions.
- **Analysis:** averages, the Wilcoxon signed-rank test, a per-category table, and the percentage of adaptations kept.

## 6. Close (30 s, Ramis)
> "Every strategy in the paper is now a concrete feature, the app adapts to different categories of older adults, and the study measures cognitive load directly. Next: a trial run, then sessions with at least eight participants."

---

## Likely questions

| Question | Answer |
|---|---|
| How does it reduce cognitive load? | Fewer decisions per screen (step-by-step mode, layers), recognition instead of recall (picture categories, frequent places, Book again), help exactly when someone pauses, plain-language errors, read-aloud. We measure it with NASA-TLX and hesitation time. |
| How do you know someone's category? | A five-question screener based on the paper's challenge categories. People can belong to several. Version B's starting settings come from it, and the participant can change them. |
| Isn't changing the interface confusing? | That's why every change says why, can be undone, and can be switched off. We measure how many adaptations people keep (RQ3). |
| Isn't Version A unfairly bad? | No. It has the same features (scheduling, sharing, PIN) in a normal modern design, and it meets accessibility contrast standards. |
| Why not just make everything bigger? | Older adults differ. A person with shaky hands needs different help from one who forgets steps. The categories and live adaptation address exactly that, which was your feedback. |
| Only 8 participants? | It's a course-scale within-subjects study. We report effect sizes and per-category results as descriptive. More participants can join the same groups. |
| Urdu? | The full app, tasks and questionnaires are available in Urdu. Language is the same in both versions, so it doesn't bias the comparison. |

## If something goes wrong
- **A banner is in the way:** press **OK**.
- **The page looks odd:** refresh; settings are saved.
- **Voice search fails:** there's probably no internet. Point out that the app explains this and offers typing instead.
