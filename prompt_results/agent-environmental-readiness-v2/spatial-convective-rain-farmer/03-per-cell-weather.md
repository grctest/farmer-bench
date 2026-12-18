# Stage 3 - Per-cell weather inputs

## What works (source-verified)

- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`
  (321-344) converts a day's precip/temperature slice plus a
  `CellWeatherDelta` into the per-cell inputs the water kernel consumes
  (`precip x precipFactor`, `T + tempDeltaC`). It is called on the live grid
  path at `src/farmbench/engine/spatial/grid-tick.ts` 1017-1022 with
  `dayPrecipMm / 4` and the day's temperature, inside the dirty-chunk loop.
- `#cellGeometryFor` (90-123) derives each cell's correlation to the shared
  storm cell, and `#cellDelta` (200-314) turns that into a per-cell delta with
  a wet-day stratiform/convective blend identical to `fieldWeather`
  (265-278), clamped to [0.25, 1.75] (279).
- Per-cell hail and drift masks are consumed by the kernels
  (`grid-tick.ts` 1149, 1157, 1187), so the cell deltas are not cosmetic.
- `weatherForField` is the single basis for forecasts and settlement
  (weather.ts 990-1017), and rain marks every grid chunk dirty
  (`grid-tick.ts` 1812), so wet days really run the per-cell slice.

## Gaps for an agent

- **Double application of the convective blend (S2).** `grid-tick.ts` passes
  `local.precipMm` (already field-adjusted by `fieldWeather`) into
  `cellWeatherInputs` (1668, 1017), which multiplies it by `cellDelta`'s own
  absolute convective factor. Far cells reach ~0.05x and near cells ~3.15x
  instead of 0.2-1.8x. The profile elevation/frost terms are also applied twice
  when `microclimateGridCouplingEnabled` is on (grid-tick 1682-1689 vs
  weather.ts 926-940).
- **Two per-cell authorities, one dead (S1).** `standardCellWeatherFor`
  (`weather-field.ts` 372-468) is a second full per-cell weather computation
  (clamped elevation lapse + frost pocket + hail). `cellWeatherInputs` accepts
  an optional `standard` argument (326, 332-338) but the only production caller
  does not pass it. `src/farmbench/validity/authority-map.ts` entry 112 records
  it as test-only; a future caller could silently pick the other authority.
- **Three correlation-to-precip mappings.** `(0.2 + 1.6c)` (fieldWeather,
  cellDelta wet), `(0.3 + 1.4c)` (cellDelta legacy, standardCellWeatherFor).
  They agree only at `c = 1`; the same storm prices differently depending on
  the path (S1/S2).
- **Temperature is not spatially correlated.** Each cell adds an independent
  uniform temperature delta on top of the field's independent offset
  (weather-field.ts 242-245; weather.ts 911-925). Only rain is distance-decayed
  (S3).

## Verdict

**Reachable and functional** on the live path, but the water input is
double-modulated (S2) and the dead second authority remains (S1).
