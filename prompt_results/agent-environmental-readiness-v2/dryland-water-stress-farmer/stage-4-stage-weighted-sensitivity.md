# Stage 4 — Stage-weighted sensitivity

## What the agent needs

The deficit must be converted to yield loss through a stage-weighted Ky factor rather than one flat drought penalty.

## What works

- `WATER_STRESS_KY` (`src/farmbench/engine/yield.ts:190-210`) publishes calibrated per-crop/stage Ky (corn VT_R1 1.5 vs V6_V12 0.4; soybean R3_R5 1.1; small-grain boot_anthesis 1.3; plus sorghum/dry-bean/flower bands). [source-verified]
- `waterStressStageFor` maps machine stage → Ky stage (`yield.ts:240-276`); `etDeficitYieldFactor` applies the canonical `1 − Ky(1 − ETa/ETm)` (`yield.ts:293-309`). [runtime-probed] corn VT_R1 at ETa/ETm=0.5 → 0.25; fallback overall → 0.35. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/validity.md#Validity#Calibration and performance`. [source-verified]

## What is broken or missing

- **W-06 (Medium):** `waterStressStageFor` returns `undefined` for unmapped stages and `kyForCropStage` silently falls back to `overall` (`yield.ts:278-290`) with no flag. [runtime-probed] `waterStressStageFor('corn','planted')` is undefined; fallback Ky 1.3. An agent cannot tell a calibrated stage from a silent fallback. [source-verified]

## How to fix

Publish numeric Ky and an explicit `kyStageFallback` boolean in telemetry/observation, with band tests for mapped and unmapped stages.

## Renewal (current source)

Stage is fully functional: `waterStressKyDiagnostics` (`agronomy.ts:169-180`) publishes numeric `ky` and `kyStageFallback`, surfaced in `observe-views.ts:1956` and `observability.ts:874`. The former silent fallback (W-06) is resolved; `WATER_STRESS_KY` and `etDeficitYieldFactor` (`yield.ts`) remain the calibrated authority.
