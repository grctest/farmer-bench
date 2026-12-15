# Warm-winter-vernalization-failure farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`. Focus: the Guided Farm experience of a warm winter failing a winter crop's chilling requirement so it never joints or heads.

## Player fantasy

You planted winter wheat in the autumn and trusted the winter. But this winter is mild, the nights are not cold enough to count, and the crop sits green and healthy-looking while its chilling bank stays stubbornly short. You want to feel that quiet dread, see the requirement against the hours accrued, and decide - before spring is gone - whether to cut it, replant, or switch to a spring crop.

## Goals

- **See the chilling bank:** accumulated chilling hours, the crop's requirement, the satisfied flag and the days skipped because they were too warm, all before committing to a winter crop.
- **Understand the accrual rule:** hours count only in the cold band, so a warm winter leaves the stand short even when GDD looks normal.
- **See the gate bite:** jointing and heading are blocked by the requirement, not merely annotated; a locked stage says why.
- **Know the haircut:** if the planting-window winter-survival haircut reaches yield potential and grade, it appears in the harvest preview, not only in a document.
- **Recover with a real outcome:** replant or switch to spring, and settle one honest cash result for the year.
- **Hold the line on uncertainty:** a warm winter is a forecast trend, not a certainty; the chilling projection is an estimate with a range.

## Where it appears

- **Guided Farm:** the Winter crop card on the Crop desk, the chilling bank meter, the locked-stage badge, the warm-winter alert, the recovery dialog and the harvest preview.
- **Manual:** the field-status form with the chilling fields - brief.
- **AI cockpit:** the field view showing chilling, requirement, satisfied flag and the development gate state - brief.

## Core loop

1. **Notice** the chilling bank against the requirement and the warm-winter trend.
2. **Choose** to wait, replant, or switch to a spring crop.
3. **Confirm** the recovery with its seed cost, the season left and the expected outcome labeled as an estimate.
4. **See** the stand's fate: heading reached, or the season closing without it, and the harvest result.
5. **Learn** from the recap what the winter did.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the winter card | Crop desk > field | Field | Chilling accrued, requirement, satisfied flag, skipped warm days |
| Check the projection | Chilling meter > Project | - | Estimated remaining chilling from the forecast trend, with a range |
| Wait | Winter card > Wait | - | Advances the season without commitment |
| Replant the same crop | Winter card > Replant | Field, seed | New stand with a fresh chilling clock and cost |
| Switch to spring | Winter card > Switch | Field, spring crop | Terminates the winter stand and plants spring; cost and window shown |
| Harvest | Crop desk > Harvest | Field | Final bushels and grade with the winter outcome attributed |
| Confirm a recovery | Recovery dialog > Review | Field picker, crop/seed picker, window shown | Replants or switches after the cost preview |

- Recovery controls: the field is a picker with its crop and chilling bank, the seed is a picker with cost and window, and the switch list is bounded to crops whose spring window is open; the projection is read-only with its range.

## Screens and panels

- **Winter card:** `Chilling 640 / 900 h - not satisfied`, days counted, days skipped as too warm, and a one-line explainer: "Only nights in the cold band count."
- **Chilling bank meter:** a fill bar with a requirement line, plus a dotted projection segment showing the estimated final chilling with a range.
- **Locked-stage badge:** "Jointing locked: needs 900 chilling hours" on the stage ladder.
- **Warm-winter alert:** "This winter is running 3 °C above normal. At this pace the requirement may not be met." with the estimation range and the recovery verbs.
- **Recovery dialog:** replant or switch, each with seed cost, the window remaining and an expected outcome labeled as an estimate.
- **Harvest preview:** yield potential with the winter-survival haircut shown as its own line.
- **Empty state:** "No winter crop planted. Winter crops need cold nights to head in spring."

## Feedback and consequences

- **Before commitment:** the requirement, the accrued hours, the projection range, and the cost of each recovery.
- **After commitment:** the stand's stage state, the satisfied flag when it flips, and the harvest result with the haircut line.
- **Warnings:** warm-winter trend, stage locked past the expected date, projection falling short of the requirement, spring window closing.
- **Never hide:** that the projection is an estimate, that a warm winter may still have a cold spell, that a failed winter is not automatically a total loss but the haircut is real, and that switching to spring costs seed and time.
- **In-dialog receipt:** the recovery ends with a receipt - old stand retired, new stand planted, seed cost, the window remaining and the new chilling clock - with "Back to the field".
- **Deal visible before commitment:** the review shows the seed cost, the days left in the spring window, the expected outcome range and what happens if the player waits instead.

## Progression and unlocks

- **New player:** a spring crop; the winter crop appears only after the first harvest, with the chilling concept introduced.
- **Early:** the chilling bank and the locked-stage badge.
- **Mid game:** the projection, the warm-winter alert and the recovery choice.
- **Later:** comparing winters across seasons in the recap.
- **Deliberately withheld:** the requirement number until the player plants their first winter crop, then always shown.

## Failure and recovery

- "Jointing has not started: 640 of 900 chilling hours. Warm days do not add chilling." -> the projection and the recovery verbs.
- "The spring window closes in 12 days. Switching now costs seed but can still finish." -> the switch dialog with the window.
- "The winter crop failed to head. Harvest will be forage-grade." -> the harvest preview with the haircut line and the sale of what exists.
- "Chilling projection unavailable: the forecast trend does not cover the remaining winter." -> an honest unavailable state, not a made-up date.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Replant and switch are work orders with crew, seed and a window, queued visibly.
- Automation may alert on the projection but never terminates a winter stand on its own.
- If the spring window is tight, the plan shows the last day and the crew needed.

## Accessibility and comfort

- Keyboard path: Winter card -> chilling meter -> projection -> recovery dialog -> confirm -> harvest preview.
- Chilling uses `h` and tabular figures; the satisfied flag is word + icon, not color alone.
- The meter has a numeric readout, not only a bar.
- Reduced motion: the projection segment appears statically; the flag flip is a text swap.
- Plain copy for "vernalization" ("winter chilling some crops need before they can head") on first use.
- At 360 px the recovery dialog stacks the cost and window lines with no horizontal overflow; the meter's numeric readout stays visible above the bar; the buttons are 44 px.
- Axe reports no serious or critical violations with the recovery dialog open; the chilling meter's name is "640 of 900 chilling hours, not satisfied", matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows some crops are planted in autumn and harvested in summer, and that winters vary.
- **Likely misconception:** that a healthy green winter crop is on track. The chilling bank and the locked stage show that looks are not development, and that warmth can be the enemy of a winter crop.
- **First success:** seeing the chilling count go up on a genuinely cold week and down for skipped warm days, and watching the projection move.
- **Teaching order:** cold nights count -> requirement -> satisfied flag -> stage lock -> warm-winter projection -> recovery.
- **Safe practice:** practice mode with a guaranteed mild winter and a free switch, so the failure is seen once without ruin.

## Usability risks

- **Warm weather is read as good for the crop** - prevention: the card frames chilling as "cold needed", and skipped warm days are shown as skipped with a reason; recovery: the warm-winter alert.
- **The projection is read as a certainty** - prevention: always a range with "may still be met if a cold spell comes"; recovery: the updated projection each week.
- **A failed winter is hidden until harvest** - prevention: the locked stage and the alert appear well before the window closes; recovery: the recovery verbs stay available.
- **The haircut is missed at harvest** - prevention: its own line in the harvest preview; recovery: the summary attribution.
- **The switch is made after the spring window closed** - prevention: the switch option is disabled with "window closed on day 140"; recovery: the wait or harvest path stays offered.
- **The replant cost is double-charged** - prevention: the old stand is retired first and the receipt reconciles the seed cost; recovery: the journal receipt.

## Emotional experience and pacing

- **Before:** confidence - the crop is in and green.
- **During:** creeping doubt as the bank stalls through a mild stretch, then a decisive moment when the player chooses.
- **After:** resolve - either "I cut my losses and it was right" or "I gambled on a cold snap and it paid" - both honest.
- **Peak and ending:** the peak is the choice to switch or wait; the ending is the harvest line. Remove the feeling of a trap: the player must always have seen the bank and the verbs.

## Juice and feedback moments

- **Chilling hours tick up** (level 1): the bank meter advances on a cold night and the count updates; reduced motion: final count; sound: none.
- **Warm days skipped** (level 1): a small struck-through day marker with "too warm to count"; reduced motion: static; sound: none.
- **Stage unlocks** (level 3): the locked badge breaks into the reached badge and the heading line lights on the ladder; reduced motion: static swap; sound: one soft thaw tone, opt-in.
- **Recovery confirm** (level 2): the old stand's card folds into the new stand's, with the cost line settling.

## Open questions

- Does a warm-winter failure teach better in practice mode or as a real risk in year two?
- Is "chilling hours" the right unit for students, or is a simple percent of requirement clearer?
- Should the projection be shown at all, given it may raise false hope?
- How do we avoid teaching "winter crops are a trap" when the failure is the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The winter card shows accrued chilling hours, the crop requirement and the satisfied flag before planting is committed.
- [ ] Warm days are visibly skipped and explained as not counting toward chilling.
- [ ] A locked jointing or heading stage names the chilling gate and the hours remaining.
- [ ] The chilling projection is shown as an estimate with a range, or as unavailable when the forecast does not cover it.
- [ ] The winter-survival haircut appears in the harvest preview and the final result.
- [ ] No raw field or crop id appears; the field and seed are pickers with cost and window beside them.
- [ ] The recovery review shows the seed cost, days left and the expected outcome as a range before the commitment.
- [ ] A locked stage names the chilling gate and the hours remaining, and warm skipped days are struck through with a reason.
- [ ] The harvest preview shows the winter-survival haircut as its own line, and the projection shows a range or an honest unavailable state.
- [ ] A test names the warm-day skip and asserts the chilling count does not rise.

## Core dependencies (out of scope)

- Chilling accrual from weather, the crop's chilling requirement and the vernalization gate are engine computation; the UI displays them and never recomputes them.
- Whether the requirement actually blocks jointing and heading, and whether the winter-survival haircut reaches yield and grade, are engine behavior; the UI reports the settled outcome.
- The cold band definition and the per-cell temperature are engine and weather data; the UI shows what counted and what did not.
- Replant and switch costs, seed availability and settlement are engine systems; the UI shows what they settle.
