# Stage 6 — Helper wiring

Question: is `cellWeatherInputs` consumed by the tick, and is any other exported weather helper only built in docs/tests?

## What works

- **source-verified** `cellWeatherInputs` is called inline by `updateDirtyChunks`
  (`grid-tick.ts:963`), so it is live.
- **source-verified** `hailSwathForDay` is live (:886), as is `cellDelta` (:948).

## Gaps

- `cellWeatherInputs` has a second, unused parameter `standard?: StandardCellWeather`
  (weather-field.ts:321-338) that, when supplied, ignores the per-cell delta entirely and
  returns the standard values. No live caller passes it, but it is a published bypass in the
  function that is supposed to carry per-cell weather.
- `validity/authority-map.ts:117` records an advisory helper exercised only by tests; the map is
  evidence that the codebase tracks such seams, not that this one is fixed.

## Fix

- Remove the `standard` override (or make it explicit `legacyStandardOnly` and refuse it under realism), so the per-cell delta cannot be silently discarded.
