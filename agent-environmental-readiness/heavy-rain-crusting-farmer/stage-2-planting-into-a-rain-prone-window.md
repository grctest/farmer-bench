# Stage 2 — Planting into a rain-prone window

The agent must be able to plant a work order that binds a machine and an operator, price seedbed/establishment setup, and respect a soil-temperature gate for a rain-exposed window. The work-order and establishment path is real and settles; the specific calibrated soil-temperature gate the design promises is dead code, and the live gate only warns.

## What works

- `plant_field` is registered in the `field_work` domain (`src/farmbench/tools/registry/field-work.ts:141-171`) and delegates to `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:63`). Its description states that `machine_id` **and** `operator` are required to activate; otherwise the order stays `proposed` and the scheduler never runs it. [[lat.md/tool-catalog#Field and animals]]
- Activation is real: `maybeActivateCropWorkOrder(args, context, proposed, { requireRunnable: true })` at `registry-work-order-planting.ts:755-757` (and `:1056` for the zoned path), using `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`. Proposed/queued orders surface `workOrderId`, `workOrderStatus`, and `enablingTool: 'activate_work_order'` in the result and as an observation alert (`observe.ts:900-910`). [[lat.md/tool-domains#Work-order tools]]
- The earlier "charged but never run" defect is closed: seed inventory is consumed only after activation returns `OK`/`QUEUED` (`registry-work-order-planting.ts:758-777`), with the expense posted at `:803-808`.
- Establishment factors are wired into the stand: `yieldPotential` at settlement multiplies `plantingDateYieldFactor` (calendar window), `finalPlantingCoverage` void-coverage factor, `plantingSeedbedFactor` (planter depth, `populationYieldFactor`, executed down-force), plate-meter setup, mulch/tillage bonuses, and seed-lot germination (`crop-completion.ts:486-596`; `crop-interventions.ts#plantingSeedbedFactor:45-78`). [[lat.md/crops#Planting timing and weather losses]] [[lat.md/crop-operations#Interventions]]
- A cold seedbed is not entirely cosmetic in the standard path: `predictedSeedQuality = germinationFactor(soilTempC, minTempC − coldTolerance*4, 1)` is computed at order time (`registry-work-order-planting.ts:609-613`) and reported as `settlementRisk.reason = 'cold_seedbed'` (`:850-859`); settlement recomputes `germinationBase` from the field soil temperature using the legacy slope gate (`crop-completion.ts:516-538`).

## What is broken or missing for an AI agent

- **`calibratedPlantingSoilTempGate` is dead (F-01/F-05).** `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate:330-342` and `CALIBRATED_PLANTING_WINDOWS:270-297` have no production callers; only `tests/unit/engine/calibrated-agronomy.test.ts:14,19` imports them. The standard field path never calls any blocking soil-temperature gate.
- **The live legacy gate is warn-only.** `registry-work-order-planting.ts:600-608` pushes `cold_seedbed:<T>C` into `warnings` and "never blocks" by explicit comment; `soilTemperatureGate` (`timing-curves.ts:177-189`) is called only in the zoned/realism path (`crop-zones.ts:305`) and even there produces a warning, not a refusal. An agent can plant corn into 6 °C soil exactly as the docs say it should not.
- **Wet seedbed penalties are unreachable (F-04).** `downForceEstablishmentFactor` only applies its saturated-soil debit when `saturation > 0.85` or `< 0.4` (`crop-interventions.ts:92-94`), but `soil.saturation` is a texture constant of 0.415–0.51. A rain-soaked seedbed therefore cannot degrade establishment through this route.
- **`populationFactor` cannot express a thinned stand.** It is capped at 1 and derived as `seedUnits / (seedRate.quantity * acres)` at order time (`registry-work-order-planting.ts:310`; validated against the same formula at `crop-completion.ts:463-469`). It is a *seeding rate* ratio, not emerged plants per acre; no later weather event mutates it. [[lat.md/state-model#Active domains]]
- No tool ties the forecast to a planting decision: `get_weather_forecast` exists ([[lat.md/weather#Forecasts]]) but no helper converts a forecasted ≥25 mm/48 h window into a "delay planting / crust risk" warning.

## How to fix

- Call `calibratedPlantingSoilTempGate` (with `calibratedPlantingCropForCrop`) in `createPlantingWorkOrder` for corn/soybean/spring-grain, returning a domain rejection with `enablingTool` and a documented `finalPlantingOverride`-style override, or at minimum promote the existing `cold_seedbed` warning into a first-class alert.
- Replace static `soil.saturation` thresholds in `downForceEstablishmentFactor` and the roll path with dynamic water-filled pore space (`waterMm / (saturation*1000)`), so a rain-prone seedbed actually changes establishment.
- Add an emergence-tracking field to `CropStandState` and let `populationFactor` be reduced by post-planting loss; surface forecasted crust risk at planting time through `settlementRisk`/alerts.

## Evidence

Source-verified: `field-work.ts:141-171`; `registry-work-order-planting.ts:63,310,600-613,755-777,803-808,850-859`; `registry-work-orders.ts#maybeActivateCropWorkOrder`; `crop-completion.ts:463-469,486-596,516-538`; `crop-interventions.ts:45-96`; `crop-zones.ts:305`; `timing-curves.ts:177-189,270-342`; `soil.ts:88-130`. No dispatcher probe (environment EIO), see folder README.
