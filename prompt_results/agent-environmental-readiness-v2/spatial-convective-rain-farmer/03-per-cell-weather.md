# Stage 3 — Per-cell weather inputs

Scope: does each field consume its own cell's rain rather than one uniform farm value?

## Promise from the docs

`lat.md/weather.md` — `fieldWeather` derives field conditions and `cellWeatherInputs` applies spatial effects; `lat.md/spatial-realism.md` — the 1 m grid tick is live on every field carrying zones and a `gridRef`; `lat.md/crops.md` — grid truth is live in the tick and `gridQualityFactorFor` reaches scoring.

## What the code actually does

- Field-level: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves the field profile and calls `weatherForField`, so every field's scalar soil/ET/GDD uses its own rain and temperature.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `fieldWeather` for the field-level hail/drift path (line 2132) and runs zones against local weather.
- Grid-level: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` loops fields, skips any field without `gridRef` **and** `zones`, creates the cell world (`ensureFieldGrid`), and in `updateDirtyChunks`:
  - `cellDelta(grid, chunkId, cellIndex, seed, day, phase, swath, windMs, options, ..., centroidM, convectiveCell)` supplies `tempDeltaC`, `precipFactor` and `hailSwath01`;
  - `cellWeatherInputs(dayPrecipMm / 4, dayTMinC, dayTMaxC, delta)` returns cell rain/temperature;
  - `waterCellTick` writes `layers.moistureMm`, which feeds the `q_day` quality close and `gridQualityFactorFor`.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` accepts an optional `standard?: StandardCellWeather` that bypasses `delta` entirely; its only producer is `standardCellWeatherFor` (tests only).
- `src/farmbench/engine/run-config.ts#microclimateGridCouplingEnabledFor` gates whether the field microclimate (`locationM`, hail multiplier, frost pocket, elevation) reaches `updateDirtyChunks`; without the flag the grid tick uses `fieldLocationFromId` geometry.
- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` returns true when *some* field has a gridRef and zones; that is enough to run the tick, but the per-field `continue` skips fields without one.

## Runtime probe (seed 1, `runtime-probed`)

- Two fallow fields with identical soil and explicit locations 10 km apart (`FC` at `(-5000,-5000)` vs `FD` at `(5000,5000)`) were run 120 days under `createAgronomySystem`: soil water differed by at most 0.9 mm (mean 0.03 mm). A concentrated pair (`(0,0)` vs `(200,0)`) diverged by at most 0.8 mm. Both settled to the 80 mm wilting point.
- A bought `F-002` field has no `gridRef`/`zones`, so `applyGridTickToState` skips it entirely; after `define_management_zones` it has zones but still no `gridRef`.
- `cellDelta`/`cellWeatherInputs` are exercised on `F-001` (the only gridded field): `gridTickEnabled(state)` is true because `F-001` carries both seams.

## What works

- Both settlement tiers are wired: field-level `weatherForField` for the scalar soil/Zones path, and cell-level `cellDelta` + `cellWeatherInputs` for the grid `waterCellTick`/thermal path.
- `cellWeatherInputs` uses the same stratiform/convective blend as `fieldWeather` when `isWetDay` is supplied, so per-cell and field-level precipitation agree by construction.
- `gridQualityFactorFor` is consumed by harvest completion (`crop-completion-harvest.ts`), so cell water/nutrient/thermal quality reaches yield, not just diagnostics.

## What is broken or missing

1. **Acquired fields skip the cell path** (F-01, High): no `gridRef` is ever attached by purchase/lease/zone tools, so the per-cell weather described in `lat.md/spatial-realism.md` only runs on the opening 40-acre field. The rest of the operation uses one scalar per-field weather value.
2. **Read-path vs cell-path drift** (part of F-04, Medium): `set_field_microclimate` changes the scalar weather (and therefore the field observation) immediately, but the cell geometry only follows when the opt-in `microclimateGridCouplingEnabled` flag is set. An agent that moves a field's centroid sees the readout change while the grid settlement silently ignores it.
3. **`standardCellWeatherFor` duplicate path** (F-03, High): `cellWeatherInputs` can be handed a pre-computed `standard` object that bypasses the live `CellWeatherDelta`; that second authority is test-only today but will drift.
4. **`microclimateGridCouplingEnabled` is undocumented at the tool surface** (Low): no tool reports whether the current run couples microclimate to grid cells, so the agent cannot tell whether its location edit is consequential to cell settlement.

## Fixes

- Attach a `gridRef` when a field is created or zoned (see 01); add a regression test that a bought field appears in `lastGridTickStats()` and receives cell moisture divergence.
- Remove the `standard` shortcut from `cellWeatherInputs` and the `standardCellWeatherFor` authority (or make it a thin delegate).
- Either always honour `microclimate.locationM` in `cellGeometryFor`/`cellDelta` or reject the edit when coupling is off; expose the coupling flag in the observation (e.g. `capabilities.spatial`).
- Add a test asserting two gridded fields 10 km apart receive different cell precipitation inputs and diverging cell moisture after a convective day.

## Evidence

- `Source-verified`: `settleFieldWeatherAndSoil`, `createAgronomySystem`, `applyGridTickToState`, `cellDelta`, `cellWeatherInputs`, `gridTickEnabled`, `gridQualityFactorFor`, `microclimateGridCouplingEnabledFor`.
- `Runtime-probed`: fallow soil-water divergence, bought-field `gridRef` absence, `gridTickEnabled` gating.
