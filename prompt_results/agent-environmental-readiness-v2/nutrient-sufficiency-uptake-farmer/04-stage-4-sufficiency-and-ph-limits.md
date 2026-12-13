# Stage 4 - Sufficiency and pH limits on growth

Do suboptimal pools or pH really reduce growth and yield?

**Status: works.** Both channels multiply the daily quality product that harvest
settlement reads.

## Source trace

1. Nutrient quality: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`
   returns `min(N, P, K sufficiency) x burn factors x fruit-set factor`.
   `nutrientSufficiency` is `min(1, actual/potential)` and returns 1 at zero demand
   (`src/farmbench/engine/soil.ts#nutrientSufficiency`).
2. pH quality: `src/farmbench/engine/soil.ts#phQualityFactor` is 1 inside pH 6-7 and
   falls linearly to a 0.7 floor at pH 5 or 8.
3. Fold into the stand: `src/farmbench/engine/agronomy.ts` passes
   `cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` as the
   `nutrientQuality` channel of `advanceFieldCrop`.
4. Persistence: `src/farmbench/engine/phenology.ts#dailyQualityProduct` folds each
   day's channels (water, nutrient, thermal, pest, physical, management) into a
   geometric product on the stand; harvest uses `yieldPotentialPerAcre x
   cumulativeQuality` (`lat.md/crops.md#Yield and harvest`).
5. pH correction: `applyLime` moves pH toward 6.8; `soil-grading.ts#limeStaleStatus`
   ages the correction; `soil-grading.ts#soilClassYieldMultiplier` stays separate so
   liming cannot lift a soil-class ceiling.

## What works

- A nutrient or pH shortfall is not averaged away: one low channel drags the
  geometric product, exactly as documented.
- The burn path (`spatial-nutrients-spray-health.ts#burnFactorsForSoil`) penalizes
  over-application, so more fertilizer is not always better.
- pH is applied at the same tick as nutrient quality, so a limed field recovers
  through the same settlement path.

## Gaps

- `get_nutrient_status` reports the sufficiency band from cumulative uptake versus
  full-season potential (N-3), so the same read that proves the mechanism is
  pessimistic early. The mechanism is correct; the readout is not.
- The spatial cell path uses `nutrientSufficiency` for N rather than
  `nitrogenStressFactor`, skips the corn VT fruit-set gate
  (`crop-nutrients.ts#nitrogenFruitSetFactor`) and calls fixation without the soil-N
  suppression (N-4). The magnitudes are close, but the comment in
  `spatial-nutrients-spray-health.ts` claiming "same arithmetic" is not exact.

## Verdict

Sufficiency and pH genuinely gate growth and yield. Reconcile the cell and field
paths (N-4) and fix the sufficiency readout (N-3).
