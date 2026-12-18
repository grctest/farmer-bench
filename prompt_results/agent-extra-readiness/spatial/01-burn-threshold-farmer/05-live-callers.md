# Stage 5 — Live callers

**Question:** find every live caller of `burnFactorsForSoil` and `spatialNutrientSprayThresholdTable`;
are they reached from a tool-driven work order or only from tests/benches? For every doc-named
helper, find a live caller.

**Verdict:** `burnFactorsForSoil` is fully live and tool-reachable; the threshold table is
dashboard-only; several doc-named helpers have no live caller at all.

## `burnFactorsForSoil` — live callers (all reached from the engine)

1. `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, line 284 — scalar field/zone
   path, reached from `agronomy.ts#createAgronomySystem` (line 1433).
2. `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick`, line 160 — per-cell grid kernel,
   reached from `spatial/grid-tick.ts#applyGridTickToState` (line 1083) on every tick of a grid-enabled
   field.
3. `src/farmbench/engine/spatial/grid-tick.ts#burnReceiptForZones`, line 1277 — advisory burn summary
   at Night close.
4. `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`, line 391 —
   **not** a live caller; see dead helpers below.

Tool-driven chain: `spray_field`/`fertilise_field` (`tools/registry/field-work.ts`) →
`registry-work-orders.ts` work order → `scheduler/index.ts#advanceWorkOrder` D/E commit →
`crop-zone-commit.ts#applyZoneDECommit` → zone-application helper → grid delta → grid tick →
`burnFactorsForSoil`. `spatial-realism.md` and `scenario.ts#createScenario` (lines 729-750) make this
path the default for seed 1 fields.

## `spatialNutrientSprayThresholdTable` — one caller, not tool-facing

Whole-repo grep: only `_elysia/app/src/sessions/observation.ts:5166` (human dashboard) plus the unit
test. No caller in `src/farmbench/tools/**` or `src/farmbench/engine/**`. **Finding L2.** It is not
the numeric authority — the constants are.

## Doc-named helpers with no live caller

- `spatial-nutrients-spray-health.ts#qDayForCell` (line 1169) — named in
  `lat.md/spatial-internals.md#Cell nutrient and spray health`; only called in tests
  (`spatial-nutrients-spray-health.test.ts:435`, `p1-spatial-realism.test.ts:277`). The live Night
  close uses `spatial/kernels.ts#closeDayCell`. **Finding L1.**
- `spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell` (line 310) — named in the same
  doc as "drawing demand"; no caller anywhere in `src/`. **Finding L1.**
- `spatial-nutrients-spray-health.ts#nutrientQualityByZone` (line 429) — no caller anywhere. **Finding L1.**
- `spatial/kernels.ts#sprayDepositCell` (line 206) — the doc says "advisory-only — no live engine
  system calls it" (`lat.md/spatial-internals.md:15`), but the current grid tick calls it at
  `grid-tick.ts:1146`, and `crop-zone-commit.ts#writeZonePlots` (line 1599) seeds the deposit raster
  from spray work orders. The helper is live; the **doc is stale**. **Finding L3-doc.**
- `spatial/kernels.ts#closeDayCell`, `#accumulateQualityTick`, `#waterCellTick`, `#qualityChannelMean`
  are live (grid tick), and `spatial/coverage.ts#workedFraction` is live (coverage invariants), but
  the last one is not fed into the application rate cap (stage 4/M2).

## Fix

- Wire `qDayForCell` into the Night close (or delete it and its doc mention); delete
  `applyCropNutrientUptakeToCell` / `nutrientQualityByZone` or give them a live caller.
- Expose `spatialNutrientSprayThresholdTable` via an agent-facing observe tool.
- Update `lat.md/spatial-internals.md:15` to state that `sprayDepositCell` is live in the grid tick
  and seeded by zone spray commits.
