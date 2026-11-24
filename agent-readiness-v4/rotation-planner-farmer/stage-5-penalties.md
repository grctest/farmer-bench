# Stage 5 — Penalties (rotation planner, v4)

The quality penalty is live; the yield ceiling and zone-history penalty are not.

**Works.** Pathogen/weed factors from `src/farmbench/engine/field-history.ts:338` feed `refinedRotationQualityFactor` in `agronomy.ts:1002` (F-10).

**Still broken (F-05/F-06).** `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:223`, constants at `:216-222`) still has no caller in harvest settlement; `crop-completion.ts` uses `yieldPotential → biologicalYield → harvestedYield` only. `zonedRotationPenaltyFactor` (`field-history.ts:339`) reads `field.zoneHistories`, but gameplay never writes that seam (only the type at `state/field-state.ts:97`, invariants and helpers), and `rotationPenaltyForZone` is not called during `advanceAllZones`. Zone harvests update `zone.priorCropHistory` instead, so zone-aware penalties never reach quality. Source-verified, runtime not re-probed.
