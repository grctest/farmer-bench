# Preventive herd-health farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/48-preventive-herd-health-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk already reads like a preventive programme: a herd-work card with open trim/weigh/drench sessions, fridge temperature, excursion count and vaccine efficacy (`src/_astro/src/components/game/animals-desk.tsx:101-189`), a mineral-safety panel with deficiency flags, copper band, withdrawal clock and sale gate (`:805-961`), treatment clocks that name the owning product (`src/_astro/src/game/herd-plan.ts:1705`), an ordered sale gate with "not-published" checks (`:855-918`), and a glossary that defines fridge excursion/efficacy and deworming (`src/_astro/src/game/glossary.ts:906-907`, `:1016`). Dedicated verbs exist for health programmes, diagnostics, vaccination and copper assessment (`src/_astro/src/game/action-catalog.ts:524-644`). Missing are the Health Programme screen with a task schedule/due list, a noisy diagnostic band with "what this means", and separate efficacy/coverage chips — a "done" task is not yet distinguished from immunity. Result ranges, efficacy decay and coverage effects are engine truth.

## What the prompt asks for

- See the programme: every scheduled task, due/overdue, last result, coverage, fridge state, quarantine and next enabling action.
- Schedule well: set tasks by interval, read due dates across the year boundary, know whether a diagnostic can run early.
- Run diagnostics: submit samples with the operator's real skill, read a noisy result honestly, see what changes.
- Route vaccination: give the right vaccine to the right herd, avoid duplicate doses/charges, see which disease risks consume coverage.
- Keep the fridge cold: watch temperature/excursions, recover after a power outage, know how efficacy decayed.
- Understand coverage: compare farm-wide and per-herd coverage and what coverage gates.
- Weigh the programme: reconcile prevention cost against what it avoided, complete vs deliberate-gap season.
- Deal visible before commitment: task cost, vet charge, vaccine cost, expected efficacy, due date and coverage change.
- In-dialog receipt with "Do another"; a "not measured" fridge state rather than a zero.
- Accessibility: keyboard map→card→tab→task→dialog, non-color states, units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Health header (coverage, due, fridge, quarantine) | partial | partial | no | Herd-work card shows fridge/efficacy/excursions; species header shows quarantine via sale gate (`src/_astro/src/components/game/animals-desk.tsx:101-189`, `src/_astro/src/game/herd-plan.ts:855-918`). |
| Due / overdue / completed task list | no | partial | no | No health task list; `schedule_health_programme` is a form (`src/_astro/src/game/action-catalog.ts:636-644`). |
| Diagnostic result as a band + meaning | partial | partial | no | `run_herd_diagnostic` action; glossary says a diagnostic is a sample not certainty; no band UI (`src/_astro/src/game/action-catalog.ts:524-531`, `src/_astro/src/game/glossary.ts:906`). |
| Vaccination + duplicate-dose exclusion | partial | yes | no | `husbandry-vaccinate` action; no dialog excluding already-covered animals (`src/_astro/src/game/action-catalog.ts:596-604`). |
| Fridge temperature / excursions / efficacy | yes | yes | no | Card shows `Fridge {temp} °C`, excursions, efficacy, with 4 °C target and 9 °C excursion constants (`src/_astro/src/components/game/animals-desk.tsx:93-94`, `:116-135`). |
| "Not measured" fridge (no false zero) | partial | partial | no | Other surfaces use `NotPublished`; fridge card always prints a reading (`src/_astro/src/components/game/animals-desk.tsx:771-777`). |
| Coverage (farm/per-herd, what it gates) | no | no | no | No coverage projection; glossary defines coverage indirectly (`src/_astro/src/game/glossary.ts:906-907`). |
| Quarantine / sale gates visible | yes | yes | no | Ordered sale gate checks quarantine and standstill with days/remedy (`src/_astro/src/game/herd-plan.ts:855-918`). |
| Deficiency / copper / withdrawal / gate | yes | yes | no | Mineral-safety panel with flags, band, withdrawal clock and sale gate (`src/_astro/src/components/game/animals-desk.tsx:805-961`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| "Not published" honesty | yes | yes | no | "Flag source and age: not published", `NotPublished` helper (`src/_astro/src/components/game/animals-desk.tsx:951-958`, `:771-777`). |
| AI cockpit health job view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No Health Programme screen.** No schedule calendar or due/overdue/completed list; `schedule_health_programme` is a generic form (`src/_astro/src/game/action-catalog.ts:636-644`).
- **No diagnostic band or "what this means".** The action exists but the result is not presented as a noisy band with confidence (`src/_astro/src/game/action-catalog.ts:524-531`).
- **No separate efficacy/coverage chips.** A done task is not distinguished from protection; "task completed" can read as immunity.
- **Fridge has no "not measured" state.** The card always prints a temperature whereas other panels use explicit `NotPublished` (`src/_astro/src/components/game/animals-desk.tsx:127`, `:771-777`).
- **No coverage view.** Nothing compares farm-wide/per-herd coverage or states what coverage does and does not gate.
- **Raw ids on a player surface.** Herd-work sessions and linked rows print `font-mono` ids (`src/_astro/src/components/game/animals-desk.tsx:147-150`, `:437-438`).
- **No duplicate-dose dialog or season avoided-cost reconciliation.**

## Proposed UX

Reuse the Animals desk, shared `ActionDialog`, `Receipt`, `MetricGauge`, `CalendarStrip`, `Clock`, plan queue and inbox — no new desk.

- **Health card** on the farmstead board: tasks due/overdue, fridge temperature with source label, coverage chip and quarantine chip, reusing the herd-work card and `NotPublished` pattern (`src/_astro/src/components/game/animals-desk.tsx:93-135`, `:771-777`).
- **Health Programme screen** as tabs (Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage, History): Today is a due list sorted overdue-first with one action per row; Schedule is a `CalendarStrip` of tasks with interval, next due and last done, and a reschedule dialog that explains the due-date effect.
- **Diagnostics**: a request form (kind/herd pickers, bounded samples, operator skill read-only with source) and a result band with a confidence word and a "what this means" line; never a single certain number.
- **Vaccines**: inventory with fridge requirement, doses given and animals covered; the dialog shows the existing dose and excludes already-covered animals by name rather than silently charging twice.
- **Cold chain**: temperature line, excursion minutes, efficacy decay, power source and a service action; show "not measured for this herd" with the sensor source when no reading exists.
- **Coverage**: two bars — farm-wide and per-herd — with the diseases affected and a note that coverage gates infection risk, not sale; the sale gate remains authority (`src/_astro/src/game/herd-plan.ts:855-918`).
- **Receipt** stays in dialog with record, fridge efficacy used, coverage delta and next due date, "Do another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `health call · herd · task/diagnostic state · rejected code`.

**Mode standard.** Guided Farm makes prevention feel like promises kept: level 1 for the daily due-task stamp, level 2 for a calm cold-chain excursion card or a diagnostic band resolving, and a level-3 recap seal for an outbreak-free year — rare, earned and skippable. The schedule and vaccination dialogs stay at level 1 because the player is reading intervals and efficacy. Manual is level 1 throughout: a herd manager runs diagnostics, vaccinates and services power with focus, bounded sample counts and no gauge animation behind a form. The AI cockpit is level 0–1: each programme call, due-task state and diagnostic result is shown with its rejected code, no alarm theater. In every mode a completed task is shown separately from efficacy and coverage chips, a diagnostic is a band with a confidence word, and a fridge with no reading says "not measured" — never a zero-excursion success — so honesty holds across all three surfaces.

## Data and server needs

- Project a herd-health view with scheduled tasks (kind, interval, due/overdue/last result), coverage (farm and per-herd), fridge readings with source, quarantine and vet account.
- Publish diagnostic request inputs (samples, operator skill with source) and the result as a band with confidence word, not a point estimate.
- Publish vaccine inventory, fridge requirement, doses given and covered animals so duplicates can be excluded by name.
- Publish fridge reading source and an explicit "not measured" state when no real excursion data exists — never a zero-excursion reading.
- Publish coverage's effect (infection risk only vs sale eligibility) and the diseases it touches.
- Keep diagnostic ranges, efficacy decay, transmission and coverage effects in the engine; the UI displays outputs and reasons.
- Redaction/privacy: herd ids are farm-internal; lead with herd/species, ids only as disambiguators (`src/_astro/src/components/game/animals-desk.tsx:147-150`).

## Accessibility

- Keyboard path: map → Health card → tab → task → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Due/overdue/quarantine/excursion/efficacy carry icon + word, never color alone; fridge reading's accessible name includes its source.
- Units everywhere: `48 head`, `3.2 °C`, `40 min above range`, `96% efficacy`, `coverage 82%`; `fmt` adds units (`src/_astro/src/components/game/animals-desk.tsx:252-261`).
- Fridge log and coverage have text summaries and table toggles; `Clock` provides countdown text (`src/_astro/src/components/game/animals-desk.tsx:911-920`).
- Reduced motion removes temperature gauge animation; numbers final.
- 8th-grade copy; efficacy, excursion, coverage, quarantine and reportable disease explained on first use (`src/_astro/src/game/glossary.ts:906-907`).
- At 360 px due list/fridge/coverage stack with no horizontal overflow; rows/steppers ≥44 px, axe clean with the vaccination dialog open.

## Player mental model and learnability

- **Prerequisites:** vaccines prevent disease; heat can spoil them; a diagnostic is a sample, not certainty; some diseases are reportable.
- **Likely misconception:** a done task means protected animals. The Vaccines tab shows efficacy/coverage separately from "done", with the fridge chip on the same card.
- **First success:** scheduling a task, doing it on time and seeing coverage rise.
- **Teaching order:** schedule → do a task → read a diagnostic → vaccinate → watch fridge → read coverage → handle quarantine.
- **Safe practice:** practice mode with a small herd; tasks reschedulable; diagnostics previewable for cost.

## Usability risks

- **Completed task read as immunity** — prevention: row shows "done" plus separate efficacy/coverage chips; recovery: herd card links to vaccine record.
- **Noisy diagnostic read as diagnosis** — prevention: band + confidence word; recovery: "what this means" suggests recheck.
- **Fridge with no sensor reads perfect** — prevention: show source and "not measured"; recovery: install/service sensor.
- **Trust risk — vet charge not tied to a visit** — prevention: each charge links to its visit/diagnostic; recovery: vet account statement.
- **Disabled-option risk** — a vaccine not matching the recorded pathogen stays listed, disabled with "does not match the recorded pathogen"; recovery: choose the right vaccine.

## Emotional experience and pacing

- **Before:** calm responsibility — a schedule is a promise.
- **During:** steady rounds with spikes at a fridge alarm or quarantine.
- **After:** quiet satisfaction when nothing happens; a sharp lesson when prevention fails.
- **Peak and ending:** first outbreak-free year is the peak; the season recap is the ending. Remove guilt — a missed task shows cost and recovery, not scolding.

## Juice and feedback moments

- **Task completed** (level 1): due row stamps done and next due slides in; reduced motion: static; sound: soft pen tick, opt-in.
- **Cold-chain excursion** (level 2): calm amber card with temperature, duration, power action; reduced motion: static; sound: low note, opt-in.
- **Diagnostic result** (level 2): band resolves with a short explanation; reduced motion: static; sound: none.
- **Outbreak-free year** (level 3): recap seal with coverage and avoided disease; reduced motion: static; sound: warm chime, opt-in.

## Open questions

- Is prevention interesting without a visible crisis, or does it need a deliberate-gap comparison?
- Should diagnostics ever be early, and what does that teach about sampling?
- How much cold-chain detail is teachable before it becomes a thermostat simulator?
- Should coverage be a single number, a per-disease set, or a per-herd list?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Due/overdue/completed tasks are distinguishable.
- [ ] Diagnostic result is a band with uncertainty, not a certainty.
- [ ] Efficacy and coverage shown separately from task completion, with fridge chip on same card.
- [ ] Fridge card shows temperature, excursion, efficacy and power action; "not measured" not zero.
- [ ] Vaccine mismatch refused with right vaccine named; coverage states what it gates.
- [ ] Herds/vaccines/tasks are pickers; no raw id or tool name on health screen.
- [ ] A test names the duplicate-dose exclusion.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on vaccination dialog.

## Core dependencies (out of scope)

- Diagnostic result ranges, vaccine efficacy decay, disease transmission and coverage effects are engine models; the UI displays outputs.
- Vaccine, vet and power costs and disease catalog entries are catalog/engine truth.
- Task due arithmetic, quarantine and sale gates are engine rules; the UI surfaces state and reason.
- If the engine cannot attribute a fridge to a herd, the UI shows "not measured" instead of a zero-excursion reading.
