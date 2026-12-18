# Spray hand - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-09-spray-hand.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the spray specialty, both certificate exams, the PPE requirement, the label constraint engine, a drift-risk tool and a sprayer-care card with a new label pre-flight all exist, but no surface joins them into a spray day planner: the Pest triage wizard shows neither certification, buffer nor PPE, exam odds stay hidden before payment, a drift complaint is still a count on the Neighbours desk, and the re-entry interval is invisible after spraying. The label pre-flight is the one real improvement in support level: it sits on the Equipment desk, away from the spray decision, and shows the current label state rather than the planned product's card.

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
| Assign the spray specialty | partial | partial | no | `workerSpecialty` offers `Spray hand` (`src/_astro/src/game/action-fields.ts:170-176`) via `manage_workforce` (`:671-676`); the worker card prints `specialty spray_hand` (`people-desk.tsx:327-329`); the 0.6 skill floor (`workforce.ts:43`) is engine-side; the card shows only the specialty and any published `specialtyNote` (`people-desk.tsx:402-404`) |
| Certification badges (applicator, WPS handler) | partial | partial | no | Certifications render as badges on the worker card (`people-desk.tsx:451-461`), in the certification ledger (`:1168-1207`) and in training/exam rows (`:1888-1930`); the raw certificate id is printed, with no earned/locked badge and no exam details beside it |
| Exam fee, odds, attempts, cooldown | partial | partial | no | Fee `$60`, base pass `0.7`, 12 attempts and a 7-day cooldown (`workforce.ts:59-62`); pass chance is skill-scaled (`:1019-1027`); a failed exam stamps the retry day (`:1126-1140`); attempts and retry day show (`people-desk.tsx:375-387, 1911-1925`); the chance is never shown before paying |
| Both certificates required before a spray | partial | partial | no | Spray needs a licensed applicator (`src/farmbench/engine/safety.ts:63-83`) and pesticide handling needs the WPS handler (`:103-115`); activation refuses with `PPE_REQUIRED` and an enabling tool (`registry-work-order-activation.ts:501-530`); the refusal is a tool error, not a planner row |
| Label card (rate, PHI, REI, plant-back, buffer) | partial | partial | no | `checkApplicationLabel` enforces wind, drift, inversion, rainfast, temperature, rate, RUP, stage, crop, plant-back, pollinator, buffer, PHI and REI (`application-constraints.ts:519-660`); labels are typed data (`:669-780`); the sprayer care card shows a `Label pre-flight` with stage, product, rate, buffer, harvest day, hours since application, plant-back clock, mode of action, strict mode and block reasons (`sprayer-hygiene-card.tsx:161-253`) |
| Conditions card (wind, humidity, rain, window) | partial | partial | no | The field board shows spray-stop status and drift code/risk/tolerance (`field-desk.tsx:1057-1062, 1104-1125, 1302-1314`); the Pest triage wizard prints a wind line from today's weather (`pest-triage-wizard.tsx:124-133`); no humidity, rain chance or window countdown |
| Neighbour and pollinator card | partial | partial | no | Drift-risk tool `get_drift_risk` exists (`community.ts:1904-1910`); hive drift exposure shows on the Apiary desk (`apiary-desk.tsx:777-789`); the triage wizard adds a bloom/hive sentence (`pest-triage-wizard.tsx:183-198`); no downwind neighbour with distance and bearing in the planner |
| Notify a neighbour | no | no | no | No notify tool is registered in `community.ts` (`file_complaint` `:1616` and `respond_to_complaint` `:1772` are the nearest verbs); nothing on the Neighbours desk offers it |
| Drift complaint with standing loss and repair | partial | partial | no | Standing debit `complaintStandingDelta` (`src/farmbench/engine/community.ts:191-198`); respond tool funds a priced mitigation (`community.ts:1772-1855`); the Neighbours desk shows complaint counts and `respond to restore standing` (`neighbours-desk.tsx:134-139, 244-271`); no complaint card naming the spray, the loss or a repair path |
| Sprayer readiness (calibration, cleanout, compatibility) | partial | partial | no | Sprayer care shows machines, tank residue, stored product, pollinator notices, rinsate and contamination (`sprayer-hygiene-card.tsx:105-135, 257-267`); calibration stamps with overdue badges live on the Equipment desk machine detail (`equipment-desk.tsx:636-646, 1656-1695`; `machine-dossier.ts:783-830`), not beside the spray decision |
| PPE checklist before Confirm | partial | partial | no | The engine requires `applicator_respirator` in stock for every spray binding (`registry-work-order-activation.ts:501-530`), and `Buy protective equipment` exists (`action-fields.ts:1036`; `action-catalog.ts:1527-1533`); the player sees a tool refusal, not a checklist with named unchecked items |
| Re-entry chip after spraying | no | no | no | Re-entry is enforced (`application-constraints.ts:322-335, 1371-1428`) and explained only in the glossary (`glossary.ts:646-650`); no field chip exists |
| Blocker reason on the button, not a tooltip | partial | partial | no | Action buttons carry `title={reason ?? description}` (`people-desk.tsx:469-471`; `dairy-desk.tsx:292`), which is a tooltip; no gate summary states the first blocker on the face |
| Empty state for no certified spray hand | no | no | no | No spray-hand empty state exists; the generic crew message (`people-desk.tsx:522`) is the only text |
| AI cockpit spray job view | no | no | no | `AIScreen` is a model/job launcher with a live output stream and run history (`AIScreen.tsx:432-436, 620-732`); no certification, label or drift view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No spray day planner.** The pieces live apart: spray stop on the field board (`field-desk.tsx:1057-1062, 1302-1314`), pest pressure and treatment comparison in triage (`pest-triage-wizard.tsx:281-340`), sprayer care in its own card (`sprayer-hygiene-card.tsx:1-489`), certificates on the People desk (`people-desk.tsx:1888-1930`).
- **Certification is not a gate the player can see.** The engine refuses at activation (`safety.ts:63-83, 103-115`; `registry-work-order-activation.ts:501-530`); the planner never lists `Applicator certificate: earned` / `WPS handler: locked`.
- **The exam is a coin toss with hidden odds.** The pass chance is computed (`workforce.ts:1019-1027`) but only the fee, attempts and retry day appear (`people-desk.tsx:375-387, 1911-1925`).
- **No planned-product label card (partly fixed).** The sprayer care card shows a label pre-flight (`sprayer-hygiene-card.tsx:161-253`) with rate, buffer, harvest day, hours since application and plant-back, but it is mounted on the Equipment desk (`equipment-desk.tsx:833`), describes the current label state, and offers no fix link from a block reason; PHI and REI are not stated as their own rows.
- **No neighbour/pollinator card with notify.** `get_drift_risk` exists (`community.ts:1904-1910`) but no planner calls it, and no notify verb exists.
- **No re-entry chip.** REI is enforced (`application-constraints.ts:322-335, 1371-1428`) and invisible afterwards.
- **A complaint is a count.** The Neighbours desk shows `Complaints: N on file` (`neighbours-desk.tsx:134-139`) without the spray, the standing loss or a repair action.
- **PPE is a refusal, not a checklist.** The gate (`registry-work-order-activation.ts:501-530`) never appears as rows the player confirms.
- **(new) Certificate badges print raw ids.** The worker card and ledger show `sprayer_applicator` / `wps_handler` (`people-desk.tsx:451-461, 1194-1200`) where the exam form uses the labels `Sprayer applicator` / `WPS handler` (`action-fields.ts:179-186`).
- **(new) The label pre-flight names blocks without a next action.** `Block: <reason>` rows (`sprayer-hygiene-card.tsx:241-253`) do not link to the failing control, and the card never shows PPE stock even though the activation gate requires the respirator.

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

- Project the label fields (rate, max rate, PHI, REI, plant-back, buffer, pollinator flag, wind cap) for the product being planned (`application-constraints.ts:669-780`).
- Project the drift decision with neighbour distance and bearing from `get_drift_risk` (`community.ts:1904-1910`; the field board already reads a drift decision, `field-desk.tsx:1104-1125`).
- Publish the exam pass chance and cooldown on the certification action (`workforce.ts:1019-1140`).
- Add a re-entry deadline to the field record after a spray and render it as a chip (`application-constraints.ts:322-335`).
- Add a notify-neighbour tool or record so the planner's `Notify` has a real verb; none exists in `community.ts`.
- Surface the complaint record with kind, magnitude and standing delta on the neighbour card (`community.ts:191-198`; `neighbours-desk.tsx:244-271`).
- Surface sprayer calibration beside the spray decision: the calibration stamps and overdue badges exist on the Equipment desk machine detail (`equipment-desk.tsx:1656-1695`; `machine-dossier.ts:783-830`) but not in the sprayer care card (`sprayer-hygiene-card.tsx:105-135` reads residue and storage only) or the planner.

## Accessibility

- The planner is keyboard operable, with field, product and hand selectable from searchable lists; Enter advances, Escape leaves.
- Wind direction is an arrow and words (`from the west, toward the orchard`).
- Gate rows use icon plus text (`pass`, `warning`, `blocked`), never colour alone.
- Buffer distances show in the player's units with the metric value beside them.
- Timers (re-entry, window countdown) are text and announced at meaningful thresholds.
- Reduced motion disables the wind arrow animation; the direction label remains.
- Dialogs trap focus and return it; the confirm button is reachable before any destructive step.
- At 360 px the three columns become one with no horizontal overflow, and PPE checkboxes stay 44 px.
- Each gate row and badge's accessible name is its visible text (`Applicator certificate`, `Wind toward Orchard Ridge`), not a code.

## Player mental model and learnability

- **Prerequisites:** the student knows pests damage crops and that spraying has rules.
- **Likely misconception:** a certified hand and a calm day are enough. The label sets the rate and intervals, wind and hives decide the buffer, and an uncalibrated sprayer applies the wrong rate (`application-constraints.ts:519-660`; `sprayer-hygiene-card.tsx:105-135`).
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
- [ ] Certificates are named in words, never as raw ids, on every badge and ledger row.
- [ ] The planner is axe clean, keyboard complete with focus trapped and returned, and overflow-free at 360 px.
- [ ] A test names the behaviour: one certificate blocks the order, wind toward a neighbour requires notify or wait, and a refused spray consumes no chemical.

## Core dependencies (out of scope)

- Exam odds, drift-risk math, weather windows, label enforcement points, calibration effects and standing deltas are engine rules; the UX presents the gates and outcomes (`workforce.ts:1019-1140`; `application-constraints.ts:519-660`; `community.ts:191-198`).
- The exact certification catalog and which operations require each certificate are engine data; the UX reads and explains them (`safety.ts:63-115`).
- Off-duty life is not simulated; there is no housing or family screen for the spray hand.
