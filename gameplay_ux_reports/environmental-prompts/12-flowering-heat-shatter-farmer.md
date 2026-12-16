# Flowering heat and harvest shatter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine knows an anthesis estimate, hot flowering days and a shatter loss, and one high-severity alert reaches the journal, but there is no flowering watch, no two-loss breakdown and no harvest reconciliation.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/12-flowering-heat-shatter-farmer.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The anthesis estimate is shown as a range labeled as an estimate, never as a single… | gap holds | gap: predictedFloweringDay is published but unread, and even the engine value is a single day - there is no anthesis range or "(estimated)" label anywhere; the projection is a fixed daily-GDD estimate with no weather input (H-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| Heat at flowering and late-dryness shatter appear as separate losses with separate… | gap holds | gap: one alert says "heat/shatter yield loss applies" and the two are never separated into their own cards with distinct causes and remedies; a single 32.1 C flowering day kills corn and small grain at the same threshold the graded loss uses (H-1), the heat alert needs 2 hot days so it fires after the stand is dead (H-2), and shatter is priced only as a harvest-delay penalty (H-5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest summary attributes each loss to its event and reconciles against final… | gap holds | gap: the harvest summary is a lot table plus alert text - it never says which bushels the heat took and which the shatter took; the harvest explain publishes a shatter-loss limiter but the desk reads only moisture, and heat at flowering is not a limiter at all (stage 6) [assertion: Error: expect(locator).toBeVisible() failed] |
| Irrigation and harvest priority show cost and expected effect before confirmation | gap holds | gap: the irrigation wizard previews volume, energy and cost but no heat-exposure effect, and the harvest action has no shatter-saved versus unfilled-grain trade-off; the only anthesis projection is fixed-rate, so neither effect can be estimated (H-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forecast heat is presented with uncertainty, and an unavailable stage projection shows… | gap holds | gap: the 7-day outlook is generic, not aligned to anthesis, and has no heat band per day; no stage projection exists to be unavailable; the declared heat extreme (35 C x 5) is aspirational while the live dome triggers at 32 C x 1 (H-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the flowering card, harvest summary or… | gap holds | gap: the Crop desk identifies the field by its raw engine id F-001, and there is no flowering card to name it differently [assertion: Error: the tool name "get_nutrient_status" must not appear] |
| Anthesis is a labelled range, temperatures °C, losses percent and bushels, and every… | gap holds | gap: there is no anthesis range, no heat or shatter loss in percent or bushels, and no estimate styling to distinguish from settled values; the one projected date is a fixed-rate estimate (H-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| Irrigation and harvest priority show cost and expected effect before Confirm, and each… | gap holds | gap: no irrigation or harvest-priority action previews a cost beside a heat or shatter effect, and neither has a receipt for it; irrigation is suggested by the heat alert without regard to water rights (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled action states its reason, and Escape closes each dialog back to the card | gap holds | gap: the irrigate and harvest dialogs carry no disabled-with-reason state tied to the flowering card, and there is no flowering card to return to; the heat alert can suggest irrigation when no water right exists (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a hot day at flowering posts grain-set loss and late… | gap holds | gap: no heat-at-flowering or shatter loss is posted anywhere, and the harvest summary has no per-event attribution; one hot day kills rather than posting the graded grain-set loss (H-1), and shatter only bites when harvest is delayed (H-5) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- The predicted anthesis date from GDD, shown as a range labelled an estimate, with the heat and dryness outlook beside it.
- A planting-date steer whose preview shows whether anthesis lands in or out of a hot window, with honest uncertainty.
- Heat at flowering and late-dryness shatter kept as two separate losses with different causes, remedies and receipts.
- Actions while it matters: irrigate if possible, prioritize harvest, or accept a reduced stand - each with its cost shown.
- Harvest and sale-ticket reconciliation attributing what grain set survived and what shattered, so the lesson survives to next year.
- No counterfactual claimed when the engine cannot produce one.
- A Flowering watch card, an anthesis marker on the stage ladder, heat and shatter alert cards, a planting preview with the anthesis date, and a harvest summary with one line per loss.
- Irrigate and harvest-priority receipts pairing cost with expected effect, a shatter meter that appears only when the crop dries, and a disabled action that states its reason.
- Anthesis in a labelled range, temperatures in °C, losses in percent and bushels, estimates distinct from settled values, and a 360 px layout with 44 px buttons.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flowering watch card with anthesis range, heat strip, dryness, shatter | partial | partial | no | The journal alert is the only echo (`observe-alerts.ts:1347-1359`); `observe-views.ts:3877-3882` publishes the day and hot-day count, unread in the UI |
| Anthesis marker on the stage ladder | no | no | no | `growth-stage.ts:1-85` maps a stage string to a bar; there is no ladder or projected-date marker |
| Planting preview showing the anthesis shift | no | no | no | `season-plan.ts:67-237` has windows, the soil-temperature gate and rotation, no stage projection |
| Heat alert card with grain-set loss and two options | partial | partial | no | The alert names hot days and the projected day (`observe-alerts.ts:1347-1359`); no percent, bushels or option pair |
| Irrigate at flowering with cost and effect | partial | partial | no | The generic irrigation wizard previews volume, energy and cost (`irrigation-pass-wizard.tsx:320-419`); no heat-exposure effect |
| Prioritize harvest with shatter saved versus unfilled grain | partial | partial | no | The harvest action exists (`action-catalog.ts:260-268`); no trade-off preview |
| Harvest summary with two attributed losses | partial | partial | partial | `crop-desk.tsx:1426-1505` lists lots by grade and moisture; `crop-desk.tsx:2148-2182` repeats alert text; no loss lines |
| Sale ticket at the settled grade | yes | yes | partial | `grain-sale-wizard.tsx:119-165`; `sale-estimate.ts:30-130` |
| Honest uncertainty and unavailable states | partial | partial | no | Anthesis is a single day in the projection; the alert's advisory data is dropped by `AlertRow` (`game-ui.tsx:62-134`) |
| Heat versus dryness kept distinct | partial | partial | no | One alert says "heat/shatter yield loss applies" (`observe-alerts.ts:1352`); the two are not separated |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- `predictedFloweringDay` and `floweringHotDays` are published per field (`observe-views.ts:3877-3882`) and no frontend module reads them; only the alert message repeats them (`observe-alerts.ts:1347-1359`).
- No anthesis marker or range exists; the stage is a text chip and a coarse growth bar (`growth-stage.ts:20-84`).
- The 7-day outlook is generic (`weather-strip.tsx:165-168`); it is not aligned to anthesis and has no per-day heat band beyond the temperature band.
- The planting preview has no anthesis line at all (`season-plan.ts:67-237`), so a date cannot be judged against the heat window before committing.
- The heat alert gives no grain-set loss in percent or bushels and no irrigate/accept pair (`observe-alerts.ts:1347-1359`).
- The harvest explain publishes a `shatter-loss` limiter with magnitude and source (`observe-views.ts:3188-3192`), but the Crop desk reads only `qualitySplit.moisturePct` (`crop-plan.ts:784-791`); the heat-at-flowering loss is not in the limiter list at all (`observe-views.ts:3167-3341`).
- The irrigation wizard has no flowering-exposure line and the harvest action no shatter-saved versus unfilled-grain preview (`irrigation-pass-wizard.tsx:320-419`; `action-catalog.ts:260-268`).
- There is no shatter meter and no dryness index as a first-class read; harvest readiness shows moisture, safe storage and an estimated drydown date only (`crop-plan.ts:817-889`).
- The harvest summary is a lot table plus an alert-text list (`crop-desk.tsx:1426-1505,2148-2182`); it never says which bushels the heat took and which the shatter took.

## Proposed UX

- Add a **Flowering watch** card to the Crop desk field view with four reads: anthesis `Jun 3 - Jun 7 (estimated)`, a 7-day heat strip with each day's band, the dryness index, and a shatter meter that appears only once the crop dries.
- **Stage ladder with anthesis marker:** the flowering stage highlighted with "estimated" on its date; the range is the accessible name, not a bare dot.
- **Two alert cards, never one:** a Heat at flowering card (the hot day, grain-set loss as percent and bushels, and the two honest options - irrigate or accept and harvest) and a Shatter card (dryness, standing bushels at risk, and a harvest-priority verb with its trade-off).
- **Planting preview:** a small sow -> anthesis -> harvest timeline for the chosen date with the forecast hot window shaded; when the crop is already emerged, the preview says "next season", not "rescued".
- **Irrigation receipt:** "$140 and 40 mm for an estimated 9% less heat exposure", kept beside the accepted estimate until dismissed; if no water right is left the button stays with "no water left - next allocation day 5".
- **Harvest summary:** grain set, heat-attributed loss, shatter-attributed loss, final bushels and grade, each on its own line; the sale ticket then shows the settled grade and dockage.
- **Primary flow:** Office -> Crops -> field -> Flowering watch -> read the anthesis range and heat strip -> "Irrigate this field" or "Harvest this field" -> preview cost and effect -> Confirm -> receipt -> harvest summary.
- **Progressive disclosure:** the ladder and anthesis estimate first; the planting preview early; irrigation and harvest priority at mid game; the two-loss breakdown at harvest.

## Data and server needs

- Publish an anthesis range, not only `predictedFloweringDay` (`observe-views.ts:3880-3882`); the range is an engine uncertainty value and must not be invented in the UI.
- Attribute heat-at-flowering grain-set loss and shatter loss separately at harvest; the shatter limiter already exists (`observe-views.ts:3188-3192`), the heat one does not.
- Expose the per-day heat outlook with its band for the anthesis window; weather days already carry tMax and bands (`protocol.ts:3177-3199`).
- Provide the irrigation heat-exposure reduction estimate and the harvest-priority trade-off numbers from the engine; the UI previews them, never computes them.
- The alert's structured `data` (advisory label, settlement path) is already published (`observe-alerts.ts:1585-1596` for water stress; the heat alert can carry the same shape) - render it rather than dropping it in `AlertRow`.

## Accessibility

- Keyboard path: stage ladder -> flowering card -> irrigate or harvest dialog -> Confirm -> harvest summary.
- Temperature, losses and bushels use units and tabular figures; estimates are visually distinct from settled values.
- Heat and shatter severities use icon plus text, never colour alone, and the heat strip has one text description per day.
- At 360 px the watch card keeps the anthesis range and heat strip in one column, and the two-loss harvest lines stack with no horizontal overflow; irrigate and harvest buttons are 44 px.
- Reduced motion: the grain-set loss count snaps to its value and the heat strip does not animate.

## Player mental model and learnability

- **Prerequisites:** the student knows weather can hurt a crop at different times and that harvest timing matters.
- **Likely misconception:** that heat and dryness are the same problem, or that a later harvest is always a bigger one. The two cards are kept separate and the harvest trade-off is shown as a pair.
- **First success:** reading the anthesis estimate and moving a planting date in the preview to see the hot window slide off the flowering date.
- **Teaching order:** stage and anthesis -> heat at flowering -> grain-set loss -> late dryness -> shatter -> harvest trade-off -> reconciliation.
- **Safe practice:** the preview is free to change; Practice mode lets the player watch a heat event with no cash consequence.

## Usability risks

- **The anthesis date is read as exact** - prevention: always show it as a range with "estimated"; recovery: the stage ladder shows the actual stage when it arrives.
- **Heat loss and shatter loss are conflated** - prevention: separate cards and separate receipt lines at harvest; recovery: the harvest summary attributes each.
- **A planting-date fix is expected to rescue this season** - prevention: the preview says "next season" once the crop has emerged; recovery: this season's cards offer irrigate or harvest.
- **Irrigation is assumed free** - prevention: the dialog shows cost and water charge before confirming; recovery: the ledger receipt.
- **A disabled Irrigate with no visible reason** - prevention: the button stays with "no water left - next allocation day 5"; recovery: the harvest-priority path remains offered.
- **A missing shatter figure read as no risk** - prevention: "shatter estimate unavailable" on the meter; recovery: the harvest summary reports what settled.

## Emotional experience and pacing

- **Before:** focused anticipation - the crop is healthy and the clock is running.
- **During:** a squeeze of tension when the heat outlook turns red across the anthesis estimate, then relief or resolve once the decision is made.
- **After:** fairness - either "I irrigated and it helped" or "I accepted the loss and understood why" - both legible.
- **Peak and ending:** the peak is the hot day landing on or near flowering; the ending is the harvest summary. Remove dread: no flashing red, no implied inevitability.

## Juice and feedback moments

- **Anthesis estimate tightens** (level 1): the date range narrows as GDD accrues and the marker eases to it; reduced motion: final range only; sound: none.
- **Heat day lands at flowering** (level 2): the hot-day chip fills, the grain-set meter drops to its settled value, and one journal line appears; reduced motion: a 150 ms highlight on the meter; sound: one low warm tone, opt-in.
- **Harvest reconciliation** (level 2): the heat and shatter lines on the summary settle one after the other; reduced motion: both appear at once; sound: none.
- **Shatter warning** (level 1): the meter crosses into risk with a text label, not an alarm.

## Open questions

- Is a range on the anthesis date understandable without a stats lesson, or does a single date with an "estimate" label teach better?
- Should the heat alert interrupt the day, or wait for the next planning moment?
- Can a player learn the heat-versus-shatter distinction from the cards alone, or does it need a short guided walkthrough?
- Is there enough settled data for a season recap to compare planting windows honestly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The anthesis estimate is shown as a range labelled as an estimate, never as a single certain date.
- [ ] Heat at flowering and late-dryness shatter appear as separate losses with separate causes and remedies.
- [ ] The harvest summary attributes each loss to its event and reconciles against final bushels and grade.
- [ ] Irrigation and harvest priority show cost and expected effect before confirmation.
- [ ] Forecast heat is presented with uncertainty, and an unavailable stage projection shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears on the flowering card, harvest summary or sale ticket; fields, machines and lots are named.
- [ ] Anthesis is a labelled range, temperatures °C, losses percent and bushels, and every estimate is visually distinct from settled values.
- [ ] Irrigation and harvest priority show cost and expected effect before Confirm, and each ends in a receipt.
- [ ] A disabled action states its reason, and Escape closes each dialog back to the card.
- [ ] A test names the behaviour: a hot day at flowering posts grain-set loss and late dryness posts shatter, each attributed separately at harvest.

## Core dependencies (out of scope)

- Flowering stage identification, the stage-specific heat factor and the shatter curve are engine calibration; the UI displays them and never recomputes them.
- Whether anthesis heat kill is applied to the stand and carried to harvest is engine behaviour; the UI reports the settled result.
- Grain heat thresholds and whether they are reachable on a given seed are engine and calibration questions; the UI must not invent a heat event to make the lesson land.
- Harvest yield and grade settlement remain engine authority; the UI attributes, it does not calculate.
