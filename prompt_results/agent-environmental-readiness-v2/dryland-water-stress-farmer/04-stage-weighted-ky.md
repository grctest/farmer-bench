# 04 — Stage-weighted sensitivity

## Scope

Is the deficit converted to yield loss through a stage-weighted Ky factor rather than one flat drought penalty?

## What works

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` publishes per-crop, per-stage Ky values from the `1 - Y/Ym = Ky × (1 - ETa/ETm)` relation:
  - `corn: { overall: 1.3, V6_V12: 0.4, VT_R1: 1.5, R2_R5: 0.8 }`
  - `soybean: { overall: 0.85, R1_R2: 0.5, R3_R5: 1.1 }`
  - `small_grain: { overall: 1.0, boot_anthesis: 1.3 }`, plus potato, sugar_beet, alfalfa, canola, sunflower, sorghum, dry_bean, pumpkin and cut flowers.
- `waterStressCropIdFor` maps catalog ids (including `corn_early` → `corn`, winter wheat → `small_grain`), `waterStressStageFor` maps the machine stage to the Ky stage (`vegetative` → `V6_V12`, `flowering` → `VT_R1`, `grain_fill` → `R2_R5`), and `kyForCropStage` falls back to `overall`.
- With `ETa/ETm = 0.8`, the pure-function probe gives: corn emergence 0.74 (overall fallback), vegetative 0.92, flowering 0.70, grain_fill 0.84, mature 0.74. The stage weighting is therefore real and observable.
- `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` returns `{ky, kyStageFallback}` for a crop+stage; `etWaterQualityCounterfactual` returns `{rainfedFactor, irrigatedFactor, ky, kyStageFallback}`.
- `lat.md/crops.md#Yield and harvest` documents `WATER_STRESS_KY` / `etDeficitYieldFactor` as the live path and `waterStressFactor` as an advisory legacy calculator with no production caller.

## What is broken or missing

1. **The stage-weighted factor is bypassed for zoned (default) stands.** The Ky path runs only in the whole-field stand block; `qualityForZone` never calls it (see [03-deficit-formation.md](03-deficit-formation.md)). Runtime: a zoned corn stand in `flowering` with soil water at wilting point showed `waterQuality = 1` and no `etDeficitFactor` on the zone stand.
2. **Diagnostics are not projected to the agent.** `waterStressKyDiagnostics` is called in `observe.ts#buildObservation` only for `source.cropStand` (field-level) → `null` on zoned fields; `get_field_status` and `get_observation` zones never carry `etDeficitFactor`, `waterStressKy`, or `waterStressKyStage`.
3. **`emergence` and `mature` fall back to `overall`.** `waterStressStageFor` returns `undefined` for corn on both stages, and `kyForCropStage` then uses `overall` = 1.3. A dry seedbed at emergence is therefore priced at 1.3 (higher than V6_V12's 0.4) and a dry spell during maturity at 1.3 (higher than grain-fill's 0.8). This is not a "stage-weighted sensitive period" — it is a flat fallback with a stage flag, and it can over-penalize the least sensitive stages. The runtime probe's telemetry confirmed `waterStressKyStage: 'overall'` whenever the stage was unmapped.
4. **The irrigation counterfactual is not an irrigation model.** `etWaterQualityCounterfactual.irrigatedFactor` applies `etPotentialMm × 0.85` (a demand discount), not the water actually delivered. `agronomy.ts` selects it when `state.water?.irrigationEvents` contains any event in the current year, independent of whether the soil is wet. In the rainfed seed-1 run `state.water` is undefined so `irrigated` is always false; the counterfactual is never exercised.
5. **The yield-water overlay is offset by the legacy channel.** `etWaterQualityFactor` takes `Math.min(legacyWaterQuality, rainfedFactor)` where `legacyWaterQuality = 1 − waterStress(soil)`. The legacy channel drops linearly to 0 at wilting point, so the Ky-weighted curve rarely drives the result (in the whole-field dry run `waterQuality` was 0 whenever the soil was at WP regardless of stage).

## How to fix

- Wire `etWaterQualityFactor`/`etDeficitYieldFactor` into `qualityForZone` (see 03) and persist zone telemetry.
- Map `emergence` and `mature` to explicit low-Ky entries in `WATER_STRESS_KY` (e.g. corn `emergence: 0.4`, `mature: 0.2`), rather than letting them fall to `overall`.
- Retire the `× 0.85` counterfactual or re-document it as an `irrigatedSupplyFactor`; compute the irrigated counterfactual from an actual soil-water scenario sent through `updateSoilWithFlux`.
- Decide whether the legacy soil-fraction channel should cap the Ky factor; if the Ky relation is canonical, remove the `min()` with `legacyWaterQuality` for crops with a Ky table.
- Add per-stage unit tests for the full map (including emergence/mature) and an integration test that a zoned corn stand exposed at flowering loses more than one at V6_V12.

## Evidence classes

`source-verified` (`yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressStageFor`, `#kyForCropStage`, `agronomy.ts#waterStressKyDiagnostics`), `runtime-probed` (pure-function table; zoned telemetry probe).

