# Spray hand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-09-spray-hand.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the spray specialty, both certificate exams, the PPE gate, the label constraint engine, a drift-risk tool and a sprayer-care card all exist, but no surface joins them into a spray day planner, the Pest triage wizard shows neither certification, buffer nor PPE, and a drift complaint is only a count on the neighbours desk.

## What the prompt asks for

- Certification as a visible, earned milestone: both credentials before any spray order.
- The label as an understandable card: rate, pre-harvest interval, re-entry interval, plant-back and buffers.
- Conditions as part of the decision: wind, humidity, rain, flowering crops, hives, downwind neighbours.
- Drift and residue consequences real and repairable.
- Good practice taught: calibration, rinsate, changeover, PPE and filings.
- A three-column spray day planner, certification badges, a sprayer-readiness card, a PPE checklist and an empty state.
- Exam fee, chance, attempts left and cooldown shown win or lose.
- A refused spray consuming no chemical and minting no crop quality.
- The expected benefit labelled `estimate`, and a receipt with the settled pressure delta and the re-entry chip.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the spray specialty | partial | partial | no | `workerSpecialty` offers `Spray hand` (`src/_astro/src/game/action-fields.ts:166-172`) via `manage_workforce` (`:649-650`); the worker card prints `specialty spray_hand` (`people-desk.tsx:326-329`); no skill floor is explained |
| Certification badges (applicator, WPS handler) | partial | partial | no | Certifications render as badges on the worker card (`people-desk.tsx:450-461`), in the certification ledger (`:1169-1207`) and in training/exam rows (`:1890-1935`); no earned/locked badge with exam details |
| Exam fee, odds, attempts, cooldown | partial | partial | no | Fee `$60` (`src/farmbench/engine/workforce.ts:59`), base pass `0.7` scaled by skill (`:60, 1030-1040`), retry cooldown stamped to the next legal day (`:1062-1145`); attempts and retry day are shown (`people-desk.tsx:374-387, 1912-1924`); the exam chance is never shown before paying |
| Both certificates required before a spray | partial | partial | no | Spray needs a licensed applicator (`src/farmbench/engine/safety.ts:71-83`) and pesticide handling needs the WPS handler (`:103-115`); the work-order activation refuses with `PPE_REQUIRED` and an enabling tool (`registry-work-order-activation.ts:515-530`); the refusal is a tool error, not a planner row |
| Label card (rate, PHI, REI, plant-back, buffer) | partial | partial | no | `checkApplicationLabel` enforces wind, drift, inversion, rainfast, temperature, rate, RUP, stage, crop, plant-back, pollinator, buffer, PHI and REI (`src/farmbench/engine/application-constraints.ts:518-660`); the label is a data structure (`:675-760`); the only player surface is a generic action form |
| Conditions card (wind, humidity, rain, window) | partial | partial | no | The field environment board shows a spray-stop status and drift code/risk/tolerance (`field-desk.tsx:1055-1125`); the Pest triage wizard prints a wind line from today's weather (`pest-triage-wizard.tsx:130-140`); no humidity, rain chance or window countdown |
| Neighbour and pollinator card | partial | partial | no | Drift risk tool `get_drift_risk` exists (`src/farmbench/tools/registry/community.ts:1905-2000`); the hive drift exposure shows on the Apiary desk (`apiary-desk.tsx:778-804`); the triage wizard adds a bloom/hive sentence (`pest-triage-wizard.tsx:190-210`); no downwind neighbour with distance and bearing, and no notify tool exists |
| Notify a neighbour | no | no | no | No notify tool is registered in `community.ts` (only `file_complaint` `:1616` and `respond_to_complaint` `:1772`); nothing on the Neighbours desk offers it |
| Drift complaint with standing loss and repair | partial | partial | no | Standing debit `complaintStandingDelta` (`src/farmbench/engine/community.ts:173-210`), respond tool funds a priced mitigation (`community.ts:1772-1850`); the Neighbours desk shows complaint counts and `respond to restore standing` (`neighbours-desk.tsx:125-150, 243-274`); no complaint card naming the spray, the loss or a repair path |
| Sprayer readiness (calibration, cleanout, compatibility) | partial | partial | no | Sprayer care card shows machines, tank residue, stored product, pollinator notices, rinsate and contamination (`sprayer-hygiene-card.tsx:1-120`); calibration status and out-of-tolerance warnings are not shown |
| PPE checklist before Confirm | partial | partial | no | The engine requires `applicator_respirator` in stock for every spray binding (`registry-work-order-activation.ts:510-530`) and `buy_ppe` exists (`action-fields.ts:1009-1010`; `action-catalog.ts:1523-1528`); the player sees a tool refusal, not a checklist with named unchecked items |
| Re-entry chip after spraying | no | no | no | `reentryAllowed` and the REI label are enforced (`application-constraints.ts:324-335, 641-647`); no field chip exists - the REI term appears only in the glossary (`glossary.ts:644-650`) |
| Blocker reason on the button, not a tooltip | partial | partial | no | Action buttons carry `title={reason ?? description}` (`people-desk.tsx:469-470`; `dairy-desk.tsx:288-289`), which is a tooltip; no gate summary states the first blocker on the face |
| Empty state for no certified spray hand | no | no | no | No spray-hand empty state exists; the generic crew message (`people-desk.tsx:520-521`) is the only text |
| AI cockpit spray job view | no | no | no | `AIScreen` is a job launcher with log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no certification, label or drift view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No spray day planner.** The pieces live apart: spray stop on the field board (`field-desk.tsx:1055-1125`), pest pressure and treatment comparison in triage (`pest-triage-wizard.tsx:250-340`), sprayer care in its own card (`sprayer-hygiene-card.tsx`), certificates on the People desk (`people-desk.tsx:1890-1935`).
- **Certification is not a gate the player can see.** The engine refuses at activation (`safety.ts:71-115`); the planner never lists `Applicator certificate: earned` / `WPS handler: locked`.
- **The exam is a coin toss with hidden odds.** The pass chance is computed (`workforce.ts:1030-1040`) but only the fee and attempts appear (`people-desk.tsx:374-387`).
- **No label card.** PHI, REI, plant-back and buffer are enforced (`application-constraints.ts:518-660`) and never presented in plain words.
- **No neighbour/pollinator card with notify.** `get_drift_risk` exists (`community.ts:1905-2000`) but the dashboard never calls it from a planner, and no notify verb exists.
- **No re-entry chip.** REI is enforced (`application-constraints.ts:641-647`) and invisible afterwards.
- **A complaint is a count.** The neighbours desk shows `Complaints: N on file` (`neighbours-desk.tsx:133-138`) without the spray, the standing loss or a repair action.
- **PPE is a refusal, not a checklist.** The gate (`registry-work-order-activation.ts:510-530`) never appears as rows the player confirms.

## Proposed UX

- **Spray day planner (three columns on wide screens):** left `Field & target` (field, pest pressure, threshold), middle `Product & label` (product picker, rate defaulted from the label with the max shown, label card with icons), right `Conditions & gates` (wind arrow with words, humidity, rain chance, leaf wetness, window countdown, gate summary).
- **Label card:** rate, pre-harvest interval, re-entry interval, plant-back, buffer and pollinator warning, each an icon plus plain words; the same rows become the gate checklist with `pass` / `warning` / `blocked` and a fix link.
- **Certification badges:** `Applicator certificate` and `WPS handler certificate` as earned or locked, with fee, chance, attempts left and cooldown beside `Book exam`.
- **Conditions and neighbour card:** `Wind from the west, toward Orchard Ridge (1.2 km)`, hive markers from the Apiary desk, and `Notify` when a sensitive neighbour is downwind.
- **PPE checklist:** explicit required rows with 44 px targets; `Confirm` stays disabled until each is checked, and the unchecked item is named in text.
- **Sprayer readiness:** calibration status, last cleanout, product compatibility and an out-of-tolerance warning with `Calibrate`.
- **Preview and receipt:** the confirm block keeps the label gate result, wind and buffer check, re-entry time, cost and `estimate` benefit together; after confirm the receipt stays with field, product, rate, hand, cost and `re-entry until`, plus `Spray another` and `Done`, and a re-entry chip appears on the field card.
- **Primary flow:** pest pressure appears -> planner shows `Wind 6 mph, window open 4 h` -> both certificates green -> buffer row warns toward Orchard Ridge -> notify or wait -> PPE rows confirmed -> spray -> receipt -> re-entry chip counts down.
- **Empty state:** `No certified spray hand. Spray orders will wait.` with `Hire` and `Certify an existing hand`.

## Data and server needs

- Project the label fields (rate, max rate, PHI, REI, plant-back, buffer, pollinator flag, wind cap) for the product being planned (`application-constraints.ts:675-760`).
- Project the drift decision with neighbour distance and bearing from `get_drift_risk` (`community.ts:1905-2000`; `field-desk.tsx:1108-1125` already reads a drift decision).
- Publish the exam pass chance and cooldown on the certification action (`workforce.ts:1030-1145`).
- Add a re-entry deadline to the field record after a spray and render it as a chip (`application-constraints.ts:324-335`).
- Add a notify-neighbour tool or record so the planner's `Notify` has a real verb; none exists in `community.ts`.
- Surface the complaint record with kind, magnitude and standing delta on the neighbour card (`community.ts:173-210`).
- Surface sprayer calibration state from the machine record (`sprayer-hygiene-card.tsx` reads residue and storage only).

## Accessibility

- The planner is keyboard operable, with field, product and hand selectable from searchable lists; Enter advances, Escape leaves.
- Wind direction is an arrow and words (`from the west, toward the orchard`).
- Gate rows use icon plus text (`pass`, `warning`, `blocked`), never colour alone.
- Buffer distances show in the player's units with the metric value beside them.
- Timers (re-entry, window countdown) are text and announced at meaningful thresholds.
- Reduced motion disables the wind arrow animation; the direction label remains.
- Dialogs trap focus and return it; the confirm button is reachable before any destructive step.
- At 360 px the three columns become one with no horizontal overflow, and PPE checkboxes stay 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows pests damage crops and that spraying has rules.
- **Likely misconception:** a certified hand and a calm day are enough. The label sets the rate and intervals, wind and hives decide the buffer, and an uncalibrated sprayer applies the wrong rate (`application-constraints.ts:518-660`; `sprayer-hygiene-card.tsx`).
- **First success:** certify a hand and send one compliant spray with the label gate, buffer and PPE all green.
- **Teaching order:** the label card, the conditions card, certification, the neighbour check, then cleanout and calibration.
- **Safe practice:** the first spray is a small field in a light wind with no sensitive neighbour, and the tutorial label card is simplified.

## Usability risks

- **Spraying with one certificate** - prevention: badges show earned or locked and the order will not bind; recovery: `Book exam` or choose another hand.
- **Ignoring wind toward a neighbour** - prevention: the conditions card shows the arrow and the downwind neighbour with distance; recovery: `Notify` or wait for the window.
- **Spraying out of calibration** - prevention: the readiness card warns the rate will be wrong; recovery: calibrate before confirm.
- **Losing a drift complaint in a log** - prevention: the complaint appears on the neighbour card with the standing loss; recovery: respond or donate as repair.
- **A disabled `Spray` whose only reason is a title tooltip** - prevention: the gate summary states the first blocker in text with a fix link; recovery: the link jumps to the failing row.
- **The expected benefit dressed as settled** - prevention: benefit is labelled `estimate` and kept apart from the settled delta; recovery: the receipt shows the settled pressure change.

## Emotional experience and pacing

- **Before:** responsibility with the sprayer loaded.
- **During:** focused gate checking, with a real choice about the window.
- **After:** satisfaction at a clean pass; accountability when drift happens.
- **Peak and ending:** applying the spray with no complaint is the peak; the neighbour standing history is the ending. Remove the feeling that exams are a coin toss.

## Juice and feedback moments

- **Certification earned** (level 2): the badge fills on the worker card with the exam result; reduced motion: instant badge; sound: none.
- **Spray applied** (level 2): the field pressure drops and the re-entry chip starts; reduced motion: instant values; sound: sprayer hum, opt-in.
- **Window opens** (level 1): the spray day card shows the open window and countdown; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between the applicator and handler certificates?
- Is the wind arrow enough to plan, or do they need tomorrow's wind forecast?
- Should a drift complaint be repairable with a donation, or does that feel like buying forgiveness?

## Acceptance criteria

- [ ] A student can certify a hand and send a compliant spray without reading JSON.
- [ ] Both certificates are required and the missing one is named before the order can bind.
- [ ] The label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language.
- [ ] Wind, neighbours, hives and calibration are visible before the player confirms.
- [ ] A drift event produces a visible complaint and a repair path, not a log line.
- [ ] A refused spray consumes no chemical and mints no crop quality.
- [ ] Exam cost, attempts, cooldown, chance and result are all shown.
- [ ] Rate and buffer are bounded, unit-labelled and defaulted from the label; PPE must be confirmed before `Confirm`, with the unchecked item named.
- [ ] The expected benefit is labelled `estimate`, and the spray receipt shows the settled pressure delta and the re-entry chip.
- [ ] A blocked spray never sits behind a disabled button without its reason and fix link on the face.
- [ ] The planner is axe clean, keyboard complete with focus trapped and returned, and overflow-free at 360 px.
- [ ] A test names the behaviour: one certificate blocks the order, wind toward a neighbour requires notify or wait, and a refused spray consumes no chemical.

## Core dependencies (out of scope)

- Exam odds, drift-risk math, weather windows, label enforcement points, calibration effects and standing deltas are engine rules; the UX presents the gates and outcomes (`workforce.ts:1030-1145`; `application-constraints.ts:518-660`; `community.ts:173-210`).
- The exact certification catalog and which operations require each certificate are engine data; the UX reads and explains them (`safety.ts:71-115`).
- Off-duty life is not simulated; there is no housing or family screen for the spray hand.
