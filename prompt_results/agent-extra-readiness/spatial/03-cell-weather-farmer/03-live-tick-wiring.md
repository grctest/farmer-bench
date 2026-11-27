# Stage 3 — Live tick wiring

Question: does `updateDirtyChunks` call `cellDelta` inline and write its values into moisture and running-day channels?

## Source-verified writes

`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:519-669`:

- `cellDelta(...)` at `:565-574`;
- `cellWeatherInputs(dayPrecipMm/4, tMin, tMax, delta)` at `:575-580` — **the helper is live, contrary to the audit prompt's premise**;
- `waterCellTick({ waterMm: layers.moistureMm[cellIndex], precipMm: cellInputs.precipMm, ... })` at `:582-590`, with the result written back at `:591`;
- GDD at `:616-622` from `(cellInputs.tMinC + cellInputs.tMaxC)/2 - baseTempC`;
- six channel accumulators incremented at `:642-662` (`runningDayQ.water/nutrient/thermal/pest/physical/management`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount`);
- rollup cache invalidated at `:665-668`.

Caller chain: `updateDirtyChunks ← applyGridTickToState:930 ← agronomy slot ← runTick` (`tick.ts#CANONICAL_SYSTEM_ORDER`). `applyGridTickToState:815` returns state by reference when `gridTickEnabled` is false, keeping `standard` unchanged.

## Runtime probe [runtime-probed]

`state2.ts`: a cropped realism 1 m field Night tick closed 52 of 52 dirty chunks and wrote `state.gridQuality.fields['F-001']` with `qDayByZone {Z-01: 1}`; `gridQualityFactorFor` returned 1. `pure.ts`: `cellWeatherInputs` converted the seeded delta into `precipMm 9.78 / tMinC 9.7 / tMaxC 19.7`.

## Verdict

**Works.** Values are computed *and written* to moisture and accumulators; the nightly close consumes them. The only caveat is that per-cell values are not projected to any tool (stage 1).

## Fix

No wiring change for `cellDelta`/`cellWeatherInputs`. Add an integration test that manually perturbs one cell's moisture, runs a tick and asserts only its chunk's accumulators changed.
