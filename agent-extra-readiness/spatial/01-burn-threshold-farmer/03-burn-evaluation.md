# Stage 3 — Burn evaluation

## Question

Drive `burnFactorsForSoil` with a half-covered, over-rate pass: do per-cell burns fire at the same severity as the scalar path, or get mean-diluted across unworked cells?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) says burn thresholds keep per-cell means from reproducing the legacy whole-field burn bug. `lat.md/spatial-internals.md#Cell nutrient and spray health` (line 45) says realism applications are resolved per cell with thresholds that keep cell-level means from breaking legacy whole-field behavior. `lat.md/engine-support.md#Zone commits and spatial health` (line 57) says spatial nutrient and spray health commit work into state.

## What works

- The legacy scalar path genuinely calls the documented function: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake:257-279` calls `burnFactorsForSoil` and multiplies its three burn factors into `nutrientQuality`, which feeds quality/yield. The half-burn math is correct there: at 3× total N the scalar burn is `max(0.3, 1-(3-1.4)*0.25) = 0.6` (confirmed by `tests/unit/engine/spatial-nutrients-spray-health.test.ts:104-131`).
- Per-cell application helpers apply full rate to targeted zones only (`applyFertilizerToZones:488-541`, `applySprayToZones:768-878`); a covered zone keeps its full N gain and an untouched zone keeps its soil.

## What is broken or missing for an AI agent

- **The live grid does not use `burnFactorsForSoil`.** It uses `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:132-175`, called at `src/farmbench/engine/spatial/grid-tick.ts:463`. The kernel hard-codes N burn at `ratio > 2.5`, floor `0.3`, slope `0.2`, and P/K at `> 10`, `0.7`, `0.05`. Probe `[evidence/probe-thresholds.json](evidence/probe-thresholds.json)`:

  | N / total N | legacy `burnFactorsForSoil` | live grid `nutrientCellTick` |
  |---|---|---|
  | 1.4 | 1.00 | 1.00 |
  | 1.6 | 0.95 | **1.00** |
  | 2.0 | 0.85 | **1.00** |
  | 2.5 | 0.725 | **1.00** |
  | 3.0 | 0.60 | **0.90** |
  | 5.0 | 0.30 (floor) | **0.50** |

  A half-field pass at 1.6–2.5× total N burns in the scalar path and produces **no burn at all** in the grid path. This is a direct violation of "match legacy scalars".
- **The documented per-cell bridge is dead.** `applyCropNutrientUptakeToCell:304-420` (the helper whose 3× burn the test asserts) and `qDayForCell:1113-1139` have no production caller (see [stage 5](05-live-callers.md)); the grid uses `closeDayCell` from `kernels.ts` instead.
- **Spray damage is numerically consistent but structurally dead in the grid.** `sprayDamageForDeposit` (legacy, live at `crop-operations.ts:713`) and `kernels.ts#sprayDepositCell:200-206` both return `0.2` damage at 2× label in the probe, but `sprayDepositCell` has no caller and `closeNightChunks` debits physical quality only for hail (`grid-tick.ts:502`).

## Fix

1. Replace the hard-coded numbers in `nutrientCellTick` (`kernels.ts:151-165`) and `sprayDepositCell` (`:205`) with imports from `spatial-nutrients-spray-health.ts` (`N_BURN_RATIO_TRIGGER`, `N_BURN_SLOPE`, `PK_BURN_FLOOR`, `SPRAY_…`), so the live grid evaluates the same curve as `burnFactorsForSoil`.
2. Route the grid's per-cell nutrient quality through `burnFactorsForSoil`/`applyCropNutrientUptakeToCell` by passing cell soil + full demand, removing the duplicate kernel math.
3. Add a seeded regression test that drives a work-order fertilize pass at 2× total N and asserts the grid cell burn factor equals the legacy scalar burn factor within 1e-6.

## Evidence citations

`src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:126-175` / `#sprayDepositCell:195-207`; `src/farmbench/engine/spatial/grid-tick.ts:463,502`; `src/farmbench/engine/crop-nutrients.ts:257-279`; `src/farmbench/engine/crop-operations.ts:713`; `--seed 1` probe fields `burnDivergence`, `spray`.
