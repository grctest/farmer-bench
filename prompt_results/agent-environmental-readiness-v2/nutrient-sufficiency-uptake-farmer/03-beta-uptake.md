# Stage 3 - Beta-shaped uptake over thermal time

Re-audit, static only. No runtime probe was run.

## What works (source-verified)

- `cropUptakeShapes` returns per-crop, per-nutrient `(alpha, beta)` pairs
  (nutrient-demand.ts:45-123, 405-407) and `nutrientDemandForGddInterval`
  converts them to the normalized beta CDF over the elapsed GDD interval
  (647-676), with `cumulativeBetaUptake` and `betaUptakePeak` as the published
  accumulation and peak helpers (613-682).
- `cropUptakeBaseline` anchors gross seasonal demand and
  `cropPotentialNutrientUptakeKgHa` converts P2O5/K2O to elemental units and
  scales by realized yield (415-434). A missing profile makes
  `applyCropNutrientUptake` throw `TypeError` instead of silently exporting
  zero (crop-nutrients.ts:197-201, 229-233).
- `applyCropNutrientUptake` (crop-nutrients.ts:189-319) computes the interval
  demand, subtracts biological fixation, caps uptake at the real soil pool,
  debits it through `applyNutrientFlux`, and returns Liebig `min` sufficiency,
  burn factors and fruit-set. Its only caller is agronomy's whole-field tick
  (agronomy.ts:1431-1442) with the tick's GDD.

## Gaps for an agent

- **The field path is unreachable in the scored mode.** Zone planting never
  creates `field.cropStand` (crop-zone-commit.ts:780-1004), and
  `applyCropNutrientUptake` requires it (agronomy.ts:1432-1433). All stands in
  the single mode are zone stands. C1.
- **The cell path is flat, not beta-shaped.** Grid demand is
  `seasonTotal / GRID_TICKS_PER_YEAR` per tick (grid-tick.ts:1076-1090) with no
  GDD gate, while `gddTick` is computed separately (1120-1126) and the kernel
  only runs on dirty chunks (1789-1831). M1.
- **Cell mineralization mints N.** `nutrientCellTick` credits
  `nitrogenKgHa + mineralizedN` (kernels.ts:145-148) while the debit is clamped
  at zero (grid-tick.ts:1103-1118). The test-only
  `applyCropNutrientUptakeToCell` still carries the same credit and can throw
  through `applyNutrientFlux` (spatial-nutrients-spray-health.ts:310-420). M7.
- **Zone stands never accrue `soilNutrientUptakeKgHa`.** The only accumulator is
  `advanceFieldCrop` (crop-completion.ts:1917-1925); `advanceAllZones`
  (crop-zones.ts:851-870) has no equivalent, so the zoned harvest settles
  export against an uptake of zero (crop-zone-commit.ts:633-639). H1/C1.
- A zero-GDD tick silently draws nothing on the field path, but the readout
  gives no "uptake paused" reason (L1).

## Verdict

**Implemented correctly in isolation, not the live scored path.** The beta
demand math is sound and pool-capped, but in the default mode it never runs;
what runs instead is a flat per-tick slice on the raster with a phantom
mineralization credit.
