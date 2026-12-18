# Stage 3 — Burn evaluation

**Question:** drive `burnFactorsForSoil` with a half-covered, over-rate pass — do per-cell burns fire
at the same severity as the scalar path, or get mean-diluted across unworked cells?

**Verdict:** per-cell burn fires from each cell's own soil pools at the same locked thresholds as
the scalar path. There is no field-wide mean applied to every acre.

## What works

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil` (lines 250-297) is
  pure: N burn = `max(0.3, 1-(ratio-1.4)*0.25)` above `1.4×` demand; P/K burns use `25×` ratio and
  the `1500 kg/ha` pool floor. It is the shared kernel for both rulesets.
- **Live caller chain (cell path):**
  `scheduler/index.ts#advanceWorkOrder` D/E commit → `crop-zone-commit.ts#applyZoneDECommit`
  (`applyFertilizerToZones`, line 1413; `applySprayToZones`, line 1445) → `writeZonePlots` →
  `queueZoneCommitDelta` → `spatial/grid-tick.ts#applyGridTickToState` applies deltas to cell rasters
  → `spatial/kernels.ts#nutrientCellTick` (line 160) calls `burnFactorsForSoil` per cell →
  `nutrientQuality` → `accumulateQualityTick` → `closeDayCell` → `qDay`.
- **Live caller chain (scalar path):**
  `crop-nutrients.ts#applyCropNutrientUptake` line 284 calls the same function on the field/zone soil
  pool, so scalar and cell paths cannot disagree on magnitudes.
- A third live caller, `grid-tick.ts#burnReceiptForZones` (line 1277), recomputes the same curve from
  the same full-season totals for the advisory burn summary, so the receipt cannot disagree with the
  quality close.
- A committed test pins the behavior: `tests/unit/engine/zone-commit-grid-delta.test.ts:187`
  "a half-field fertilizer pass lifts and burns the worked strip only", asserting
  `burn.byZone['Z-01'].burnedCells > 0` / `worstFactor < 1` and `burn.byZone['Z-02']` neutral.

## What is broken or missing

- The burn severity is correct in state but **not observable through any agent tool** (see stage 1/F1).
  The persona's "watches for burn flags" step cannot be performed with the public tool surface —
  there is no `burn` field in `get_field_status`, `get_zone_detail` or `get_grid_status`.
- No runtime dispatcher probe was run (operator constraint); the severity claim rests on the shared
  function plus the committed half-field test, not on a freshly observed `--seed 1` session.

## Fix

- Surface the `GridBurnReceipt` (`burnedCells`, `floorCells`, `worstFactor`, `byZone`) on
  `get_grid_status` / `get_zone_detail` with an `enablingTool` hint, so an over-rate pass produces
  an observable burn flag for the agent.
