# Irrigation window, stage weights and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-04-irrigation-window-and-energy.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Irrigate is a Guided chore and pivot/scheduling tools exist, but there is no irrigation planner, stage-weight display, source comparison, energy meter or sensor-confidence surface.

## What the prompt asks for

- Turn irrigation into a readable daily loop: need, window, stage weight, source, cost, outcome.
- Make crop stage legible: flowering needs a pass far more than emergence, and the game says so.
- Show the energy bill per source before commitment and post it once after.
- Warn when the window is closing, the soil is too wet, the pivot is uneven or the sensor advice is uncertain.
- Teach that sensor advice is noisy advice, not truth.
- Provide a planner table, a stage card, a pivot panel, a sensor-advice card and an energy meter.
- Let the player schedule, cancel and vary irrigation by zone.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planner table per field | no | no | no | No planner component; fields are tiles only (`src/_astro/src/game/view-model.ts:72-88`) |
| Crop stage on the field | partial | partial | no | Stage is a field-tile label (`view-model.ts:72-88`); no stage sentence or weight bar |
| Stage weight / irrigation advice | no | no | no | `irrigationWindowAdvice` is computed per field (`src/farmbench/engine/observe-alerts.ts:3003-3009`) but never rendered |
| Soil-water state and ET deficit | no | no | no | Observation carries `soilWaterMm`, `etDemandMm`, `etActualMm`, `etDeficitMm`, `waterStressKy` (`src/farmbench/engine/observe-views.ts:2437-2465`); `TurnContext` projects no field detail |
| Source comparison and cents | no | partial | no | No source selector in `Irrigate` (`src/_astro/src/game/action-catalog.ts:92-100`); generic preview cannot price `water`-domain calls (`src/farmbench/tools/registry.ts:218-230`) |
| Inspect pivot | no | partial | no | `inspect_pivot` (`src/farmbench/tools/registry/field-work.ts:504`) in More tools; result is inbox text |
| Variable irrigation by zone | no | partial | no | `set_variable_irrigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts:252`) in More tools; no zone table |
| Schedule / cancel a pass | no | partial | no | `schedule_irrigation` (`crop-animal-expansion.ts:296`); work orders list in Manual (`PlayScreen.tsx:559-563`); no cancel verb in Guided |
| Sensor confidence | no | no | no | No sensor-advice UI; confidence is not projected |
| Energy meter (kWh, cents by source) | no | no | no | Energy cost is returned in tool data only; no meter or month-to-date total |
| Journal/inbox receipt | partial | partial | partial | Local journal (`src/_astro/src/game/language.ts:132-153`); inbox takes informational results only (`src/_elysia/app/src/sessions/manager.ts:830-880`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No irrigation planner.** `GameScreen` shows a generic "What will you do?" chore grid (`GameScreen.tsx:681-721`); there is no per-field irrigation row, suggested mm, days left in window or `Irrigate` button with context.
- **Stage weight is computed and dropped.** `irrigationWindowAdvice(cropId, stage)` returns a weight (`src/farmbench/tools/registry/water.ts:136-139`), and the field observation embeds it (`observe-alerts.ts:3003-3009`), but the client never reads it.
- **The pass dialog is schema-only.** It shows a field select, an mm number input, machine and operator text fields and a generic preview (`action-dialog.tsx:73-131`). There is no stage marker on the slider, soil-water after, or binding-limit line.
- **Pivot and zones are buried.** `inspect_pivot` and `set_variable_irrigation` are specialist tools in More tools, with no pivot gauge, uniformity grade or zone table.
- **No energy feedback.** The dialog does not show kWh or cents; the journal only echoes the tool message. There is no daily or month-to-date energy meter.
- **No sensor-confidence language.** Advice is presented nowhere, so the "advice can be wrong" lesson cannot land.
- **Scheduling has no UI loop.** `schedule_irrigation` creates a work order but Guided Farm shows no queue of irrigation orders and offers no cancel.

## Proposed UX

- **Irrigation planner card** in Guided Farm (below the farm map):
  - A header strip: today's date, `Energy today: 84 kWh · 1,008¢`, and `2 fields need water`.
  - One row per field: crop and stage badge (`Corn · Flowering`), a stage-weight badge (`High x1.0` with a tooltip), a soil-water bar with wilting/field-capacity/saturation markers, `Window closes in 3 days`, suggested mm, source, estimated cents, and `Irrigate`.
  - Rows sort by stage weight x water deficit, and the top row is labelled `Best value today`.
- **Stage card** in the field drawer: crop, days in stage, one sentence (`Flowering - water now protects the most yield`) and the weight bar.
- **Irrigation dialog:** mm slider with a tick at the stage-suggested amount, source comparison (`Well` / `River`: reliability, tariff, deliverable mm, cents), and a preview block: mm, litres, kWh, cents, stage weight, soil water after and the binding limit. The confirm button repeats the cents.
- **Pivot panel** (field drawer > Equipment): uniformity gauge with a word grade (`Good 91%`), clog risk, last inspection, and `Service pivot` / `Inspect`.
- **Sensor-advice card:** `Recommendation: 12 mm` with a confidence chip (`High`, `Medium`, `Low`) and `Advice can be wrong - walk the field before a large pass`.
- **Zone table** for variable irrigation: `Zone | Acres | Factor | mm | Litres`, with the capped total.
- **Primary flow:** (1) the planner shows a high-weight thirsty field; (2) the player opens it and sees the stage sentence; (3) the dialog previews cost and soil water after; (4) confirm; (5) the planner row updates and the energy meter rises; (6) tomorrow the window countdown shrinks.

## Data and server needs

- Project per-field `waterBudget` and crop water detail into `TurnContext.fields`: `soilWaterMm`, `fieldCapacityMm`, `wiltingPointMm`, `waterFilledPoreSpace`, `etDemandMm`, `etActualMm`, `etDeficitMm`, `waterStressKy`, `irrigationWindowAdvice` (weight, label), `pivotUniformityPct`, `trafficable` and `lastIrrigationDay`.
- Project `water.sources` (catalog tariff, reliability, deliverable LPM) and drought severity so the source comparison is honest.
- Expose a typed `irrigation` preview for `irrigate_field`: mm, litres, kWh, cents, stage weight, soil water after and binding limit.
- Add `pivot` state (uniformity, clogged nozzles, under-watered share, last inspection) to the field or machine projection from `inspect_pivot`.
- Surface sensor confidence as a bounded field on the advice object.
- Create a cancel path for scheduled irrigation orders (`cancel_work_order` / plan queue) and show irrigation work orders in Guided Farm.

## Accessibility

- Keyboard path through the planner rows, dialog, slider and confirm; row focus is visible.
- Stage weight and confidence use text labels plus bars, never colour alone.
- Every value carries a unit (`mm`, `L`, `kWh`, `¢`); the planner has a text summary above the table.
- Reduced motion: numbers update instantly; no sprinkler animation.
- Tooltips explain `stage weight`, `kWh`, `uniformity` and `wilting point`.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can irrigate the most valuable field on the right day without reading JSON or a tool name.
- [ ] The crop stage and its importance are visible before the pass.
- [ ] Energy cost in cents is shown before every pass and posted once after.
- [ ] The source comparison updates when the drought changes.
- [ ] Low pivot uniformity is visible and costs yield.
- [ ] Sensor advice is labelled with confidence and never presented as truth.
- [ ] A failed pass explains the bound limit and the next action.
- [ ] A refused pass changes nothing.

## Core dependencies (out of scope)

- Stage weights, crop coefficients, ET demand and yield response are engine calibration.
- Source flow, reliability, drought cut and tariffs are catalog and weather-engine values.
- Pivot uniformity math and variable-irrigation factors are engine rules.
- Sensor noise and advice generation are engine behaviour; the UI only shows confidence.
