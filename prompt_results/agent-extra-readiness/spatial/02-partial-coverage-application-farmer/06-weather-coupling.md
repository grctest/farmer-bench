# Stage 6 — Weather coupling

Question: do field weather and downwind drift shift which cells receive a local spray, and does a hail day change the outcome?

## Source-verified path

`grid-tick.ts#applyGridTickToState:850-857` derives `weatherForField(...)` once per field per tick; `#updateDirtyChunks:565-580` calls `cellDelta(grid, chunkId, cellIndex, seed, day, phase, swath, windMs)` then `cellWeatherInputs(dayPrecipMm/4, tMin, tMax, delta)`; the resulting `precipMm` feeds `waterCellTick` (`:582-591`) and `tMinC/tMaxC` feed GDD (`:616-622`).

`hailSwathForDay` (`weather-field.ts:70-104`) derives a seeded cross-field band; `cellDelta` (`:112-149`) returns `hailSwath01` and `driftExposure01`. `updateDirtyChunks:638` debits physical quality by `0.5 * delta.hailSwath01`. `isEventActive(state.events, 'hail', clock.ticks)` marks all chunks dirty (`grid-tick.ts:917-919`).

## Runtime probe [runtime-probed]

`pure.ts` with `--seed 1`, day 100, swath active: `cellDelta` twice at the same cell → identical deltas (`tempDeltaC -0.3077`, `precipFactor 0.9779`); `cellWeatherInputs(10,10,20,delta)` → `{precipMm: 9.78, tMinC: 9.7, tMaxC: 19.7}`. `state.ts` enumerated the active hail band across a 10 m grid: a contiguous run of columns 11–15 with intensities 0.219, 0.485, 0.567, 0.301, 0.036.

## What works / what is broken

Per-cell precip/temperature and hail reach water, thermal and physical-quality state. **Drift does not reach spray**: `driftExposure01` is computed in `cellDelta` but has no consumer anywhere in `src/farmbench` (grep found only the definition/return), so downwind exposure cannot shift a spray outcome on the grid path. Field-level drift still exists via `weather.ts#driftSetbackDistanceM` / `#driftDepositionFactor` used by label checks (`lat.md/weather.md#Field weather`).

## Fix

Pass `delta.driftExposure01` into `sprayDepositCell`'s `driftRetention` (or an equivalent deposit reduction) in `updateDirtyChunks`, and publish the per-cell drift mask in `get_grid_status`. Do not claim convective rain correlation creates per-cell storms; the current helper is only a correlation coefficient.
