# Irrigation window, stage weights and energy - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-04-irrigation-window-and-energy.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Every morning you make one real decision: is today's water worth today's power bill? You want to see which field is thirsty, which growth stage makes a pass count double, which source is cheap today, and what a pass will cost before you commit - then watch the crop respond.

## Goals

- Turn the irrigation decision into a readable daily loop: need, window, stage weight, source, cost, outcome.
- Make crop stage legible: a field at flowering needs a pass far more than one just emerged, and the game says so.
- Show the energy bill per source before commitment, and post it once after.
- Warn when the window is closing, the soil is too wet, the pivot is uneven, or the sensor advice is uncertain.
- Teach that advice is advice: sensor guidance is noisy and can be wrong, so the player should check the field.

## Where it appears

- **Guided Farm:** `Irrigation` card on the farmstead map, a daily planner strip, field water chips, suggestion cards ("Corn in Field 2 is flowering - irrigate today"), journal and inbox.
- **Manual:** `More Tools` -> `Water` and `Crops` for `schedule_irrigation`, `irrigate_field`, `inspect_pivot`, `set_variable_irrigation`; the field detail panel with soil water, stage and uniformity.
- **AI cockpit:** a `Irrigation planner` job view showing each decision, the stage weight and cost it saw, and the result.

## Core loop

1. **Read** the planner: each field's crop stage, water need, the suggested window and the day's energy price per source.
2. **Compare** the fields and the sources; the stage-weight badge marks the high-value passes.
3. **Confirm** an amount and source in the dialog with a preview of mm, litres, kWh, cents and the stage-weighted benefit.
4. **Watch** the result: field water rises, the crop's stress indicator eases, the power bill posts, the planner row updates.
5. **Re-plan** tomorrow - the planner shows how many days of window remain.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the irrigation planner | Irrigation card | Day | Today's rows per field |
| Apply the suggested pass | Planner row | Field, source | Irrigates the suggested mm |
| Change amount | Planner row > dialog | Field, mm | Custom pass with live cost |
| Choose source | Dialog | Well / river | Updates deliverable mm and cents |
| Inspect pivot | Field card | Field | Uniformity %, clog risk, last inspection |
| Set variable irrigation | Field card > Irrigation | Zones, factors | Saves per-zone factors for future passes |
| Schedule for tomorrow | Planner row | Field, amount, source | Queues a work order |
| Cancel a queued pass | Plan queue | Order | Removes it before it runs |

- **Control specificity:** the amount is a slider bounded by the field's deliverable millimetres (min 1, max today's limit, step 1) with the stage-suggested marker drawn on the track and the unit beside the value; the source is a two-option select (Well / River) whose options carry today's cents and reliability, not a bare id.
- **Defaults are decisions:** the dialog opens on the suggested field, the cheaper available source and the stage-suggested amount, all editable, so Review is reachable without typing.

## Screens and panels

- **Planner table:** one row per field: crop and stage, stage-weight badge (`High`, `Medium`, `Low` with the multiplier in a tooltip), soil water bar, days left in the window, suggested mm, source, estimated cents, and an `Irrigate` button.
- **Stage card (field detail):** crop, days in stage, a plain sentence ("Flowering - water now protects the most yield"), and the weight bar.
- **Irrigation dialog:** amount slider with the stage-suggested marker, source comparison, and the preview block (mm, litres, kWh, cents, stage weight, soil water after).
- **Pivot panel:** uniformity gauge with a word grade, clog risk, last inspection, and a `Service pivot` action.
- **Sensor advice card:** recommendation with a confidence chip (`High`, `Medium`, `Low`) and a "verify in the field" hint; it never presents itself as certainty.
- **Energy meter:** today's kWh and cents by source, with a month-to-date total.
- **Empty state:** "No irrigation scheduled. Fields with a water right will appear here when they need water."

## Feedback and consequences

- **Before commitment:** mm, litres, kWh, cents, stage weight, soil water after, and which limit binds (annual, well capacity, drought, burst).
- **After commitment:** journal line with all numbers, inbox receipt, updated planner row and field water bar, and the power cost posted once.
- **Warnings:** window closing in 2 days, soil saturated, below wilting point, pivot uniformity below 85%, sensor confidence low, annual limit nearly used.
- **Never hide:** the difference between the stage-weighted benefit at flowering and at emergence, or the cost difference between sources.
- **In-dialog receipt:** the pass ends on a receipt stage - mm, litres, kWh, cents, stage weight and soil water after - with `Do another field` or `Done`, and it is announced; the planner row behind it updates at the same moment.
- **Deal visible before commitment:** the confirm button repeats the deal line (`Field 2 - flowering - 14 mm - 92 kWh - 1,012¢ - soil 38% after`) so the stage-weighted benefit and the bill are read together.

## Progression and unlocks

- **New player:** the first guided pass at a medium stage with a fixed low amount.
- **Mid game:** stage weights become visible, then the source comparison, then pivot inspection.
- **Later:** variable irrigation zones, the irrigation controller automation, and mastery badges ("Irrigated every field at flowering", "Never over-watered a saturated field").

## Failure and recovery

- `No water right for this field.` -> `Buy a right`.
- `The well cannot deliver that much today.` -> `Apply the deliverable amount`.
- `The annual limit is used up.` -> `Switch source` or `Wait for the new year`.
- `The soil is saturated.` -> `Wait` or `Check drainage`.
- `The pivot is out of uniformity - water is being wasted.` -> `Service pivot`.
- `A burst pipe is active.` -> `Repair burst pipe`.
- Each refusal is specific, costs nothing, and stays in the journal.

## Workers and automation

- Passes run as work orders: the crew panel shows who is assigned, hours and the queue position.
- The irrigation controller, when owned, can execute the suggested plan; it shows its decisions and always allows a manual override.
- AI mode: the cockpit compares the model's choice with the suggestion and shows the stage weight and cents it used.

## Accessibility and comfort

- Keyboard path through the planner table, dialog and confirm; row focus is visible.
- Stage weight and confidence use text labels plus bars, not colour alone.
- All values carry units; the planner has a text summary above the table.
- Reduced motion: numbers update instantly; no sprinkler animation in the dialog.
- Tooltips explain "stage weight", "kWh" and "uniformity".
- Full keyboard path: Tab walks the planner rows, Enter opens a row's dialog, arrows adjust the amount slider, Escape closes back to the row with focus restored.
- At 360 px the planner table collapses to one card per field with no horizontal overflow; the `Irrigate` button and slider thumb keep 44 px targets; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows fields need water and a pass costs energy.
- **Likely misconception:** every pass is worth the same. The stage weight must show flowering above emergence, with the multiplier explained.
- **First success:** irrigate the flowering field on the suggested day and watch its stress indicator ease.
- **Teaching order:** need and stage, the window, source cost, pivot uniformity, then sensor caution.
- **Safe practice:** the first guided pass is a fixed low amount at a medium stage.

## Usability risks

- **Watering a saturated field** - prevention: the soil water bar and a saturated warning; recovery: wait or check drainage.
- **Missing the window** - prevention: the days-left counter and a closing warning; recovery: prioritise the field with the highest stage weight.
- **Trusting sensor advice blindly** - prevention: a confidence chip plus "verify in the field"; recovery: inspect the field before committing.
- **Ignoring low pivot uniformity** - prevention: the uniformity grade warns below 85%; recovery: service the pivot.
- **Sensor advice dressed as settled fact** - prevention: the advice card carries its confidence chip and the words "advice, verify in the field", never a plain imperative; recovery: `Inspect pivot` or walking the field before confirming.
- **A source option disabled with no visible reason** - prevention: each source option states why (`well capacity used`, `river below cutoff`); recovery: the dialog switches the default to the available source and says it did.

## Emotional experience and pacing

- **Before:** a calm morning decision.
- **During:** prioritisation under cost - which field deserves water today.
- **After:** satisfaction when stress eases; honesty when the bill is high.
- **Peak and ending:** the flowering pass that protects yield is the peak; the season's energy meter is the ending. Remove paralysis from too many numbers.

## Juice and feedback moments

- **Planner row updates** (level 1): rows re-sort by stage weight with the badge; reduced motion: same; sound: none.
- **Pass applied** (level 2): the stress indicator eases, the water bar rises and cents post; reduced motion: instant values; sound: water, opt-in.
- **Window closing** (level 1): the days-left chip turns amber with a reason; reduced motion: same; sound: none.
- **Pivot serviced** (level 2): the uniformity gauge climbs back above 85%; reduced motion: instant; sound: none.

## Open questions

- Do stage weights actually change what students choose, or is the planner suggestion followed blindly?
- Is a cents figure before commitment enough for the energy decision to feel real?
- Should the planner ever recommend not irrigating?

## Acceptance criteria

- [ ] A student can irrigate the most valuable field on the right day without reading JSON or a tool name.
- [ ] The crop stage and its importance are visible before the pass.
- [ ] The energy cost in cents is shown before every pass and posted once after.
- [ ] The source comparison updates when the drought changes.
- [ ] Low pivot uniformity is visible and costs yield.
- [ ] Sensor advice is labelled with confidence and never presented as truth.
- [ ] A failed pass explains the bound limit and the next action.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] A refused pass changes nothing.
- [ ] No raw tool name, JSON or field id appears on a player surface; the field and source are labelled choices and ids live only in hover titles.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted; a test names that the slider clamps at the limit with a visible reason.
- [ ] The dialog ends on a receipt stage with the settled numbers, announced; the deal line is on the confirm button before commitment.
- [ ] Sensor advice is labelled with confidence and a verify hint; a test names that low confidence never reads as certainty.
- [ ] At 360 px the planner and dialog have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Stage weights, crop coefficients, ET demand and yield response are engine calibration.
- Source flow, reliability, drought cut and tariffs are catalog and weather-engine values.
- Pivot uniformity math and variable-irrigation factors are engine rules.
- Sensor noise and advice generation are engine behaviour; the UI only shows confidence.
