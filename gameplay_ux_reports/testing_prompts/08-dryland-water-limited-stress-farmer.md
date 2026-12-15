# Dryland / water-limited stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk is unusually complete for a dry year (season limit/used/left, well flow, source comparison, a stress-sorted irrigation planner, sensor confidence, frost/winterisation watch and a settled-pass receipt), but the guided pass does not show the stage weight or the season remainder it would leave, an unpublished right balance renders as `0 ML left`, fields and sources are shown by raw id, frost protection has no arm control, the yield factor and a survivable/unwinnable verdict are never projected, so the binding constraint is visible but its consequence is not.

## What the prompt asks for

- A real water right: a purchase changes the annual limit, and an over-limit request is refused with the enabling tool named.
- Honest sensing: water status, well test, sensor advice and imagery moisture are estimates with confidence labelled; hidden soil truth is never published as measured.
- A scheduler that fits the budget: an irrigation request shows volume, stage weight, energy cost and what it leaves for the rest of the season before it deploys.
- Drainage and power matter: tile and outlet choices change the water balance, a failed well or pump blocks irrigation, a generator changes what is possible.
- Frost and winter are deadlines: an Evening frost arm executes at Night with the documented cap, and winterisation before the deadline avoids the burst charge.
- The loss is legible: water stress reduces yield, the factor is shown, and prevented planting is offered where it applies.
- The year is judged honestly: a dryland season ends with a survivable or unwinnable verdict, and the UI never pretends otherwise.
- Controls: a field picker, a volume number or mm-per-acre mode with a stepper, a system select, an evening time for frost, and a legal-outlet select - never free-text ids.
- Units and bounds: volume bounded by the remaining right and well flow for the window, unit-labelled, defaulted to the stage recommendation; the winterisation deadline is a date with a countdown.
- An in-dialog receipt that keeps litres applied, energy, right before/after and the stress change until dismissed, and a failed well that keeps its reason and two fixes together.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Annual right, well flow and storage are visible | partial | partial | partial | `water-desk.tsx:627-701` limit/used/left, LPM and ML/day, energy; `water-plan.ts:173-233` |
| A purchase updates the limit | partial | partial | no | `water-desk.tsx:915-998` rights list with Renew; `:966-986` the button exists only when `buy_water_right` is offered |
| Over-limit refusal names the enabling tool | partial | partial | no | `irrigation-pass-wizard.tsx:479-511` engine gate code, reason and enabling button; `language.ts:191-192`, `:211-213` |
| Estimates are labelled with confidence | partial | partial | no | `water-desk.tsx:1710-1766` sensor confidence plus "Sensor advice is an estimate, not truth"; `irrigation-pass-wizard.tsx:419` estimate note |
| Measured vs estimated per moisture figure | no | no | no | planner shows raw soil water (`water-desk.tsx:1493-1497`); no per-value source label |
| Preview shows volume, energy, stage weight, remainder | partial | partial | no | `irrigation-pass-wizard.tsx:388-417` depth, acres, estimate litres/kWh/cost; `:288-318` budget strip has limit/used, not after-pass remainder |
| Failed well or pump blocks and offers two fixes | partial | partial | no | `irrigation-pass-wizard.tsx:479-511`; `language.ts:211-213` names repair or work order; one enabling action at most |
| Tile drainage and outlet choices are usable | partial | partial | no | `water-desk.tsx:1770-1900` drainage facts; `action-catalog.ts:2589-2660` any uncovered tool appears as a generic specialist form |
| Frost arm executes at Night with the cap shown | no | partial | no | `water-desk.tsx:1156-1276` watch and winter checklist only; `engine/water-operations.ts:107,380-425` frost arms exist; `tools/registry/water-operations.ts:94` |
| Winterisation deadline and burst charge | partial | partial | no | `water-desk.tsx:1169-1173` deadline, `:1213-1217` burst estimate; `water-plan.ts:698-754` checklist |
| Stress factor and yield loss shown | partial | no | no | `water-desk.tsx:1498-1502` stress %; no yield factor projection |
| Prevented planting offered where it applies | partial | partial | no | `action-catalog.ts:1352-1354` filing action; no eligibility state on the desk |
| Season verdict survivable or unwinnable | no | no | no | no projection in `src/_astro` or `src/_elysia`; the season recap carries a score, not a water verdict |
| Units and bounds (litres, mm, ML) | partial | partial | no | `irrigation-pass-wizard.tsx:388-417`; `water-desk.tsx:644-677`; right balance bug `:246` |
| Picker over id for fields, pumps, systems | partial | partial | no | field and source ids rendered in mono at `water-desk.tsx:785,1469` and `irrigation-pass-wizard.tsx:565` |
| Empty state for no right | no | no | no | nearest is "No water-right records reported" (`water-desk.tsx:917`) |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, buried or generic; no = absent from that surface.

## Gaps

- **An unpublished right balance reads as zero.** `irrigation-pass-wizard.tsx:242-246` renders ``unknown · ${season.leftMl ?? 0} ML left of ${season.limitMl} ML`` - the exact trust failure the prompt forbids.
- **No measured/estimated label on each moisture figure.** Only the sensor card carries a warning (`water-desk.tsx:1762-1765`); soil water, stress and stage weight print as bare numbers.
- **No stage weight at confirm.** `stageWeight` exists in the planner (`water-plan.ts:1135`) and is badged on the table (`water-desk.tsx:1479-1491`), but the preview lists depth, acres, volume, energy and cost only (`irrigation-pass-wizard.tsx:388-417`).
- **No "what this leaves" line.** The preview never states the season remainder after the pass or the reserve for the grain stage, which is the whole decision in a dry year.
- **No frost-protection card action.** Frost arming is engine work (`engine/water-operations.ts:380-425`) reachable only through a generic `manage_water_ops` form; the frost card shows the low, the deadline and the checklist but no Arm button, no cap and no Night execution state.
- **No post-frost outcome.** Nothing reports what was saved or that the cap limited the result; only a burst warning appears (`water-desk.tsx:606-622`).
- **No yield factor and no season verdict.** The stress percentage is shown but never converted to the expected yield factor or a survivable/unwinnable summary; the dry season ends with a score recap like any other.
- **Ids on the card.** Sources, rights, fields and sensors all render their ids (`water-desk.tsx:721,785,925,1036,1469,1725`), contrary to "fields and systems are picked by name and status".
- **The source is chosen by kind, not by system.** The wizard offers Well/River buttons (`irrigation-pass-wizard.tsx:693-723`); there is no pivot/drip/sub-surface select.
- **Prevented planting is unguided.** The action exists in the catalog but no field state says why it does or does not apply before the form opens.
- **Winterisation has no countdown unit beyond days and no per-system consequence.** `water-desk.tsx:1199-1208` shows days left; the burst charge is a single global estimate (`:1213-1217`).

## Proposed UX

- **Water card** (`water-desk.tsx` Capacity): a stacked bar with three labelled segments - right used, reserved for the next peak stage (estimate, dotted), left - plus well flow, storage and a "days at today's demand" estimate with its band. Every figure carries a chip: `measured` (sensor/tank), `engine` (settled), or `estimate` (model), with a tooltip naming the source.
- **Irrigation planner deal block** (`irrigation-pass-wizard.tsx`): before confirm, one block lists `12 mm x 40 ac ≈ 480,000 L`, `stage weight x2.1 (peak)`, `energy 34 kWh ≈ $9.20`, `right after this pass: 120 of 300 ML (40%)`, and `reserved for grain: 80 ML`. Values that are not published read `not yet posted`, never a number.
- **Primary flow:** pick field by name and status (not id) -> pick depth with the stepper and the stage-recommended default -> pick system from the field's systems -> read the deal block -> confirm -> the receipt keeps litres, energy, right before/after and the stress change until dismissed -> the planner row's stress number updates.
- **Frost card:** tonight's low, the crop stage, the protection that would run, the documented cap ("may still lose blooms"), the arm button with an evening time, and the Night state (`armed for tonight`, `ran: saved / capped`). Arm is one action; the result is a quiet outcome card, not a celebration.
- **Winter to-do:** one row per system with deadline, countdown, the burst charge if missed and a Winterise button; a done row collapses.
- **Season verdict card:** "Survivable: 214 ML used of 300, grain stage protected, yield factor 0.86 estimate" or "Unwinnable as configured: demand 410 ML against a 300 ML right; two stages unprotected" - with the reason and the next-year option. Labelled estimate until harvest.
- **Prevented planting:** on the field row, an eligibility chip (`window open`, `planted day 120 - not available`) that opens the form prefilled.

## Data and server needs

- A season remainder projection per pass: right left after this pass, reserved for the next peak stage, and days of demand left (`water-plan.ts` can compute from the right, stage weights and ET).
- Per-figure provenance (`measured | engine | estimate`) on the water projections, and a `source` for sensor, imagery and model advice.
- The yield factor and its basis from the engine's water-stress authority, labelled estimate until harvest (`engine/agronomy.ts:1959-1996`).
- Frost-arm state in the observation: pending arms, executed outcome, cap and saved amount (`engine/water-operations.ts:107,380-425`).
- A survivable/unwinnable projection (demand versus right plus storage at current stages) - a small read over existing values, not a scoring change.
- Prevented-planting eligibility on the field record, with the reason.
- Confirm that a field's system list (pivot/drip/sub-surface) is projected so the wizard can offer a real select.

## Accessibility

- Each Water-card segment is a labelled stop in reading order with its value and unit as text; the bar is `role="img"` with a full accessible name and the legend as rows beneath at 360 px.
- Keyboard: the planner table rows are reachable, the deal block precedes Confirm in focus order, Escape closes the wizard and returns focus to the field card, and a refusal returns focus to the depth field.
- Status is icon + word + colour: ok, low, exhausted, failed, blocked.
- Volumes carry litres or mm, money is tabular, confidence is a word (`high / medium / low / not reported`) not a colour.
- Reduced motion: the moisture bar settles without a pour; the frost card appears statically. No ice-crackle sound without an opt-in.

## Player mental model and learnability

- **Prerequisites:** plants need water, the right is finite, and a well can fail.
- **Likely misconception:** that rain waters the soil profile, or that a full tank means a full right. The correction: the card separates rainfall (weather) from soil moisture and shows the right's remaining balance beside the tank.
- **First success:** plan one pass that fits the remaining right and watch the stress figure improve on the receipt.
- **Teaching order:** Water card -> well test -> pass planner -> drainage and power -> frost/winter -> prevented planting.
- **Safe practice:** Practice mode with a generous right first; every pass is previewed and nothing is spent before confirm.

## Usability risks

- **An estimate is read as measured moisture** - prevention: per-figure `measured/estimate` chips with the source; recovery: the sensor card explains confidence and the last read day.
- **The season silently runs out of water** - prevention: remaining right always on the card and in the planner header; recovery: a stage-priority list says where to hold water.
- **A frost arm is expected to be free protection** - prevention: the cap and Night execution are on the arm button; recovery: the outcome card reports saved versus capped.
- **Energy cost is a surprise** - prevention: it is in the deal block with its unit; recovery: the receipt links the ledger line.
- **A failed well looks like an empty field** - prevention: the field stays listed, disabled, with "well pumping below plan - irrigation blocked"; recovery: two buttons, service the pump or add a generator.
- **An unpublished balance is read as zero** - prevention: `not yet posted`; recovery: a link to the last settled balance (`irrigation-pass-wizard.tsx:246` must stop substituting 0).

## Emotional experience and pacing

- **Before:** wary attention to the sky and the meter.
- **During:** a real tension at each pass - water now or save for the grain stage? The deal block should make the tradeoff, not the maths, the effort.
- **After:** relief when the stage is saved; a fair, quiet weight when the loss is real and honestly attributed.
- **Peak and ending:** the peak is a pass that rescues a critical stage inside the budget; the ending is an honest season verdict. Remove helplessness: every dead end names its cause and the enabling action.

## Juice and feedback moments

- **Water applied** (level 2): the moisture bar rises to the settled value and the right balance drops once, with the numbers ending exactly on the engine values; reduced motion: final values; sound: a soft water bed, opt-in.
- **Frost protection runs** (level 3, earned): the frost card resolves to `saved` or `capped` with the amount; reduced motion: static outcome; sound: one low warm note, opt-in.
- **Right exhausted** (level 2): the card locks and unfolds a stage-priority list; reduced motion: static lock; sound: none.
- **Season verdict** (level 3): the summary settles with water used, yield factor and the reason - no fanfare on an unwinnable year; reduced motion: static summary; sound: quiet, opt-in.

## Open questions

- How dry should the first dry year be - teachable or punishing?
- Should a well failure be a seeded event the player can prevent, or a shock they can only respond to?
- Which moisture number do students trust most: sensor, imagery, or model - and does the confidence label change that?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A purchase updates the annual limit, and an over-limit request is refused with the enabling action named.
- [ ] Every moisture figure is labelled measured or estimated with its source, and an unpublished value reads "not yet posted", never `0`.
- [ ] The preview shows litres, energy, stage weight and the season remainder before and after, and the receipt repeats them.
- [ ] A failed well or pump blocks irrigation with two fixes offered in the same place.
- [ ] Frost protection states its cap, arms in the Evening and reports its Night outcome.
- [ ] A missed winterisation posts the documented charge and explains next season's fix.
- [ ] The season verdict states survivable or unwinnable with the reason, without inventing numbers.
- [ ] No field, pump or source id is the primary label on the Water card or planner; entities are picked by name and status.
- [ ] The planner and frost card are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Water-right limits, well capacity, irrigation volume, stage weights and energy cost are engine water authority; the UI displays them.
- Frost caps and winterisation outcomes are engine authority (`engine/water-operations.ts`); the UI shows them.
- Soil water stress, the yield factor and the harvest result are engine crop authority; the UI shows the estimate and the settled number.
- Weather and forecasts are engine weather authority; the UI never fabricates a measurement.
- The survivable/unwinnable projection depends on a published demand model; until it exists the UI must say "not projected".
