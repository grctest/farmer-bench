# Spray hand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-09-spray-hand.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Pest triage and the spray action exist with wind, threshold and pollinator notes, and calibration, certification and complaint tools exist separately, but the two certificates, the label card, the buffer/downwind check, sprayer readiness and PPE are not joined in one spray-day planner.

## What the prompt asks for

- Make certification a visible, earned milestone: both credentials before any spray order.
- Turn the label into an understandable card: rate, pre-harvest interval, re-entry interval, plant-back and buffers.
- Make conditions part of the decision: wind, humidity, rain, flowering crops, hives and downwind neighbours.
- Make drift and residue consequences real and repairable.
- Teach good practice: calibration, rinsate, changeover, PPE and filings.
- Provide a spray day planner, a label card, a conditions card, a neighbour and pollinator card, certification badges, sprayer readiness, a PPE checklist and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the spray specialty | no | yes | no | `manage_workforce action=specialty` (`src/farmbench/tools/registry/workforce.ts:213-232`) over `WORKER_SPECIALTIES.spray_hand` with a 0.6 floor (`src/farmbench/engine/workforce.ts:39-45`) |
| Both certificates required and named | partial | partial | no | The engine requires `sprayer_applicator` and `wps_handler` (`src/farmbench/engine/scheduler/index.ts:195-201`, `:340-384`); the UI lists certifications as plain badges (`people-desk.tsx:436-474`, `:996-1041`) with no locked/earned pair or gate copy |
| Certification exam details (fee, chance, attempts, cooldown) | partial | partial | no | Exam attempts and retry day render (`people-desk.tsx:1018-1030`); $60 fee, 0.7 base pass, 12 attempts and 7-day cooldown are engine constants (`workforce.ts:58-62`) never shown before the attempt |
| Spray day planner (field, product, conditions, gates) | partial | partial | no | Pest triage wizard (`src/_astro/src/components/game/pest-triage-wizard.tsx:284-353`) and `Spray a field` action (`action-catalog.ts:105-114`); no label card, PPE or calibration step |
| Label card (rate, PHI, REI, plant-back, buffer) | partial | partial | no | Plant-back window rows exist on the Pests desk (`src/_astro/src/game/pest-plan.ts:595-624`); PHI is a glossary entry (`glossary.ts:145`); `spray_field` enforces PHI/REI/plant-back/buffer as hard gates (`src/farmbench/tools/registry/field-work.ts:369-377`) but the form only shows schema hints |
| Conditions card (wind, humidity, rain, leaf wetness, countdown) | partial | partial | no | Wind is read from `weather.today` in triage (`pest-triage-wizard.tsx:126-135`); the spray work window exists in the observation (`src/farmbench/engine/work-windows.ts:357-374`) and is rendered only in the Play weather card and machine dossier (`src/_astro/src/components/play/weather-card.tsx:75-138`; `machine-dossier.ts:1049-1050`) |
| Neighbour and pollinator card with distances and Notify | partial | partial | no | Bloom and hive notes in triage (`pest-triage-wizard.tsx:185-207`); `get_drift_risk` is a raw tool (`community.ts:1864-1910`); `manage_sprayer action=notify` covers beekeepers (`sprayer-hygiene.ts:142-150`); no distances, bearings or Notify button in the planner |
| Sprayer readiness (calibration, cleanout, compatibility) | partial | partial | no | Calibration stamps show on the Equipment desk (`equipment-desk.tsx:981-1020`; `src/_astro/src/game/machine-dossier.ts:726-760`); `manage_sprayer` handles rinse/rinsate/storage (`sprayer-hygiene.ts:48-60`) but is a separate Manual form |
| PPE checklist | no | no | no | No PPE state exists in the engine or the UI |
| Drift complaint visible and repairable | partial | partial | no | Neighbours desk shows complaint counts and respond hints (`neighbours-desk.tsx:82-144`, `:238-265`); `respond_to_complaint` is a tool (`community.ts:1748`); no link from the spray record to the complaint |
| Empty state for no certified spray hand | no | no | no | The general crew empty text is `No workers are employed yet` (`people-desk.tsx:653-656`); nothing names certification |
| AI spray job view | no | no | partial | Cockpit shows a raw log and decision timeline (`src/_astro/src/islands/AIScreen.tsx:759-820`, `:951-992`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The two certificates are invisible as a pair.** A hand can hold one, the order will not bind, and the UI never says which one is missing until the engine refuses (`scheduler/index.ts:340-384`).
- **The exam is a blind bet.** Fee, pass chance, attempts left and cooldown are known to the engine and shown only afterwards.
- **The label is a tool description.** Rate, PHI, REI, plant-back and buffer are enforced but not presented as a readable card before the form.
- **Conditions are half-checked.** Wind is shown; humidity, rain chance, leaf wetness and the window countdown are not, and the spray window is only visible outside the game screen.
- **No neighbour picture.** Downwind neighbours, hive distance and bearing are not shown, so `Notify` has no target or reason.
- **Calibration is elsewhere.** The sprayer's calibration state is not in the spray flow, so `the rate will be wrong` is never warned at the right moment.
- **No PPE step.** Nothing asks the player to confirm gear.
- **Complaints are disconnected.** A drift complaint appears on the Neighbours desk with no link back to the pass that caused it.

## Proposed UX

- **Crew card - Spray hands section:** each hand shows `Applicator certificate` and `WPS handler certificate` as earned or locked badges with a one-line gate (`Both are required before a spray order binds`), plus the spray duty count and fatigue.
- **Certification row on the worker card:** locked badges open a small exam panel with fee, a chance band (`Likely` / `Uncertain` / `Long shot`), attempts left and cooldown; the result panel shows pass or fail with the fee spent and the retry day.
- **Spray day planner (one dialog, three stacked sections on narrow screens):** Field and target -> Product and label -> Conditions and gates, with a persistent summary (`Est. cost $X - expected benefit Y`).
- **Label card:** product, allowed rate, pre-harvest interval, re-entry interval, plant-back restriction, buffer distance and pollinator warning, each as an icon plus plain words and the unit.
- **Conditions card:** wind speed and direction arrow with words (`from the west, toward the orchard`), humidity, rain chance, leaf wetness and a window countdown; a closed window says when it reopens.
- **Gate summary:** rows for certification, product in stock, sprayer calibration, wind/buffer, PHI, REI, plant-back, pollinator, neighbour notification and PPE, each `Pass`, `Warning` or `Blocked` with a fix link.
- **Neighbour and pollinator card:** nearest sensitive neighbours with distance and bearing, a downwind warning, hive markers and a `Notify` button that records the notification.
- **Sprayer readiness:** calibration status, last cleanout and product compatibility, with `Calibrate` and `Clean out` links that open the existing forms pre-targeted.
- **PPE checklist:** required gear with checkboxes that must be confirmed before the confirm button enables; the confirmation is recorded in the order note so it is inspectable.
- **Drift card:** on the Neighbours desk, each complaint links to its spray record with `Respond`, `Notify next time` and `Donate as repair`.
- **Empty state:** `No certified spray hand. Spray orders will wait.` with `Hire`, `Certify an existing hand` and `See exam requirements`.
- **Primary flow:** a field shows pest pressure -> the planner opens -> the label card loads -> the gate summary shows `WPS handler certificate: missing` -> the player certifies the hand -> the wind row warns toward Orchard Ridge -> the player notifies them or waits -> the pass applies -> the journal records field, product, rate and hand -> a re-entry chip starts on the field.

## Data and server needs

- Extend the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) with `specialty`, `certifications`, `certAttempts`, `nextAttemptDay`, `noShowProb`, `hoursUsedToday` and `dutyStatus` from `observe-views.ts:4062-4089`.
- Type the spray work window (`today.workWindow.spray.status/code`) from `src/farmbench/engine/work-windows.ts:357-374` into `WeatherView` (`protocol.ts:1152-1166`).
- Expose `CROP_PROTECTION_LABELS` limits (max rate, PHI, REI, plant-back, buffer, pollinator warning) through a typed label projection rather than only prose in the tool description (`field-work.ts:369-377`).
- Project the drift risk (`get_drift_risk`, `community.ts:1864-1910`) and neighbour adjacency (`neighboursForCrop`) into the planner preview so the downwind row is exact.
- Read machine calibration from `MachineView.calibration` (`protocol.ts:1052-1058`) and the sprayer's last cleanout from the sprayer hygiene state.
- Surface the typed refusal codes (`LABEL_VIOLATION`, `LABEL_RATE_EXCEEDED`, `PRECONDITION_FAILED`, `REGULATORY_BLOCK`) with the violated limit and the enabling tool.
- Link a neighbour complaint record to its originating spray work order so the drift card can offer a repair path.

## Accessibility

- The planner is keyboard-operable, with field, product and hand selectable from searchable lists.
- Wind direction is shown as both an arrow and words (`from the west, toward the orchard`).
- Gate rows use icon plus text (`pass`, `warning`, `blocked`).
- Buffer distances appear in the player's chosen units with the metric value available.
- Timers (re-entry, window countdown) are readable as text and announced at meaningful thresholds.
- Reduced motion disables the wind arrow animation; the direction label remains.
- Dialogs trap focus and return it; the confirm button is reachable before any destructive step.

## Player mental model and learnability

- **Prerequisites:** the student knows pests damage crops and that spraying has rules.
- **Likely misconception:** a certified hand and a calm day are enough. The label sets the rate and the intervals, wind and hives decide the buffer, and an uncalibrated sprayer applies the wrong rate.
- **First success:** certify a hand and send one compliant spray with the label gate, buffer and PPE all green.
- **Teaching order:** the label card, the conditions card, certification, the neighbour check, then cleanout and calibration.
- **Safe practice:** the first spray is a small field in a light wind with no sensitive neighbour, and the tutorial label card is simplified.

## Usability risks

- **Spraying with one certificate** - prevention: the badges show earned or locked and the order will not bind; recovery: `Book exam` or choose another hand.
- **Ignoring wind toward a neighbour** - prevention: the conditions card shows the arrow and the downwind neighbour with distance; recovery: `Notify` or wait for the window.
- **Spraying out of calibration** - prevention: the sprayer readiness card warns that the rate will be wrong; recovery: calibrate before confirm.
- **Losing a drift complaint in a log** - prevention: the complaint appears on the neighbour card with the standing loss; recovery: Respond or Donate as repair.
- **Reading the exam as a coin toss** - prevention: the pass chance is shown as a band with the skill that raises it; recovery: the retry day and attempts left are posted after a failure.

## Emotional experience and pacing

- **Before:** responsibility with the sprayer loaded and the field waiting.
- **During:** focused gate-checking, with a real choice about the window.
- **After:** satisfaction at a clean pass; accountability when drift happens.
- **Peak and ending:** applying the spray with no complaint is the peak; the neighbour standing history is the ending. Remove the feeling that exams are a coin toss.

## Juice and feedback moments

- **Certification earned** (level 2): the badge fills on the worker card with the exam result; reduced motion: instant badge; sound: none.
- **Spray applied** (level 2): the field pressure drops and the re-entry chip starts; reduced motion: instant values; sound: sprayer hum, opt-in.
- **Window opens** (level 1): the spray day card shows the open window and the countdown; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between the applicator and handler certificates?
- Is the wind arrow enough to plan, or do they need a wind forecast for tomorrow?
- Should a drift complaint be repairable with a donation, or does that feel like buying forgiveness?

## Acceptance criteria

- [ ] A student can certify a hand and send a compliant spray without reading JSON.
- [ ] Both certificates are required and the missing one is named before the order can bind.
- [ ] The label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language.
- [ ] Wind, neighbours, hives and calibration are visible before the player confirms.
- [ ] A drift event produces a visible complaint and a repair path, not a log line.
- [ ] A refused spray consumes no chemical and mints no crop quality.
- [ ] Exam cost, attempts, cooldown and result are all shown.
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- Exam odds, drift risk math, weather windows, label enforcement points, calibration effects and standing deltas live in the engine; the UX presents the gates and outcomes.
- The exact certification catalog and which operations require each certificate are engine data; the UX reads and explains them.
- Off-duty life is not simulated; there is no housing or family screen for the spray hand.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - crew readiness + worker cards
- **Still open** (this report's own Gaps):
  - **The two certificates are invisible as a pair.** A hand can hold one, the order will not bind, and the UI never says which one is missing until the engine refuses (`scheduler/index.ts:340-384`). - still open
  - **The exam is a blind bet.** Fee, pass chance, attempts left and cooldown are known to the engine and shown only afterwards. - still open
  - **The label is a tool description.** Rate, PHI, REI, plant-back and buffer are enforced but not presented as a readable card before the form. - still open
  - **Conditions are half-checked.** Wind is shown; humidity, rain chance, leaf wetness and the window countdown are not, and the spray window is only visible outside the game screen. - still open
  - **No neighbour picture.** Downwind neighbours, hive distance and bearing are not shown, so `Notify` has no target or reason. - still open
  - **Calibration is elsewhere.** The sprayer's calibration state is not in the spray flow, so `the rate will be wrong` is never warned at the right moment. - still open
  - **No PPE step.** Nothing asks the player to confirm gear. - still open
  - **Complaints are disconnected.** A drift complaint appears on the Neighbours desk with no link back to the pass that caused it. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
