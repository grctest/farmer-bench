# Stage 2 — Product-to-nutrient conversion

Do fertilizer products convert into real nutrient units added to the soil?

## What is supposed to happen

`lat.md/crops.md` → "Nutrients and fertilizer" and
`lat.md/nutrient-herd-detail.md` → "Timing and retention": a product rate is
validated, converted to elemental N/P/K, adjusted for retention (fall, split,
urea incorporation), and applied to the soil pool. Unknown product ids must be
rejected at the tool boundary.

## What the code does

- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` maps
  `fertilizer-n|p2o5|k2o` to elemental nutrients using
  `poundsPerAcreToKilogramsPerHectare`, `p2o5KgHaToElementalPKgHa`,
  `k2oKgHaToElementalKKgHa`, applied over `treatedAreaFraction` and scaled by
  `nitrogenRetentionFactor`.
- `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` multiplies
  persisted retention × split efficacy × urea-incorporation efficacy, each
  validated to `[0,1]`.
- The live completion path is `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`:
  at lines 505-529 it recomputes split and incorporation efficacy, reads the
  persisted `effectData.nitrogenRetentionFactor`, then
  `applyNutrients(field.soil, baseApplication)` mutates the pool.
- Synthetic N also acidifies soil through `src/farmbench/engine/soil.ts#acidificationPhDelta`
  (crop-operations.ts:531-545, floor pH 4.5).

## What works

- Conversion is validated before the pool is touched; `isFertilizerProductId`
  narrows the id so a caller cannot invent an analysis.
- The retention chain is real in the scalar path: fall/warm-soil and
  unincorporated-urea penalties reduce the applied units instead of being
  cosmetic.

## Gaps for an AI agent

- **Spatial path drops retention.** `src/farmbench/engine/spatial-nutrients-spray-health.ts`
  line 519 calls `fertilizerNutrientApplication(productId, rateLbPerAcre, 1)`
  with no retention argument, so zoned/grid application always gets full
  retention even in fall or unincorporated urea. Scalar and spatial paths
  disagree (finding N-02).
- P/K products get no timing adjustment at all (documented as intentional in
  `lat.md/nutrient-herd-detail.md`), so the agent cannot be penalised for a
  badly-timed P application even though N is.

## Fix direction

- Thread `nitrogenRetentionForApplication(...)` into the spatial call site, or
  route spatial application through the same completion handler.
