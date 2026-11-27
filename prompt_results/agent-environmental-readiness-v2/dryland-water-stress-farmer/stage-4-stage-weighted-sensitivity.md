# Stage 4 — Stage-weighted sensitivity

**Verdict: Functional stage weighting, with an `overall` fallback for unmapped stages.** The Ky table is real, keyed by crop group and phenological stage, and is applied through the ET-deficit relation rather than a flat drought penalty.

## Design intent

`lat.md/crops.md#Yield and harvest` says stress is priced through stage-specific ET deficits rather than a single scalar; the persona expects a dry spell at a critical stage to hurt more than one at a tolerant stage.

## Traced caller chain

`waterStressCropIdFor(cropId)` (`yield.ts:215-237`) → `waterStressStageFor(wsCrop, stage)` (`:240-276`) → `etWaterQualityFactor` (`agronomy.ts:151-167`) → `kyForCropStage(cropId, stage)` (`yield.ts:279-290`) → `etDeficitYieldFactor` (`:293-309`).

## What works (source-verified)

- `WATER_STRESS_KY` publishes calibrated bands, e.g. corn `VT_R1: 1.5` vs `V6_V12: 0.4`, soybean `R3_R5: 1.1` vs `R1_R2: 0.5`, small grain `boot_anthesis: 1.3`, sorghum `overall: 0.65` as a deliberate shallow hedge (`yield.ts:190-210`).
- Mapping from machine stage to Ky stage is explicit for corn, soybean, small grain, potato, dry bean, flowers and sorghum (`yield.ts:240-276`) and the selected stage is published as `waterStressKyStage` telemetry (`agronomy.ts:1444-1479`).
- `waterStressFactor` is a bounded advisory legacy calculator (`yield.ts:89-94`), correctly documented in `lat.md/crops.md#Yield and harvest` as having no production caller; the live path is ET/Ky.

## What is broken / missing for an AI agent (source-verified)

- For an unmapped crop/stage, `waterStressStageFor` returns `undefined` and `kyForCropStage` silently uses the crop's `overall` band (`yield.ts:288-289`). A corn `planted` stage therefore gets Ky 1.3, not the sensitive flowering 1.5; the agent cannot tell from `waterStressKyStage` (which prints `'overall'`, `agronomy.ts:1477`) whether that is intentional.
- No crop in the shipped base run reaches flowering under a drought event on seed `"1"` `[runtime-probed]`, so stage differentiation is unexercised in the example year.
- Ky values are provisional calibrated points; `lat.md/validity#Calibration and performance` requires named bands, which exist for the table, but no per-lens calibration band ties the realized ET ratio to a stress outcome.

## How to fix

Publish `waterStressKy` numerically alongside `waterStressKyStage`, and log when `overall` is a fallback versus a published single-band crop. Add a seeded flowering-vs-vegetative drought counterfactual that asserts the higher Ky produces a lower realized yield, with a named calibration band.
