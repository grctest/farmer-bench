# Stage 4 — Stage-weighted sensitivity

Is the deficit converted to yield loss through a stage-weighted Ky factor rather
than one flat drought penalty?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest": `1 - Y/Ym = Ky * (1 - ETa/ETm)` with a
different Ky per crop and growth stage.

## What the code does

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` publishes per-crop stage bands
  (e.g. corn `{ overall: 1.3, V6_V12: 0.4, VT_R1: 1.5, R2_R5: 0.8 }`).
- `waterStressCropIdFor` maps catalog ids to groups; `waterStressStageFor` maps
  machine stages to Ky stages; `kyForCropStage` falls back to `overall`.
- `src/farmbench/engine/yield.ts#etDeficitYieldFactor(cropId, ETa, ETm, stage)`
  applies `max(0, 1 - Ky * (1 - ETa/ETm))`.
- `src/farmbench/engine/yield.ts#waterStressFactor` is explicitly advisory with
  no production caller (documented at yield.ts:88-99).

## What works

- The Ky table is genuinely stage-weighted and is used by settlement through
  `etWaterQualityFactor` in the agronomy tick.
- The advisory legacy helper is clearly marked and not double-applied.

## Gaps for an AI agent

- **The flat legacy channel can mask the stage weighting.** `waterChannel =
  min(legacyWaterQuality, KyFactor)` (`etWaterQualityFactor`, agronomy.ts:174-180)
  where `legacyWaterQuality = 1 - waterStress(soil)` is a stage-independent
  available-water fraction. When soil is near wilting, the flat channel is
  already 0 and the stage-specific Ky cannot make a dry spell at flowering
  *worse* than at a tolerant stage (finding W-03).
- Unmapped crops get `ky = 0` and `kyStageFallback: true`
  (`waterStressKyDiagnostics`), so for them the Ky factor is 1 and only the flat
  channel applies (W-06).

## Fix direction

- Make the stage-weighted Ky factor the sole water channel, or combine
  multiplicatively (`legacy * kyFactor`) rather than by `min`.
- Extend `WATER_STRESS_KY` (or a documented default Ky) to every catalog crop.
