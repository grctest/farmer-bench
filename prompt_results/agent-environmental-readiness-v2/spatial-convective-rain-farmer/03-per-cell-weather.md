# Stage 3 - Per-cell weather inputs

## What works (source-verified)

- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`
  converts a day's precip/temperature slice plus a `CellWeatherDelta` into the
  per-cell inputs the water kernel consumes (`precip x precipFactor`,
  `T + tempDeltaC`). It is called on the live grid path at
  `src/farmbench/engine/spatial/grid-tick.ts` line 963 with
  `dayPrecipMm / 4` and the day's temperature, inside the dirty-chunk loop.
- `#cellGeometryFor` derives each cell's correlation, hail swath and drift
  exposure from the field geometry and the shared convective cell;
  `#cellDelta` turns that into a delta.
- `weatherForField` applies `fieldWeather` to the regional series, and is the
  single basis for both forecasts and settlement (`lat.md/weather.md`).

## Gaps for an agent

- **Two per-cell authorities, one dead.** `standardCellWeatherFor`
  (`weather-field.ts` line 372) is a second full per-cell weather computation
  (clamped elevation lapse + frost pocket + hail). The prompt's caveat and
  `src/farmbench/validity/authority-map.ts` entry 112 record it as test-only;
  `cellWeatherInputs` accepts an optional `standard` argument, but the only
  production caller (grid-tick) does not pass it. A future caller could silently
  pick the other authority (High).
- The grid reads per-cell precipitation, but the whole-field agronomy path reads
  one `weatherForField` value per field - so cell-level rain and field-level
  rain are two resolutions of the same storm, fine in principle but not
  reconciled in any readout.

## Verdict

**Reachable and functional** on the live path; the dead second authority is a
maintenance hazard.
