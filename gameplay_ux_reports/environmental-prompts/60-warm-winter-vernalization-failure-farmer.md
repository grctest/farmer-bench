# Warm-winter vernalization failure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine fully models chilling accrual, the 600-hour requirement, the jointing/heading gate and the late-planting haircut, and the public observation even publishes a vernalization fraction, but the dashboard shows none of it: a stalled winter stand looks like an ordinary green crop with no bank, no lock reason, no warm-winter alert and no recovery choice.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/60-warm-winter-vernalization-failure-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The winter card shows accrued chilling hours, the crop requirement and the satisfied… | UNEXPECTED FAIL | Error: the farm has fields · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-60-w-075bb-fore-planting-is-committed-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-60-w-075bb-fore-planting-is-committed-/error-context.md) |
| Warm days are visibly skipped and explained as not counting toward chilling | gap holds | gap: there is no chilling bank readout - the 7 °C cold band and the 15% warm-night share are never shown, so warm days cannot be struck through as skipped (chill-photoperiod.ts:13-20); the warm-night share means a warm winter still accrues 3.6 h a night and can eventually satisfy 600 h (L2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A locked jointing or heading stage names the chilling gate and the hours remaining | gap holds | gap: the Crop desk prints the bare stage word - the engine pins the stand at vegetative but the UI gives no gate, no remaining hours and no recovery prompt (phenology.ts:587-620); the GDD and stage paths use different vernalization fallbacks (V3) [assertion: Error: expect(locator).toBeVisible() failed] |
| The chilling projection is shown as an estimate with a range, or as unavailable when… | gap holds | gap: there is no chilling projection with a range or an honest unavailable state - the weather strip publishes tMax/tMin only, with no normal comparison or projection; the chilling band, rate and hours-per-night are not exposed either (V7) [assertion: Error: expect(locator).toBeVisible() failed] |
| The winter-survival haircut appears in the harvest preview and the final result | gap holds | gap: the planting-window winter-survival haircut settles silently through the late-planting tiers and the harvest readiness panel never attributes a lower potential to it (timing-curves.ts:326-390; crop-desk.tsx:2054-2140); the haircut is planting-date-only, not weather-driven (V2) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw field or crop id appears; the field and seed are pickers with cost and window… | gap holds | gap: no recovery form exists with field and seed pickers showing cost and window - Replant is a generic Plant form prefilled with field_id (field-stand-card.tsx:595-610) [assertion: Error: expect(locator).toBeVisible() failed] |
| The recovery review shows the seed cost, days left and the expected outcome as a range… | gap holds | gap: there is no recovery review - no seed cost, no days left in the spring window and no expected-outcome range; after a fall planting no spring window is left in a 365-day run (V1) [assertion: Error: expect(locator).toBeVisible() failed] |
| A locked stage names the chilling gate and the hours remaining, and warm skipped days… | gap holds | gap: no locked stage and no skipped warm-day markers exist on the winter card [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest preview shows the winter-survival haircut as its own line, and the… | gap holds | gap: neither a haircut line nor a ranged projection exists in the harvest preview [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the warm-day skip and asserts the chilling count does not rise | gap holds | gap: the chilling count is not rendered at all, so a warm-day skip cannot be observed leaving it unchanged [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The winter card shows accrued chilling hours, the crop requirement and the satisfied…` fails before its gap marker: Error: the farm has fields · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.



### Notes

- The Guided Farm renders `1 field · 40 ac`, yet `get_field_status` yields 0 rows through `details['fields'] ?? []`, so `soilTempC` (the chilling input) cannot be read.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the chilling bank before committing to a winter crop: hours accrued, the requirement, the satisfied flag and days skipped as too warm.
- Understand the accrual rule: only nights in the cold band count fully, so a warm winter leaves the stand short even when GDD looks normal.
- See the gate bite: jointing and heading are blocked by the requirement, and a locked stage says why.
- Know the haircut: the planting-window winter-survival loss appears in the harvest preview, not only in a document.
- Recover with a real outcome: replant or switch to spring and settle one honest cash result for the year.
- Hold uncertainty honestly: a warm winter is a trend, and the chilling projection is an estimate with a range.
- Accessibility: chilling in `h` with tabular figures, satisfied flag as word + icon, a numeric meter readout, 360 px stacking, axe-clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Winter card: accrued chilling, requirement, flag, skipped warm days | no | no | no | `vernalizationFraction` is published by the public observation (`observe-views.ts:3380`; typed at `observe.ts:1091`), but the dashboard's `context.fields` is the raw engine slice (`observation.ts:3535`) and no component reads either |
| Chilling bank meter with requirement line and projection | no | no | no | `vernalizationProgress` and `vernalizationSatisfied` exist (`phenology.ts:979-1035`); there is no meter, and `growth-stage.ts:22-59` maps only stage words |
| Locked jointing/heading stage says why | no | partial | no | `stageForStandGdd` holds a stand at `vegetative` until the requirement is met (`phenology.ts:587-620`); the Crop desk prints the bare stage (`crop-desk.tsx:1777-1780,2074-2078`) with no reason |
| Accrual rule explained (cold band) | partial | no | no | Glossary "Vernalization" exists (`glossary.ts:51-55`); `CHILLING_SOIL_TEMP_C = 7` and `WARM_NIGHT_CHILL_SHARE = 0.15` (`chill-photoperiod.ts:13-20`) are never shown |
| Warm-winter trend and projection range | no | no | no | The weather strip shows `tMaxC/tMinC` (`weather-strip.tsx:45`; `protocol.ts:3210-3232`) but no normal comparison, no projection and no range |
| Harvest preview shows the winter-survival haircut | no | no | no | The late-planting tiers carry the provisional winter haircut (`timing-curves.ts:326-390`); the harvest readiness panel (`crop-desk.tsx:2054-2140`) shows no such line |
| Recovery: replant or switch to spring with cost and window | partial | partial | no | A generic Replant button opens Plant with `field_id` (`field-stand-card.tsx:595-610`); there is no switch path, no seed-cost comparison and no spring-window bound |
| Season recap compares winters | no | no | no | `season-recap.ts` has no chilling or winter rows |
| Accessibility: numeric meter, word + icon flag | no | no | no | No meter or flag exists to test |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The data exists but the dashboard discards it: `vernalizationFraction` and `photoperiodFactor` are in the public field observation (`observe-views.ts:3376-3390`), while `TurnContext.fields` is the raw engine field state (`observation.ts:3535`) and the Crop desk reads only `stage` (`crop-desk.tsx:105-113`).
- The requirement is never named: 600 chilling hours (`VERNALIZATION_REQUIRED_CHILLING_HOURS`, `phenology.ts:134`), reached through `WINTER_WHEAT_CHILLING_HOURS` (`agronomy.ts:277-279`).
- The accrual rule is invisible: one Night earns 24 h below a 7 °C soil temperature or 15% of that on a warm night (`chill-photoperiod.ts:13-30`), so a player cannot explain why a mild winter stalls.
- The lock has no voice: the engine pins the stage (`phenology.ts:604-618`; `crop-zones.ts:788-810`), yet the UI shows `titleCase(stage)` with no gate, no remaining hours and no recovery prompt.
- No warm-winter alert: temperature is on the weather strip but nothing compares the season to normal or projects the bank forward.
- The haircut is settled silently through planting-window tiers (`timing-curves.ts:381-390`); the harvest panel never attributes a lower potential to it.
- Replant is generic and risky: the button plants again (`field-stand-card.tsx:595-610`) without saying the old stand retires, what seed costs, or that the chilling clock resets at the new planting day.
- There is no spring-switch path bounded to the open spring window, and no side-by-side of wait versus switch.
- The glossary teaches the concept (`glossary.ts:51-55`) but no screen ever connects it to a field.

## Proposed UX

- **Winter crop card** on the Crop desk, appearing only for a vernalizing stand: `Winter wheat · F-12`, `Chilling 340 / 600 h`, a satisfied chip as word + icon (`not yet`), `31 cold nights counted · 12 warm nights skipped`, and the one-line explainer "Only nights below 7 °C count in full; a warm night earns 15%."
- **Chilling bank meter:** a fill bar with a labelled requirement line, the numeric readout above the bar (`340 of 600 h`), and a dotted projection segment with a range (`405-470 h (est.)`) plus "may still be met if a cold spell comes".
- **Locked-stage badge** on the stage ladder: `Jointing locked: needs 260 more chilling hours`, with the stage words coming from the engine rather than a client guess.
- **Warm-winter alert:** "This winter is running 3 °C above normal. At this pace the requirement may not be met." with the estimation range and the two recovery verbs.
- **Recovery dialog** (ChoreWizard, 2 steps): choose Replant or Switch to spring; each row shows seed cost, days left in the window and an expected outcome range; the review also shows what waiting costs (projection range and the window closing).
- **In-dialog receipt:** old stand retired, new stand planted, seed cost, window remaining and the new chilling clock, with "Back to the field".
- **Harvest preview:** yield potential with the winter-survival haircut as its own attributed line ("late planting + unsatisfied chilling").
- **Empty state:** "No winter crop planted. Winter crops need cold nights to head in spring."
- **Season recap:** this winter's chilling against requirement, the outcome, and a comparison across winters.
- **Primary flow:** notice the stalled stage -> open the winter card -> read the bank against the requirement -> check the projection -> choose wait, replant or switch -> confirm with cost and window -> receipt -> see the stage unlock or the harvest outcome.

## Data and server needs

- Publish the chilling bank on the Crop desk: hours accrued, requirement, satisfied flag, cold nights counted and warm nights skipped, the fraction (`vernalizationFraction`, `observe-views.ts:3380`) and the projection with a range and basis.
- Publish the development gate: locked stage, the stage that would otherwise be reached and the hours remaining (`stageForStandGdd`, `phenology.ts:587-620`).
- Publish the warm-winter trend from the weather outlook against the seasonal normal, with a range, or an honest unavailable state when the forecast does not cover the remaining winter.
- Publish the planting-window haircut applied to this stand with attribution (`CALIBRATED_PLANTING_WINDOWS`, `timing-curves.ts:381-390`).
- Offer recovery options in one result: replant (same crop, seed cost, new chilling clock) and switch (bounded to crops whose spring window is open, with cost and window), each with an expected outcome range.
- Return a receipt: retired stand id, new stand id, seed cost, days left and the new chilling clock.
- Feed the recap with winter chilling, satisfied outcome, haircut and realized result by winter.
- Never accept a caller-declared chilled flag or requirement: both stay engine-derived (`phenology.ts:979-1035`).

## Accessibility

- Chilling uses `h` and tabular figures; the satisfied flag is word + icon, never colour alone.
- The meter has a numeric readout above the bar; the bar alone is never the only carrier.
- The projection is drawn as a static dotted segment with its range in text; reduced motion does not change it, and the flag flip is a text swap.
- Plain copy for "vernalization" on first use ("winter chilling some crops need before they can head"), reusing the glossary wording (`glossary.ts:51-55`).
- At 360 px the recovery dialog stacks the cost and window lines with no horizontal overflow; the meter readout stays visible above the bar; buttons are 44 px.
- Axe reports no serious or critical violations with the recovery dialog open; the meter's name is `340 of 600 chilling hours, not satisfied`, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** some crops are planted in autumn and harvested in summer, and winters vary.
- **Likely misconception:** "a healthy green winter crop is on track" - the bank and the locked stage show that looks are not development, and that warmth can be the enemy of a winter crop.
- **First success:** watching the chilling count rise on a genuinely cold week, seeing warm days struck through, and watching the projection move.
- **Teaching order:** cold nights count -> requirement -> satisfied flag -> stage lock -> warm-winter projection -> recovery, with the requirement number withheld until the first winter crop and always shown after.
- **Safe practice:** practice mode with a guaranteed mild winter and a free switch, so the failure is seen once without ruin.

## Usability risks

- **Warm weather is read as good for the crop** - prevention: the card frames chilling as "cold needed" and shows skipped warm days with a reason; recovery: the warm-winter alert.
- **The projection is read as a certainty** - prevention: it is always a range with "may still be met if a cold spell comes"; recovery: it updates each week.
- **A failed winter is hidden until harvest** - prevention: the locked stage and the alert appear well before the window closes; recovery: the recovery verbs stay available.
- **The haircut is missed at harvest** - prevention: its own line in the harvest preview; recovery: the summary attribution.
- **The switch is made after the spring window closed** - prevention: the switch option is disabled with "window closed on day 140"; recovery: the wait or harvest path stays offered.
- **The replant cost is double-charged** - prevention: the old stand is retired first and the receipt reconciles the seed cost; recovery: the journal receipt.
- **Trust risk: chilling hours are read as calendar days** - prevention: cold nights counted and warm nights skipped are shown separately with the 7 °C band; recovery: the explainer and the glossary.

## Emotional experience and pacing

- **Before:** confidence - the crop is in and green.
- **During:** creeping doubt as the bank stalls through a mild stretch, then a decisive moment when the player chooses.
- **After:** resolve - either "I cut my losses and it was right" or "I gambled on a cold snap and it paid" - both honest.
- **Peak and ending:** the peak is the choice to switch or wait; the ending is the harvest line. Remove the feeling of a trap: the player must always have seen the bank and the verbs.

## Juice and feedback moments

- **Chilling hours tick up** (level 1): the bank meter advances on a cold night and the count updates; reduced motion: final count; sound: none.
- **Warm days skipped** (level 1): a small struck-through day marker with "too warm to count"; reduced motion: static; sound: none.
- **Stage unlocks** (level 3, milestone): the locked badge breaks into the reached badge and the heading line lights on the ladder; reduced motion: static swap; sound: one soft thaw tone, opt-in.
- **Recovery confirm** (level 2): the old stand's card folds into the new stand's and the cost line settles; reduced motion: both cards appear settled; sound: none.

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
- [ ] Warm days are visibly skipped and explained as not counting fully toward chilling.
- [ ] A locked jointing or heading stage names the chilling gate and the hours remaining.
- [ ] The chilling projection is shown as an estimate with a range, or as unavailable when the forecast does not cover it.
- [ ] The winter-survival haircut appears in the harvest preview and the final result.
- [ ] No raw field or crop id appears; the field and seed are pickers with cost and window beside them.
- [ ] The recovery review shows the seed cost, days left and the expected outcome as a range before the commitment.
- [ ] A locked stage names the chilling gate and the hours remaining, and warm skipped days are struck through with a reason.
- [ ] The harvest preview shows the winter-survival haircut as its own line, and the projection shows a range or an honest unavailable state.
- [ ] A test names the warm-day skip and asserts the chilling count does not rise.

## Core dependencies (out of scope)

- Chilling accrual from weather, the crop's chilling requirement and the vernalization gate are engine computation (`phenology.ts`, `crop-zones.ts`); the UI displays them and never recomputes them.
- Whether the requirement actually blocks jointing and heading, and whether the winter-survival haircut reaches yield and grade, are engine behavior; the UI reports the settled outcome.
- The cold band definition and the per-cell temperature are engine and weather data; the UI shows what counted and what did not.
- Replant and switch costs, seed availability and settlement are engine systems; the UI shows what they settle.
