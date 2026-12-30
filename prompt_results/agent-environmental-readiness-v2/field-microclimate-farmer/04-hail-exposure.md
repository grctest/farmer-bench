# Stage 4 — Hail exposure (multiplier on the same swath)

Does a field's `hailRiskMultiplier` change the damage it takes from the same regional swath?

## What the docs promise

- `lat.md/weather.md#Field weather` — `hailSwathIntensity` places a seeded band per storm day; `hailDamageForField` "multiplies regional intensity by swath intensity and a per-field risk multiplier".
- `lat.md/spatial-realism.md#Field zones` — zones share the field's hail swath intensity; grid truth is per-cell.

## What works (`source-verified` + `runtime-probed`)

- `hailSwathIntensity` (`weather.ts:1651`) hashes the field centroid (`locationM ?? fieldLocationFromId`) and returns 0 outside the band, 0..1 inside, all seeded from `weather`/`hail-swath`.
- `hailDamageForField` (`weather.ts:1703`) returns `clamp(regional * swath * multiplier, 0, 1)`. Pure probe: regional `0.9`, swath `0.8`, multipliers `0.75 / 1 / 1.2 / 1.45` → `0.540 / 0.720 / 0.864 / 1.000`.
- The scalar agronomy path reads the persisted profile (`fieldWeatherProfileForField(field)` → `microclimate.locationM`, `microclimate.hailRiskMultiplier`) in `agronomy.ts:1809-1840`, and feeds the result into `hailDamageFactor` (physical quality) and `evaluateCropKillGates({ hailIntensity })`.
- Zoned stands receive the same field-level intensity via `hailIntensityByField`.

## What is broken / missing

1. **The per-cell raster path ignores the hail multiplier by default.** (`source-verified`)
   `spatial/grid-tick.ts` passes `microclimateHailRiskMultiplier` (and location) into `cellDelta`
   only when `microclimateGridCouplingEnabledFor(state.runConfig)` is true — an opt-in flag that is
   off in shipped runs (`run-config.ts:358`). Without it `cellDelta`'s `shelter` defaults to 1 and
   the grid's `physicalQuality = (1 - 0.5 * delta.hailSwath01) * (1 - damage01)` cannot see the
   field's multiplier or its persisted centroid.
2. **`standardCellWeatherFor` is the only profile-aware cell path and has no production caller.**
   (`source-verified`) `lat.md/weather.md` says so explicitly; `rg standardCellWeatherFor src/`
   hits only `validity/authority-map.ts` and tests. The default cell path is `cellDelta` via
   `updateDirtyChunks`.
3. **One multiplier applies to every zone.** Zones on a field share `hailIntensityByField`; the
   1 m grid knows per-cell geometry but the zone settlement uses a scalar. (Documented in
   `lat.md/spatial-realism.md`; still a limitation for a microclimate persona.)
4. **The `hailRiskMultiplier` is only visible through `get_field_microclimate` /
   `get_observation`** — `get_field_status` and `get_weather_forecast` carry no hail exposure
   signal, and there is no pre-event swath outlook.

## Fixes

- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` — feed
  `microclimateLocationM`, `microclimateHailRiskMultiplier`, `microclimateFrostPocketOffsetC` and
  `microclimateRelativeElevationM` into `updateDirtyChunks`/`cellDelta` unconditionally (or enable
  `microclimateGridCouplingEnabled` in `run-config.ts#SPATIAL_DEFAULTS`).
- Remove `standardCellWeatherFor` or wire it as the single cell-weather authority so there is not
  a dead profile-aware helper beside the live one.
- If zones should differ, derive each zone's `hailSwath01` from its strip centroid in
  `agronomy.ts` instead of reusing `hailIntensityByField.get(field.id)`.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-drydown-hail.ts` (`hailDamageForField` multiplier sweep and `hailSwathIntensity` per-field sweep).
- `source-verified`: `src/farmbench/engine/weather.ts:1651-1715`; `src/farmbench/engine/agronomy.ts:1809-1840`; `src/farmbench/engine/spatial/weather-field.ts:147-200, 200-320, 372-470`; `src/farmbench/engine/spatial/grid-tick.ts:930-1040, 1130-1168, 1596-1700`; `src/farmbench/engine/run-config.ts:358-362`.

