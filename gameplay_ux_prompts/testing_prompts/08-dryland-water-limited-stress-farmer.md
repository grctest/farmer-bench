# Dryland / water-limited stress farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md`. Focus: the Guided Farm experience of farming where water, not money or labour, is the binding constraint - and being able to see that limit.

## Player fantasy

You are the farmer in a dry year with a thin water right and a low well. The fantasy is *reading the land's budget*: you see how much water you have, how much the crop is asking for, and where the next drop should go - and you feel the difference between a saved crop and an honest loss. Nothing hidden, nothing made easy.

## Goals

- **The right is real**: buying or confirming a water right changes the annual limit, and a request beyond well flow or the right is refused with the enabling tool named.
- **Sensing is honest**: water status, well test, sensor advice and imagery moisture are estimates with their confidence labeled, and hidden soil truth is never published as if measured.
- **Scheduling fits the budget**: an irrigation request shows its volume, its stage weight, its energy cost and what it leaves for the rest of the season before it deploys.
- **Drainage and power matter**: tile installation and outlet choices change the field's water balance, a failed well or pump blocks irrigation, and a generator changes what is possible.
- **Frost and winter are deadlines**: a frost arm set in the Evening executes at Night, the protection outcome is capped as documented, and winterisation before the deadline avoids the burst-pipe charge.
- **The loss is legible**: water stress actually reduces yield, the factor is shown, and prevented planting is offered where it applies.
- **The year is judged honestly**: a dryland season ends with a survivable or an unwinnable verdict, and the UI never pretends otherwise.

## Where it appears

- **Guided Farm:** the Land desk's Water card (right, well, storage), the Irrigation planner, the Weather strip with the frost card, the Winter to-do list, and the season summary.
- **Manual:** the water and water-operations tool group - `buy_water_right`, `get_water_status`, `test_well`, `irrigate_field`, `schedule_fertigation`, `manage_water_ops`, `set_variable_irrigation`, `install_tile`, `claim_prevented_planting` - brief.
- **AI cockpit:** the water reads, the irrigation calls with their volume and cost, and the rejections with reasons - brief.

## Core loop

1. **Notice** the Water card: annual right used and left, well flow, storage, and the crop's stage-weighted demand.
2. **Choose** what to irrigate, when, and with which system, or decide to hold water for a critical stage.
3. **Confirm** after a preview of litres, energy cost, stage weight and the remaining season budget.
4. **See** the outcome: soil moisture, the stress factor, and the ledger line for energy.
5. **Plan** the next window with the forecast, and arm frost protection the evening before.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check water status | Water card | - | right used/left, well flow, storage, estimates labeled |
| Test the well | Water card | pump | flow result, or a failed-well reason |
| Buy a water right | Land desk | volume, price | annual limit up, cash down |
| Irrigate a field | Irrigation planner | field, volume, system | applied within the limit and window, energy posted |
| Schedule fertigation | Irrigation planner | field, mix, timing | a scheduled pass with its nutrients and cost |
| Arm frost protection | Weather strip | field, evening | a Night order that executes overnight |
| Set variable irrigation | Irrigation planner | zones, rates | a per-zone plan reconciled to the total |
| Install tile | Land desk | field, outlet | drainage changes the water balance; cost posted |
| Set the drainage outlet | Land desk | field, outlet | where water goes, with the legal option |
| Winterise | Winter to-do | system, deadline | done before the deadline, or the burst charge |
| Claim prevented planting | Insurance desk | field, crop | a claim where it applies, or the reason it does not |

- **Control specificity:** irrigation is a field picker, a volume number (or a mm-per-acre mode) with a stepper, and a system select; frost arming is a field picker with an evening time; the drainage outlet is a select of legal outlets - never a free-text field id.
- **Bounds, units and defaults:** volume is bounded by the remaining annual right and the well's flow for the window, unit-labelled in litres or mm, and defaults to the stage-recommended amount; the winterisation deadline is a date with a countdown.
- **Picker over id:** fields, pumps and systems are chosen by name and status from the farm's actual list, and a blocked field is shown disabled with its reason (no right, failed well, re-entry window).

## Screens and panels

- **Water card:** a stacked bar of annual right (used, reserved for the next stage, left), well flow, storage, and a labelled estimate for the crop's remaining demand.
- **Irrigation planner:** the field, the stage, the requested volume, the energy cost, and the effect on the season's remaining water - all in one preview.
- **Sensor and imagery card:** an advice line with its confidence and the source (sensor, imagery, model), never presented as ground truth.
- **Frost card:** tonight's low, the protection that would run, the cap, and the arm button with its execution at Night.
- **Winter to-do:** each system with its deadline, a countdown, and the burst-pipe charge if missed.
- **Yield factor readout:** the current stress and the expected yield factor, labeled as an estimate until harvest.
- **Season summary:** water used, yield, energy spent, the reason for the outcome, and whether the configuration was survivable.
- **Empty state:** "No water right yet. The first step is the Land desk purchase."

## Feedback and consequences

- **Before commitment:** the irrigation preview shows litres, energy, stage weight and the season remainder; a purchase shows the new annual limit.
- **After commitment:** the moisture and the stress factor update, and the energy posts to the ledger.
- **Warnings:** well flow below demand, storage low, a frost night with no protection armed, a winterisation deadline near.
- **Never hide:** an estimate inside a moisture figure, a failed pump that blocks irrigation, or a right that is exhausted - each is surfaced, and an unpublished soil truth stays "not measured".
- **In-dialog receipt:** an irrigation keeps its receipt - litres applied, energy cost, the right before and after, and the stress factor change - until dismissed; a failed well keeps the failure reason and the two fixes in the same place.
- **Deal visible before commitment:** the planner's confirm sits under the deal block - litres, energy cost, stage weight, the season remainder after this pass, and what it leaves for the grain stage - all labelled estimate or settled.

## Progression and unlocks

- **Day 1:** one field, a small right, and the Water card, so the player sees the limit before spending it.
- **Early:** the irrigation planner and the energy cost.
- **Mid:** tile drainage, variable irrigation, fertigation, and the well test.
- **Later:** frost protection, winterisation, prevented planting, and a full dryland year judged honestly.
- **Across years:** the right and improvements carry over; the comparison shows a wet year against a dry one.

## Failure and recovery

- "This irrigation exceeds your remaining right by 40,000 litres. It would use all of it and leave nothing for the grain stage." -> reduce or wait.
- "The well is pumping below the planned rate; irrigation is blocked until the pump is serviced or a generator is added." -> the two fixes.
- "The frost protection cap is 60% for this crop stage; the field may still lose some blooms." -> the honest cap.
- "Winterisation was missed on day 350; a burst pipe charged $X." -> the charge and the next season's fix.
- "Prevented planting is not available: the field was planted on day 120." -> the reason.
- Every refusal keeps the planner input and offers the enabling action.

## Workers and automation

Irrigation runs as a work order bound to crew and machines; the planner shows who will run it and when, and a Night frost order shows the crew on call. A failed well is a machine problem on the equipment desk, not a mystery.

## Accessibility and comfort

- Keyboard path through the Water card and the planner; focus returns after a refusal.
- Status is icon + text + color: ok, low, exhausted, failed.
- Volumes carry units (litres, mm), money is tabular, and confidence is stated in words.
- Reduced motion: the bar settles without a pour animation; frost card appears statically.
- Frost and winter deadlines are text with dates, not just a cold-blue tint.
- Keyboard path through the Water card's segments (each is a labelled stop), the planner fields and the frost arm button; Escape closes the planner and returns focus to the field card.
- At 360 px the stacked water bar keeps its legend as labelled rows under it, the planner preview wraps its numbers one per line with units, and the frost card's button is 44 px; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** plants need water, water is limited, and a well can fail.
- **Likely misconception:** that rain means the soil is watered. The correction: the Water card separates rainfall from the soil moisture profile and the estimate from the measurement.
- **First success:** plan one irrigation that fits the remaining right and see the stress factor improve.
- **Teaching order:** Water card -> well test -> irrigation planner -> drainage and power -> frost/winterisation -> prevented planting.
- **Safe practice:** Practice mode with a generous right first, then the tight one; every plan is previewed and nothing is spent until confirmed.

## Usability risks

- **An estimate is read as measured moisture** - prevention: every figure is labeled measured or estimated, with the source; recovery: the sensor card shows confidence.
- **The season runs out of water unnoticed** - prevention: the remaining right is always on the card and the planner blocks overuse; recovery: the stage priority list suggests where to hold.
- **A frost arm is expected to be free protection** - prevention: the cap and the execution phase are shown when arming; recovery: the outcome card reports what was saved.
- **Energy cost is a surprise** - prevention: the preview includes it before confirm; recovery: the ledger line is linked.
- **A failed well looks like an empty field** - prevention: the field stays listed, disabled, with "well pumping below plan - irrigation blocked" under it; recovery: the planner offers the pump service and the generator as two buttons.
- **The remaining right is read as zero when it is unpublished** - prevention: an unknown remainder reads "not yet posted", not 0 litres; recovery: the Water card links to the last settled balance.

## Emotional experience and pacing

- **Before:** wary attention to the sky and the meter.
- **During:** tension at each choice - water now or save for the grain stage?
- **After:** relief when the stage is saved; a fair, quiet weight when the loss is real.
- **Peak and ending:** the peak is the irrigation that rescues a critical stage inside the budget; the ending is an honest season verdict. Remove helplessness: every dead end explains its cause.

## Juice and feedback moments

- **Water applied** (level 2): the moisture bar rises to the settled value and the right balance drops once; reduced motion: final values; sound: a soft water bed, opt-in.
- **Frost protection runs** (level 3): the frost card resolves to a saved or capped outcome with the number; reduced motion: static outcome; sound: one low warm note, opt-in.
- **Season verdict** (level 3): the summary settles with water used, yield and the reason, no fanfare on a loss; reduced motion: static summary; sound: quiet, opt-in.
- **Right exhausted** (level 2): the card locks with a next-stage priority list; reduced motion: static lock; sound: none.

## Open questions

- How dry should the first dry year be - teachable or punishing?
- Should the well failure be a seeded event the player can prevent or a shock they can only respond to?
- Which moisture number do students trust most: sensor, imagery, or model?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A purchase updates the annual limit, and an over-limit request is refused with the enabling tool named.
- [ ] Every moisture figure is labeled measured or estimated with its source.
- [ ] An irrigation preview shows litres, energy, stage weight and the season remainder.
- [ ] A failed well or pump blocks irrigation with the two fixes offered.
- [ ] Frost protection states its cap and executes at Night from an Evening arm.
- [ ] A missed winterisation posts the documented charge.
- [ ] The season verdict states whether the configuration was survivable, without inventing numbers.
- [ ] No field id, pump id or raw tool name appears on the Water card or planner; fields and systems are picked by name with their status.
- [ ] Volume is bounded by the right and the well, unit-labelled (litres or mm), and defaulted to the stage recommendation; the season remainder is shown before and after.
- [ ] Every moisture number is labelled measured or estimated with its source, and an unpublished value is "not measured", never zero.
- [ ] The irrigation preview (litres, energy, stage weight, remainder) is visible before confirm, and the receipt repeats it.
- [ ] The planner and frost card are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Water-right limits, well capacity, irrigation volume, stage weights and energy cost are engine water authority; the UI displays them.
- Frost protection caps and winterisation outcomes are engine authority; the UI shows them.
- Soil water stress and the yield factor are engine crop authority; the UI shows the estimate and the settled harvest.
- Weather and forecasts are engine weather authority; the UI never fabricates a measurement.
