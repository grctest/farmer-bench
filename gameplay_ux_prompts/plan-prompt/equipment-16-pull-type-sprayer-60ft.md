# Pull-type sprayer (60 ft) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the crop's bodyguard. You read the label, check the wind, warn the beekeeper, and lay down a clean, even pass. You never spray a flowering field next to hives on a breezy afternoon, and you never ship a crop with the wrong residue clock running.

## Goals

- Make chemical application feel responsible and precise: label, rate, window, buffer, pollinator notice, and a clean boom.
- Teach the label gates as a checklist that protects the player: PHI, REI, plant-back, buffer, and pollinator notification.
- Make weather a real decision: wind, humidity, leaf wetness, rain forecast and inversion.
- Make calibration visible: a 180-day interval, over-application and overlap waste when overdue, and a drift notice.
- Keep the spray-to-crop effect legible: pest or disease pressure falls, residue state is recorded, yield is protected.
- Every job traceable with its product, rate, acres, cost and constraints.

## Where it appears

- **Guided Farm:** a "Protect crop" card when pest or disease pressure crosses a threshold; a **Spray Wizard**; a weather-window strip; a pollinator notice card; a residue/PHI calendar chip; a calibration-due banner.
- **Manual:** the sprayer in the machinery roster; a `spray` work-order form with field, product, rate, carrier volume, tractor and operator; chemical/water inventory; calibration; boom cleanout; repair and lay-up forms.
- **AI cockpit:** a spray job view showing the product, label constraints, weather at decision time, acres treated, chemical used, drift risk, and any rejection with the exact gate that failed.

## Core loop

1. **Notice** - the field card shows "Aphid pressure rising" and the sprayer chip shows "Calibrated 172 days ago".
2. **Choose** - open the wizard, pick the product and field, and read the label card.
3. **Check** - the checklist shows PHI, REI, plant-back, buffer, pollinator notice and weather window, each green or amber with an action.
4. **Confirm** - the preview shows acres, product, water, hours, diesel, cost, expected pressure reduction and drift risk.
5. **See** - after the pass, the pest pressure drops, residue state is recorded, and the PHI countdown appears on the field.
6. **Continue** - calibrate, refill, clean the boom, or schedule the next scouting check.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease sprayer | Shop > Machinery | New, used or lease | Cash or lease posts; 7-day lead |
| Attach | Sprayer card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Spray | Field card, plan queue | Field, product, rate, carrier volume, operator | Work order runs; chemical and water debited; effect applied |
| Calibrate | Sprayer card > Maintenance | Calibration | 1 h; overdue state cleared; cost posts |
| Fill tanks | Sprayer detail > Fill | Chemical, water | Buffers increase; cost posts |
| Clean boom | Sprayer detail > Cleanout | Water, disposal | Boom drained; residual state cleared |
| Service / repair | Sprayer card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Sprayer card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Sprayer | Private or auction | Proceeds or receivable |
| Notify beekeeper | Pollinator notice card, Spray Wizard checklist | Hive or apiary (picker), notice time | Beekeeper notified; the checklist row turns green with a timestamp |

- Rate and carrier volume are steppers clamped to the label's allowed range, with unit chips (L/ac, L) and defaults at the label midpoint; field, product, operator and tractor are pickers from the farm's own lists, never typed ids.

## Screens and panels

- **Spray Wizard:** field picker with crop stage and pressure, product picker with a label summary, rate and carrier steppers, a constraints checklist, and a live preview.
- **Label card:** product name, target pests, allowed crops, rate range, PHI days, REI hours, plant-back days, buffer distance, pollinator warning, and a "read full label" expander.
- **Weather window strip:** wind speed and direction, humidity, leaf wetness, rain in the next 24 h, temperature, and a verdict ("Good window until late afternoon").
- **Pollinator notice:** a nearby-hive/flowering-crop flag with a "Notify beekeeper" action and its effect on the decision.
- **Boom status:** nozzle health, last cleanout, residual product, condition.
- **Residue calendar:** each field's active PHI/plant-back windows as a timeline.
- **Records:** spray log by field and product, with drift/waste notes.

## Feedback and consequences

- **Before commitment:** the full checklist, chemical and water use, cost, hours, expected pressure reduction, drift risk, and any over-application from an overdue calibration.
- **After commitment:** pressure drops, residue timer starts, ledger posts, and a journal line records the product and rate.
- **Overdue calibration:** a banner plus a preview line "Over-application ~X% and overlap waste ~Y% - calibrate to fix", and the chemical cost actually rises.
- **Wind or rain:** the pass is refused with a plain reason and the next good window; a forced pass (if offered) records a drift note and a consequence.
- **Pollinator notification:** required before spraying a flowering crop near hives; the action is one click and changes the checklist.
- **PHI conflict:** a harvest scheduled inside the PHI window is flagged with the earliest safe date.
- **The deal before the trigger:** the preview restates acres, product rate × acres, water, hours, diesel, cost and cash after in one block - the same lines the receipt will settle - so Spray is pressed against numbers, not vibes.
- **In-dialog receipt:** after the pass the wizard keeps the seal, the settled acres, product, water and cost lines, the drift note and the new PHI chip on screen with "Spray another" and "Done"; nothing vanishes into a toast.

## Progression and unlocks

- Unlocks at the first pest or disease pressure event; the first job is guided with a pre-chosen safe product and window.
- Later unlocks: product choice, rate and carrier tuning, calibration, buffer management, pollinator protocol, residue planning.
- Knowledge cards: "Reading a label", "Wind, drift and neighbors", "The PHI clock".

## Failure and recovery

- **Underpowered tractor:** plain hp comparison with a picker.
- **High wind / rain / inversion:** refusal with the reason and a "next window" estimate.
- **Untrafficable field:** refusal with a next step.
- **Missing or unlabelled chemical:** the job queues with "Choose a labelled product".
- **Expired PHI/REI/plant-back:** the gate explains which window is active and the earliest date.
- **Missing pollinator notice:** checklist item with the one-click action.
- **Overdue calibration:** warning with a one-hour fix.
- **Grounded or broken sprayer:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double chemical use, no double-sprayed acres, no duplicate residue record.

## Workers and automation

- Spraying needs a qualified operator; the crew panel shows skill and hours, and the wizard warns if the assigned operator is below the recommended skill.
- A scouting-driven spray plan can be delegated with a policy ("spray only if wind < threshold and pressure > threshold"). Every automatic job logs its gates and outcome.
- The AI cockpit is where a model's spray decisions should be audited: product, rate, gates, weather and result in one row.

## Accessibility and comfort

- Keyboard: the checklist is a list of actionable rows; each gate's fix is a button; the primary Spray action is last.
- Wind direction is shown as text ("from the west"), not only an arrow.
- Pollinator and PHI warnings use icon + text + color.
- Reduced motion stops boom animation and chart tweening.
- Units always shown (ac, L, L/ac, mph or kph, days, hours); money with separators.
- Tables have headers and do not rely on color-coded rows.
- At 360 px the checklist rows, product picker and rate steppers stack without horizontal overflow, gate-fix buttons are 44 px targets, and axe reports no serious or critical violations with the wizard open.
- The wizard's accessible names match the visible text ("Spray", "Notify beekeeper", "Calibrate"), and each checklist row reads its gate name, status and fix aloud as one row.

## Player mental model and learnability

- **Prerequisites:** the student has seen a pest or disease pressure number and knows a spray has a label with rules.
- **Likely misconception:** spraying is just driving over the field. PHI, REI, plant-back, buffer, pollinator notice and weather are gates, and an overdue calibration quietly raises chemical use.
- **First success:** complete the guided first job with a pre-chosen safe product and window, seeing every checklist row green before Spray.
- **Teaching order:** the pressure event, the label card, the weather window, the pollinator notice, calibration, then the residue calendar.
- **Safe practice:** a refused pass costs nothing - no chemical, no acres, no residue record - and the wizard keeps the chosen product.

## Usability risks

- **Spraying with a missing pollinator notice** - prevention: the checklist row is amber and the notice action is one click; recovery: notifying changes the checklist and records the decision.
- **Missing a PHI conflict with a planned harvest** - prevention: the residue calendar flags a harvest inside the PHI window with the earliest safe date; recovery: the harvest booking shows the conflict.
- **Treating the weather verdict as advisory** - prevention: the pass is refused with the reason and the next good window; recovery: any forced pass records a drift note and a consequence.
- **Assuming the calibration banner is a warning only** - prevention: the preview shows "Over-application ~X% and overlap waste ~Y%" and the chemical cost rises; recovery: one-hour Calibrate clears it.
- **A product greyed out in the picker with no clue why** - prevention: each disabled product keeps its reason as text ("not labelled for this crop", "out of stock", "PHI would miss the harvest"); recovery: the row offers the nearest legal alternative.
- **Reading the pressure-reduction number as a promise** - prevention: it is labelled an estimate with its basis, distinct from the settled post-pass readings; recovery: the receipt shows the measured change.
- **The wizard trapping the player mid-checklist** - prevention: Escape closes with a discard guard, and focus returns to the "Protect crop" card; recovery: the draft keeps field, product and rate.

## Emotional experience and pacing

- **Before:** vigilance - is this the right product, the right day?
- **During:** careful, checklist-driven focus.
- **After:** quiet responsibility when the pressure drops and the residue clock starts.
- **Peak and ending:** the checklist going fully green is the peak; the residue timer chip on the field is the ending. Remove the temptation to spray through a gate.

## Juice and feedback moments

- **Checklist completes** (level 1): the final row turns green and the Spray button enables; reduced motion: same; sound: none.
- **Boom pass** (level 2): boom sections sweep the field map and the pressure bar falls; reduced motion: map jumps to final; sound: sprayer hum, opt-in.
- **Residue timer starts** (level 1): a PHI chip appears on the field with the countdown; reduced motion: static chip; sound: none.
- **Pollinator notice sent** (level 1): the hive chip flips to "notified" with a timestamp; reduced motion: same; sound: none.

## Open questions

- Which gate - wind, PHI, pollinator - trips up students first, and should the first job deliberately exercise it?
- Is the buffer distance understandable without showing neighbor fields on the map?
- Does the boom-cleanout step feel like real stewardship or an extra click?

## Acceptance criteria

- [ ] A student can complete a legal, effective spray job without reading JSON or a tool name.
- [ ] The label gates (PHI, REI, plant-back, buffer, pollinator) are shown as a checklist before commitment.
- [ ] Weather refusal is explained with a next window.
- [ ] An overdue calibration visibly increases chemical use/cost and shows a calibrate action.
- [ ] The pest/disease effect and the residue timer are visible after the pass.
- [ ] Chemical, water, hours and cash each change exactly once.
- [ ] A failed or rejected job leaves the field and inventory unchanged.
- [ ] The spray log is inspectable per field and product.
- [ ] No raw tool name, JSON or id appears on the spray surface; fields, products, tractors and hives are chosen by name from pickers, and the checklist reads its gates in plain words.
- [ ] Rate and carrier volume are bounded, unit-labelled steppers with defaults, and the pressure-reduction figure is labelled an estimate, distinct from the settled readings.
- [ ] The deal (acres, product, water, hours, diesel, cost, cash after) is visible before Spray, and the receipt stays in the wizard with "Spray another" and "Done".
- [ ] At 360 px the checklist and pickers have no horizontal overflow, gate-fix buttons are 44 px targets, and axe is clean with the wizard open.
- [ ] A test names the gate behaviour: a spray with a missing pollinator notice or a PHI conflict cannot reach the receipt, and a refused pass leaves chemical, acres and residue unchanged.

## Core dependencies (out of scope)

- The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned.
- Label data, PHI/REI/plant-back values and buffer rules must come from the engine/catalog; the UI renders them rather than hard-coding.
- Boom cleanout/drain behavior and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state.
- Chemical prices, diesel pricing, repair quotes and auction economics are engine numbers.
