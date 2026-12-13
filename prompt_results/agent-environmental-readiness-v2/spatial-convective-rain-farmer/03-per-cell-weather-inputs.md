# Stage 3 - Per-cell weather inputs

Goal: each field consumes its own cell's rain rather than one uniform farm value, and the
per-cell values feed the simulation instead of a notice.

Status: **works, with one settlement-bearing double application.**

## What works

- The grid tick is live for every field carrying `gridRef` and `zones`
  (`gridTickEnabled`, `src/farmbench/engine/spatial/grid-tick.ts:1141`; realism defaults pin
  1 m cells, zones and grid in `lat.md/spatial-realism.md#Grid truth`). Opening fields get
  zones (stage 1), so the path is reachable from the canonical opening.
- The per-cell path is wired end-to-end: `updateDirtyChunks` computes the day's
  `ConvectiveCell` once (`grid-tick.ts:644`), builds `cellDeltaOptions` with `isWetDay` and
  the rounded intensity (`grid-tick.ts:646`-`662`), calls `cellDelta` per dirty cell
  (`grid-tick.ts:721`), then `cellWeatherInputs` (`grid-tick.ts:736`) and `waterCellTick`
  (`grid-tick.ts:756`). Water, thermal, pest and management channels update the rasters;
  Night closes `q_day`.
- `cellDelta` applies the same stratiform/convective blend as `fieldWeather` when `isWetDay`
  is supplied (`weather-field.ts:281`-`294`), so the earlier "drops distance decay" note is
  not reproduced.
- Closed quality reaches scoring through `gridQualityFactorFor` (see stage 5), so the cell
  values are settlement-bearing, not cosmetic.

## What is broken or missing for an AI agent

1. **The field-level and cell-level factors compound.** `local` is the *field-local* weather
   (`grid-tick.ts:1201`, `weatherForField`), and its already-adjusted `precipMm` is passed as
   `dayPrecipMm` (`grid-tick.ts:1303`). `cellDelta` then multiplies by the correlation blend a
   second time (`weather-field.ts:291`-`294`). For a field at distance `d_f` from the storm
   and a cell at `d_c` from the centroid, the convective response is approximately
   `exp(-d_f/8.5) * exp(-d_c/8.5)`: the effective decay length is halved and near-storm rain is
   amplified (both factors exceed 1 close to the cell). The scalar field path and the grid
   therefore disagree about the same field's rain. See SCR-01.
2. **The `standard` parameter of `cellWeatherInputs` bypasses the per-cell delta entirely**
   (`weather-field.ts:348`-`354`). No production caller passes it today, but it is an
   exported trap that would silently disable spatial spread.
3. **Profile temperature is dual-sourced when coupling is on.** With
   `microclimateGridCouplingEnabled`, `cellDelta` receives the elevation/frost-pocket values
   that `fieldWeather` already applied, so the profile offset is counted twice
   (`grid-tick.ts:1317`-`1324`, `weather-field.ts:139`-`148`, `weather.ts:879`-`893`).

## Fix

For (1), keep one spatial authority: either pass the **regional** day precip into
`updateDirtyChunks` (`dayPrecipMm` at `grid-tick.ts:1303` from the regime-resolved regional
weather, not `local.precipMm`), or normalize the convective term in `cellDelta` by the
field-centroid correlation so the cell factor is a relative spread around the field mean.
Add a parity test: for a uniform raster, the acre-weighted mean cell precip equals
`fieldWeather(...).precipMm` within a tolerance.

For (2), drop the `standard` branch or document it as a non-spatial escape hatch and refuse it
from the live tick. For (3), pass the profile only once - either let the cell own the profile
and give `fieldWeather` a neutral profile on the grid path, or do not forward the profile into
`cellDelta`.

Positive regression: a field's mean grid rain matches its field weather, and distance decay is
applied exactly once.

Negative regression: within-field spatial variation from the residual and profile deltas is
preserved, and persisted cell rasters keep their bounds (quality clamped to [0,1]).
