# Irrigation window, stage weights and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-04-irrigation-window-and-energy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pass wizard already shows the stage window, a pivot uniformity gauge and an estimated kWh/cents preview, and the Water desk posts today's energy, but there is no daily planner table, no stage-weight badge on fields, no days-left window warning, no month-to-date energy and no sensor-confidence advice surface.

## What the prompt asks for

- A readable daily loop: need, window, stage weight, source, cost, outcome.
- Crop stage made legible: a flowering field needs a pass far more than an emerged one, and the game says so.
- The energy bill per source before commitment, posted once after.
- Warnings when the window is closing, the soil is too wet, the pivot is uneven, or sensor advice is uncertain.
- Advice framed as advice: sensors are noisy and can be wrong, so check the field.
- Guided: an Irrigation card, a daily planner strip, field water chips, suggestion cards, journal and inbox.
- Manual: the Water and Crops tools, with a field detail panel for soil water, stage and uniformity.
- AI cockpit: an Irrigation planner job view with each decision, the stage weight and cost it saw, and the result.
- Panels: planner table with stage-weight badges and days left, stage card, irrigation dialog with the stage-suggested marker and soil water after, pivot panel with a service action, sensor advice card with a confidence chip, energy meter with month-to-date.
- Accessibility: keyboard path, text labels beside bars, units, a planner text summary, reduced motion and tooltips for "stage weight", "kWh" and "uniformity".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Daily planner table per field | no | no | no | Closest is the wizard field list (`irrigation-pass-wizard.tsx:376-422`) and the zone-factors table (`water-desk.tsx:1014-1081`) |
| Stage weight shown and explained | partial | partial | no | `stageWindow` builds "In peak water window · stage weight 1.5 · peak: flowering" (`water-plan.ts:293-351`), shown only in the wizard (`irrigation-pass-wizard.tsx:487-510`); weights are engine data (`water-rights.ts:831-905`) |
| Days left in window and closing warning | partial | no | no | `windowDays` is read when a field publishes it (`water-plan.ts:307-316`); no countdown or warning |
| Energy per source before commitment | partial | partial | no | `irrigationEstimate` kWh and cents (`water-plan.ts:250-285`; wizard `301-323`); per-source tariff from records (`irrigation-pass-wizard.tsx:146-149`), no side-by-side source cost |
| Energy posted once and visible today | partial | partial | no | `todayEnergy` sums today's irrigation records (`water-desk.tsx:235-268`, `539-545`); no month-to-date |
| Pivot uniformity panel | partial | partial | no | `water-desk.tsx:830-888` gauge and clog-risk badge; `inspect_pivot` (`field-work.ts:504`); `pivotUniformityFactor` (`water-rights.ts:907-926`) |
| Sensor advice with confidence | partial | partial | no | Sensor confidence card with caveat text (`water-desk.tsx:1083-1141`); `schedule_irrigation` (`crop-animal-expansion.ts:293-340`); no advice card tying them together |
| Soil water and saturation state | partial | partial | no | `zoneFactors` table (`water-desk.tsx:1014-1081`); field hints (`field-desk.tsx:83-87`); engine gates `SOIL_SATURATED`/`BELOW_WILTING_POINT` (`water-rights.ts:643-780`) |
| Variable irrigation zones | no | partial | no | `set_variable_irrigation` (`crop-animal-expansion.ts:252-290`); zones exist in the observation (`observe.ts:3723-3731`) but no editor UI |
| Field water chip on cards/map | no | no | no | `FieldTile` keeps id/label/crop/stage/acres (`view-model.ts:32-38`) |
| Journal/inbox with all numbers | partial | partial | partial | Journal in localStorage (`language.ts:78-152`); inbox `SessionDetail.inbox` (`protocol.ts:1250-1254`) |
| AI irrigation view with stage weight and cost | no | no | partial | `decision-trace.ts:3-18` maps `irrigate_field` to water; raw transcript at `RunDetail.tsx:553` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No planner: the student can only pick a field inside the wizard (`irrigation-pass-wizard.tsx:376-422`), so there is no cross-field view of need, stage, window and cost to prioritise from.
- Stage weight exists as a text note inside one wizard step; no field row or map chip carries the High/Medium/Low badge or the multiplier, so "flowering is worth more" is only readable after selecting the field.
- No window countdown: `windowDays` is displayed as "N day window" (`irrigation-pass-wizard.tsx:500-504`) with no days-left or closing warning.
- Energy is estimated from a farm-wide `kwhPerMl` found in any record (`irrigation-pass-wizard.tsx:86-93`, `149`) and the source tariff, but the well and river are never costed side by side for the same pass.
- Month-to-date energy does not exist; `todayEnergy` only sums records whose `day` matches today (`water-desk.tsx:235-268`).
- Sensor confidence and sensor advice live in separate corners: the desk shows a gauge per sensor (`water-desk.tsx:1083-1141`), while the noisy recommendation is buried inside the `schedule_irrigation` tool result (`crop-animal-expansion.ts:293-340`).
- `SOIL_SATURATED` and `BELOW_WILTING_POINT` are only explained after a refusal; the wizard shows no "soil water after" line.
- Variable irrigation has no zone editor; zones are published (`observe.ts:3723-3731`) but the client never draws them.
- No watering suggestion card: `suggestions.ts:91-93` maps heat to `irrigate`, but nothing names a flowering field or a closing window.

## Proposed UX

- **Irrigation planner (Water desk, Guided):** one row per field - crop and stage, a stage-weight badge (`High`/`Medium`/`Low` with the multiplier in a tooltip), a soil-water bar "34 / 60 mm", days left in the window, suggested mm, recommended source, estimated cents and an `Irrigate` button. Rows sort by stage weight then days left; a text summary sits above the table.
- **Stage card (field detail):** crop, days in stage, one sentence ("Flowering - water now protects the most yield") and the weight bar with its multiplier.
- **Irrigation dialog:** amount slider with a marker at the stage-suggested depth, source comparison (deliverable mm, tariff, cents), and the preview block (mm, litres, kWh, cents, stage weight, soil water after, binding limit).
- **Pivot panel:** uniformity gauge with a word grade, clog risk, last inspection and a `Service pivot` action that explains the under-watered share.
- **Sensor advice card:** the recommendation with a confidence chip (`High`/`Medium`/`Low`) and a "verify in the field" hint; it never presents itself as certainty.
- **Energy meter:** today's kWh and cents by source, with month-to-date, each figure labelled settled or estimate.
- **Field chip:** a droplet plus stage badge on the field card and map tile, linking to the planner row.
- Primary flow: planner row -> dialog -> source -> preview -> confirm -> planner row updates, stress indicator eases, cents post once.

## Data and server needs

- Read `waterBudget.irrigationWindowAdvice` (weight, inPeakWindow, peakStages, stageWeights) published per field (`observe-alerts.ts:3296-3352`; it is an advisory projection, `observe.ts:3529`) and stop re-deriving it from text.
- Read `waterService` (`observe-alerts.ts:3391-3440`) for tariff, reliability, flow and the next rejection reason in the planner row.
- Aggregate `IrrigationEventState` (`water-state.ts:52-61`) for month-to-date kWh and cents in a typed `water` desk block (`protocol.ts:931-962`); records already reach the client but are summed only for today.
- Publish sensor advice as a read: a `sensorAdvice` field per field (mm, confidence, last read) rather than only inside the `schedule_irrigation` mutation result.
- Type `TurnContext.fields` (`protocol.ts:1199`).
- Extend irrigation preview details (`protocol.ts:1240-1248`) with remaining right mm, well capacity mm, suggested mm and soil water after (`water-rights.ts:643-780`).
- Keep seed-derived sensor noise out of details (`preview-details.ts:5`, `36` redacts seed keys).

## Accessibility

- Keyboard path through planner rows, dialog and confirm; row focus is visible (`fb-focus`).
- Stage weight and confidence use text labels plus bars, never colour alone.
- Every value carries units and `tabular-nums`; the planner has a text summary above the table.
- Reduced motion: numbers update instantly, no sprinkler animation in the dialog.
- Tooltips or glossary entries for "stage weight", "kWh" and "uniformity"; `glossary.ts` has none of these today.

## Player mental model and learnability

- **Prerequisites:** the student knows fields need water and that a pass costs energy.
- **Likely misconception:** every pass is worth the same. The weight badge must put flowering above emergence and explain the multiplier in words.
- **First success:** irrigate the flowering field on the suggested day and watch its stress indicator ease.
- **Teaching order:** need and stage, the window, source cost, pivot uniformity, then sensor caution.
- **Safe practice:** the first guided pass is a fixed low amount on a medium stage (`irrigation-pass-wizard.tsx:117`).

## Usability risks

- **Watering a saturated field** - prevention: the soil-water bar and a saturated warning before confirm; recovery: wait or check drainage (`SOIL_SATURATED` sentence).
- **Missing the window** - prevention: the days-left counter and a closing warning; recovery: prioritise the field with the highest stage weight.
- **Trusting sensor advice blindly** - prevention: a confidence chip plus "verify in the field"; recovery: inspect the field before committing.
- **Ignoring low pivot uniformity** - prevention: the grade warns below 85%; recovery: `Service pivot` and the explained under-watered share.
- **Reading an estimate as the bill** - prevention: every estimate carries its `estimate` chip; recovery: the posted cents in the energy meter after settlement.

## Emotional experience and pacing

- **Before:** a calm morning decision.
- **During:** prioritisation under cost - which field deserves water today.
- **After:** satisfaction when stress eases; honesty when the bill is high.
- **Peak and ending:** the flowering pass that protects yield is the peak; the season's energy meter is the ending. Remove paralysis from too many numbers with one summary row.

## Juice and feedback moments

- **Planner row updates** (level 1): rows re-sort by stage weight with the badge; reduced motion: same; sound: none.
- **Pass applied** (level 2): the stress indicator eases, the water bar rises and cents post; reduced motion: instant values; sound: water, opt-in.
- **Window closing** (level 1): the days-left chip turns amber with a reason; reduced motion: same; sound: none.
- **Pivot serviced** (level 2): the uniformity gauge climbs back above 85%; reduced motion: instant; sound: none.

## Open questions

- Do stage weights actually change what students choose, or is the suggestion followed blindly?
- Is a cents figure before commitment enough for the energy decision to feel real?
- Should the planner ever recommend not irrigating?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The crop stage and its importance are visible before the pass.
- [ ] Energy cost in cents is shown before every pass and posted once after.
- [ ] The source comparison updates when the drought changes.
- [ ] Low pivot uniformity is visible and its yield cost explained.
- [ ] Sensor advice is labelled with confidence and never presented as truth.
- [ ] A failed pass explains the binding limit and the next action.
- [ ] A refused pass changes nothing.

## Core dependencies (out of scope)

- Stage weights, crop coefficients, ET demand and yield response are engine calibration (`water-rights.ts:831-905`).
- Source flow, reliability, drought cut and tariffs are catalog and weather-engine values (`catalog/water.ts:66-116`).
- Pivot uniformity maths and variable-irrigation factors are engine rules (`water-rights.ts:907-943`).
- Sensor noise and advice generation are engine behaviour (`crop-animal-expansion.ts:293-340`); the UI only shows confidence.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - No planner: the student can only pick a field inside the wizard (`irrigation-pass-wizard.tsx:376-422`), so there is no cross-field view of need, stage, window and cost to prioritise from. - still open
  - Stage weight exists as a text note inside one wizard step; no field row or map chip carries the High/Medium/Low badge or the multiplier, so "flowering is worth more" is only readable after selecting the field. - still open
  - No window countdown: `windowDays` is displayed as "N day window" (`irrigation-pass-wizard.tsx:500-504`) with no days-left or closing warning. - still open
  - Energy is estimated from a farm-wide `kwhPerMl` found in any record (`irrigation-pass-wizard.tsx:86-93`, `149`) and the source tariff, but the well and river are never costed side by side for the same pass. - still open
  - Month-to-date energy does not exist; `todayEnergy` only sums records whose `day` matches today (`water-desk.tsx:235-268`). - still open
  - Sensor confidence and sensor advice live in separate corners: the desk shows a gauge per sensor (`water-desk.tsx:1083-1141`), while the noisy recommendation is buried inside the `schedule_irrigation` tool result (`crop-animal-expansion.ts:293-340`). - still open
  - `SOIL_SATURATED` and `BELOW_WILTING_POINT` are only explained after a refusal; the wizard shows no "soil water after" line. - still open
  - Variable irrigation has no zone editor; zones are published (`observe.ts:3723-3731`) but the client never draws them. - still open
  - No watering suggestion card: `suggestions.ts:91-93` maps heat to `irrigate`, but nothing names a flowering field or a closing window. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the irrigation wizard now shows a source comparison table with flow, cost and reliability (`irrigation-pass-wizard.tsx:770-810`) but still labels its window as length, not closing day (`:745-748`); no cross-field planner, zone editor or month-to-date energy was found (`water-desk.tsx:299,410`).
