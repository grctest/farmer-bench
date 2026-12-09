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

## Acceptance criteria

- [ ] A student can complete a legal, effective spray job without reading JSON or a tool name.
- [ ] The label gates (PHI, REI, plant-back, buffer, pollinator) are shown as a checklist before commitment.
- [ ] Weather refusal is explained with a next window.
- [ ] An overdue calibration visibly increases chemical use/cost and shows a calibrate action.
- [ ] The pest/disease effect and the residue timer are visible after the pass.
- [ ] Chemical, water, hours and cash each change exactly once.
- [ ] A failed or rejected job leaves the field and inventory unchanged.
- [ ] The spray log is inspectable per field and product.

## Core dependencies (out of scope)

- The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned.
- Label data, PHI/REI/plant-back values and buffer rules must come from the engine/catalog; the UI renders them rather than hard-coding.
- Boom cleanout/drain behavior and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state.
- Chemical prices, diesel pricing, repair quotes and auction economics are engine numbers.
