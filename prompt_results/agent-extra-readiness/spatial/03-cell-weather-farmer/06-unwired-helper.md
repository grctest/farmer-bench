# Stage 6 — Unwired helper

Question: find live callers of `cellWeatherInputs`; is it consumed by a tick or only built in docs/tests?

## Current caller status [source-verified]

`src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs:156-171` has a **production caller**: `src/farmbench/engine/spatial/grid-tick.ts:575-580`, inside `updateDirtyChunks`, which is called at `applyGridTickToState:930` from the agronomy tick. The module header at `weather-field.ts:11-13` also describes it as "the live helper used by the realism_v1 grid tick", consistent with the code.

**Finding F4 (Low):** the audit prompt's premise that `cellWeatherInputs` is "intentionally unwired" is **stale** for the current tree. No source change is needed; the premise should be corrected.

## What is actually unwired [source-verified]

- `driftExposure01` (`weather-field.ts:49,144-148`) is returned by `cellDelta` but has no consumer anywhere in `src/farmbench` (grep across all TS files found only its definition and return). This is F1.
- `standardCellWeatherFor` (`weather-field.ts:193-251`) also has no production caller in `src/farmbench`; it is a helper for standard-mode cell weather reads, not part of the realism grid tick. It uses `convectiveRainCorrelation` only as a correlation coefficient — do **not** describe it as creating field-local storms.

## Fix

Correct the premise in the audit record; wire `driftExposure01` into the grid spray path (F1 fix) or delete it and update `lat.md/weather.md#Field weather`. Either wire `standardCellWeatherFor` into a tool or mark it explicitly as a planning helper in `lat.md/spatial-internals.md`.
