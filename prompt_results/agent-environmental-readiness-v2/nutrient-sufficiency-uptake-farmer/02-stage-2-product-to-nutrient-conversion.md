# Stage 2 - Product-to-nutrient conversion

Do fertilizer products convert into real nutrient units added to the soil?

**Status: works for the whole-field path; partially verified for the zoned path.**

## Source trace

1. Catalog products: `src/farmbench/catalog/data/products/fertilizer.json` defines
   `fertilizer-n` (N basis), `fertilizer-p2o5` (P2O5 basis) and `fertilizer-k2o`
   (K2O basis), all priced per lb.
2. Action: `fertilise_field` in `src/farmbench/tools/registry/field-work.ts` ->
   `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`.
   The tool refuses a product that is not category `fertilizer`, not priced per lb, or
   not one of the three nutrient-basis ids (`isFertilizerProductId`), refuses an
   expired lot, a rate above the crop/product maximum, a top-dress past the stage
   cut-off, and a non-positive rate. It also records spreader uniformity and
   mixing-pad spill outcomes.
3. Conversion: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`
   converts lb/ac to kg/ha (`poundsPerAcreToKilogramsPerHectare`), converts P2O5/K2O
   to elemental P/K (`p2o5KgHaToElementalPKgHa`, `k2oKgHaToElementalKKgHa`), scales by
   the treated-area fraction, and multiplies nitrogen by the retention factor.
4. Settlement: `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`
   consumes inventory, computes retention through
   `#nitrogenRetentionEfficacyForOrder`, applies `applyNutrients` ->
   `src/farmbench/engine/soil.ts#applyNutrientFlux`, and acidifies pH by
   `soil.ts#acidificationPhDelta` for synthetic N. The zoned commit path
   (`src/farmbench/engine/crop-zone-commit.ts`, fertilize branch) computes the same
   retention and calls `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones`.
5. Pool bookkeeping: `applyNutrientFlux` keeps `nitrogenKgHa = nitrate + ammonium`
   (validated by `validateNutrientPools`), adding applied N to both the total and the
   nitrate pool, and drawing uptake/losses from nitrate first then ammonium.

## What works

- Unknown product ids are rejected at the tool boundary, so a caller cannot invent a
  nutrient analysis (`lat.md/crops.md#Nutrients and fertilizer`).
- Conversion is unit-correct: P2O5 and K2O are converted to elemental P/K exactly
  once, and the rate is diluted by the worked-area fraction on a whole-field pass.
- Retention is threaded at completion in both the whole-field path
  (`crop-operations.ts#applyFertilizerWorkOrder`) and the zoned path
  (`crop-zone-commit.ts`), so the older "retention dropped at completion" claim no
  longer holds for those two paths. N-2 in `findings-and-fixes.md` records the
  remaining hole: the urea rain penalty is evaluated with zero rain.

## Gaps

- At completion `nitrogenRetentionEfficacyForOrder` calls
  `ureaIncorporationEfficacy({ ..., rainMmBeforeIncorporation: 0 })`. The
  rain-driven drop to 0.55 (`src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy`)
  can therefore never fire, even when it rained after application and before
  incorporation. `ureaIncorporationEfficacyFromHistory` already exists and takes the
  weather history; it is not called here.
- All applied N (urea, anhydrous, UAN) enters the nitrate pool immediately in
  `applyNutrientFlux`; there is no ammonification or volatilization delay. This is a
  modelling simplification, not a broken wire, and it makes N immediately available
  to uptake and leaching.

## Verdict

The conversion is real and feeds the pool. Fix N-2 so the documented urea penalty is
reachable.
