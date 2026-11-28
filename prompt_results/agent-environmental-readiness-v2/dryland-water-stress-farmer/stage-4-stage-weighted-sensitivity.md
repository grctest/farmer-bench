# Stage 4 — Stage-weighted sensitivity

**Verdict: Functional, with a silent fallback.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects a stage-weighted Ky factor rather than one flat drought penalty.

## Traced caller chain

`waterStressStageFor` → `kyForCropStage` (`yield.ts:288`) → `etDeficitYieldFactor` (`:293`) → `etWaterQualityFactor` (`agronomy.ts:149`).

## What works (evidence)

- [source-verified] `WATER_STRESS_KY`/`etDeficitYieldFactor` apply a crop/stage-specific Ky over the ET deficit.
- [source-verified] `waterStressFactor` is documented as advisory in `lat.md/crops.md`.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `waterStressStageFor` returns undefined for unmapped stages and `kyForCropStage` falls back to `overall` (`yield.ts:240-289`) without a flag.

## How to fix

- Publish numeric Ky and an explicit `kyStageFallback` flag; add named band tests for mapped vs unmapped stages.
