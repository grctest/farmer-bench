# Stage 2 — Threshold table

## Question

Read `spatialNutrientSprayThresholdTable` and compare its N, P/K and spray rows against the legacy whole-field burn triggers.

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` (line 47) says the table pins the burn thresholds via `N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER` and `SPRAY_OVER_RATE_TRIGGER`, feeding `burnFactorsForSoil` and `sprayDamageForDeposit`. `lat.md/engine-support.md#Zone commits and spatial health` (line 59) says `N_BURN_RATIO_TRIGGER` and the spatial health readers bound nutrient burn. The module header (`spatial-nutrients-spray-health.ts:1-14`) promises "every threshold below is intentionally identical to the legacy scalar it scopes per cell/zone".

## What works

- The published values **do** match the legacy scalar magnitudes. Probe `[evidence/probe-thresholds.json](evidence/probe-thresholds.json)`:
  - N trigger `soilN/totalN > 1.4`, curve `max(0.3, 1-(ratio-1.4)*0.25)` — constants `1.4/0.3/0.25`.
  - P/K trigger `soil/total > 10 && soil > 2000 kg/ha`, curve `max(0.7, 1-(ratio-10)*0.05)` — constants `10/0.7/0.05`.
  - Spray trigger `deposit/labelMax > 1.5`, curve `min(0.5, prior+(over-1.5)*0.4+penalty)` — constants `1.5/0.4/0.5`.
- The **constants and functions**, not the table object, are the live shared authority: `src/farmbench/engine/crop-nutrients.ts:22,257` imports `burnFactorsForSoil` for the legacy field scalar; `src/farmbench/engine/crop-operations.ts:48-50,710-713` imports `SPRAY_OVER_RATE_TRIGGER` and `sprayDamageForDeposit` for the legacy spray scalar. Legacy and spatial therefore share one source of truth for magnitudes.

## What is broken or missing for an AI agent

- **`spatialNutrientSprayThresholdTable()` has no live production caller.** Grep across `src/` and `scripts/`: only its own definition (`spatial-nutrients-spray-health.ts:107`) plus `tests/unit/engine/spatial-nutrients-spray-health.test.ts:84,482`. It is a documentation/test mirror, not the authority, and is invisible to the agent (stage 1).
- **A parallel per-cell burn table exists with different numbers.** `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:126-154` documents and implements N burn at `2.5×` with floor `0.3` and slope `0.2` — the values actually used by the live grid (stage 3). So the "single authority" claim is false: the published table describes one implementation and the live grid uses another.
- The table's `legacySource` strings (e.g. `crop-nutrients.ts burnFactor`) are accurate for the legacy path but not for the grid path that supposedly implements the per-cell version.

## Fix

1. Make one exported spec object the authority: move the eight magnitudes into a `SPATIAL_BURN_THRESHOLDS` constant, have `burnFactorsForSoil`, `sprayDamageForDeposit`, `nutrientCellTick` and `spatialNutrientSprayThresholdTable()` all read from it.
2. Add a live caller: expose the table through a read-only `get_spatial_thresholds` tool (stage 1 fix 2) so the agent can see the triggers before applying.
3. Add a guard test that the table rows, the exported constants and `nutrientCellTick`'s effective curves agree at several ratios.

## Evidence citations

`src/farmbench/engine/spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable:107-182`, `#N_BURN_RATIO_TRIGGER:76`, `#N_BURN_FLOOR:78`, `#PK_BURN_RATIO_TRIGGER:82`, `#SPRAY_OVER_RATE_TRIGGER:90`; `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:126-166`; `--seed 1` probe fields `constants`, `table`.
