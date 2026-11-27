# Stage 4 — Stage-weighted sensitivity

**Functional Ky table, stage-keyed and reachable; the demand side is not stage-weighted.** The persona's defining mechanic (a dry spell at flowering hurts more than at vegetative) is now live in code, but ETm has no stage crop coefficient and there is no moisture-aware sizing lever.

## Design intent

`lat.md/crops.md#Yield and harvest` documents `WATER_STRESS_KY`/`etDeficitYieldFactor` with `1 - Y/Ym = Ky × (1 - ETa/ETm)`; the persona expects a stage-weighted Ky rather than one flat drought penalty.

## What works

- `WATER_STRESS_KY` publishes corn `VT_R1 = 1.5` vs `V6_V12 = 0.4` and `R2_R5 = 0.8`, soybean `R1_R2 = 0.5` vs `R3_R5 = 1.1`, small grain `boot_anthesis = 1.3` (`yield.ts#WATER_STRESS_KY:167-176`).
- `waterStressCropIdFor` and `waterStressStageFor` map live `cropId`/`stage` values onto those bands (`yield.ts:179-228`), including `'flowering' → 'VT_R1'` for corn; `kyForCropStage` falls back to the crop's `overall` value (`:225-232`).
- Both are called on the live settlement path: `agronomy.ts:1150-1154` computes `kyStage`, and `etWaterQualityFactor` applies it at `:126-131`; the selected stage is published as telemetry and in observation (`agronomy.ts:1180-1182`; `observe-views.ts:1298-1303`).
- Legacy `soil.ts#waterStress:565-572` remains the lower bound through `Math.min(legacyWaterQuality, kyFactor)`, so the overlay can only worsen yield.

## What is broken / missing for an AI agent

- ETm (the demand denominator) is `et0/4`/`et0×1.5/4`, independent of crop stage, so the stage sensitivity enters only through the Ky numerator: a 40 % ET deficit at flowering is priced 1.5×, but the flowering stage does not actually demand more water. This is a partial implementation of "stage-weighted crop water demand".
- Stand sizing ignores stored moisture: `populationFactor = min(1, seedUnits / (seedRate.quantity × field.acres))` (`registry-work-order-planting.ts:447-448`) is a seed-rate ratio. A caller override exists (`:1004-1023`) but there is no moisture-derived recommendation or `emergedPlantsPerAcre` sizing input at planting.
- `waterStressFactor` (`yield.ts:89-94`) and its alias `waterStress` (`:152`) are dead except for public-barrel exports, so two similarly named concepts coexist with the live `soil.ts#waterStress`.

## How to fix

Add a stage-specific crop coefficient to the ETm computation (keyed by `waterStressStageFor`) and verify in `dailyQualityProduct` that two stands with equal soil moisture but different stages settle to different bushels. Add a moisture-aware stand-size advisory keyed to `field.soil.waterMm` and field capacity (expressed as a seed-rate ratio so the existing `(0.2,1.5]` invariant holds), with an `enablingTool` in observation. Collapse the dead `waterStressFactor` alias into a single canonical API.

Citations: [[lat.md/crops#Yield and harvest]], [[lat.md/tool-domains#Work-order tools]], [[lat.md/crops#Soil]].
