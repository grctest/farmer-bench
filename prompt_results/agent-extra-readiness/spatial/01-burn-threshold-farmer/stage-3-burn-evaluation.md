# Stage 3 — Burn evaluation

Question: drive `burnFactorsForSoil` with a half-covered, over-rate pass; do per-cell burns fire at the same severity as the scalar path, or get mean-diluted across unworked cells?

## What works

- `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts#burnFactorsForSoil`) is pure and identical for both paths:
  - N: `ratio = soilN/totalN`; above 1.4 → `max(0.3, 1-(ratio-1.4)*0.25)`.
  - P: `totalP>0 && soilP>1500 && soilP/totalP>25` → `max(0.7, 1-(ratio-25)*0.05)`; K symmetric.
- The legacy scalar path calls it directly (`crop-nutrients.ts:287`) and multiplies the result into `nutrientQuality` (`crop-nutrients.ts:306-308`).
- The grid path calls it from `nutrientCellTick` (`src/farmbench/engine/spatial/kernels.ts#nutrientCellTick`, lines 153-162) against each cell's own raster N/P/K, then multiplies into `nutrientQuality`. Because it is per cell, a burnt cell cannot drag an unburnt cell's factor down (and vice versa) inside the kernel.
- `applyCropNutrientUptakeToCell` (`spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`) is the zone analogue and also calls the shared function.

## What is broken

- No live caller reaches `burnFactorsForSoil` with a *tool-driven over-application* on the grid. The grid N/P/K rasters are seeded once from `field.soil` by `allocSoilsForField` → `allocFieldGrid` (`grid-tick.ts:356,481`) and thereafter only debited by uptake (`grid-tick.ts:819-831`). Per-zone fertilizer writes `field.zoneSoils` (`crop-zone-commit.ts#writeZonePlots`), and nothing copies `zoneSoils` into the rasters. So the soil N ratio a burn needs never rises from an application.
- `applyCropNutrientUptakeToCell` has **no live caller** (only its definition); it cannot be the per-zone burn path.
- On the spray side, `sprayDepositCell` is fed `rateVsLabel: sprayBefore` where `sprayBefore` is the persisted `sprayDeposit` layer (`grid-tick.ts:856-863`). No live application ever writes that layer, so it stays 0 and spray damage stays 0; `damage01` only ever decays.

## What is correct in isolation

Given a hand-set raster N above 1.4× demand, the per-cell kernel burns exactly at the scalar curve, and a uniform-input grid matches the scalar oracle by construction (documented in `lat.md/spatial-internals.md#Cell kernels`).

## Assessment

The per-cell arithmetic is right but unreachable from an agent action. This is the central correctness gap of the lens.

Runtime behavior: **not re-probed**.
