# Stage 2 - Field resolution

Goal: one regional forecast resolves to field-level weather through each field's location
and profile, and every consumer sees the same resolution.

## The resolution chain

1. `weather.ts#weatherForRunDay` (or `weatherForStateRead` when a regime is persisted)
   produces the regime-aware regional `DailyWeather` for the day.
2. `weather.ts#weatherForField` composes that regional day with `weather.ts#fieldWeather`
   for a field id and optional `FieldWeatherProfile`.
3. `fieldWeather` draws a deterministic per-field temperature offset from the `weather`
   stream keyed by `(seed, day, fieldId)`, computes convective distance from the field
   location (`profile.locationM ?? fieldLocationFromId(fieldId)`) to
   `convectiveCellForDay`, and blends stratiform/convective precipitation with
   `calibrated-weather.ts#convectiveRainCorrelation`.
4. With a profile it adds `clamp(elevation * 0.01, -1.5, 1.5)` C to `tMinC` and `tMaxC`,
   adds the raw frost-pocket offset to `tMinC` only, and scales precipitation by
   `clamp(1 - elevation * 0.01, 0.5, 1.5)`.

`forecastWeather` / `forecastWeatherWithConfidence` accept `ForecastFieldOptions` and use
the same chain when `fieldId`/`profile` are supplied, then add horizon-scaled noise.

## What works

- Resolution is deterministic and seed-keyed; no wall clock or iteration order enters.
- Elevation and frost pocket change field temperature, and elevation also changes
  precipitation; convective cells make fields kilometres apart see different rain.
- The forecast and settlement helpers share one truth path, so a forecast for a field is
  derived from the same series settlement will use.
- `weatherForField` is used by the live paths that matter most for the lens:
  `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `spatial/grid-tick.ts` (day
  slice), `observe-views.ts` field blocks, `tools/registry/observability.ts`
  (`get_field_microclimate`), `tools/registry/quotes.ts` (`get_field_harvest_outlook`)
  and `manure-storage.ts`.

## What is broken or missing

- The profile is not consistently passed. Direct `fieldWeather` callers that omit it:
  `crop-operations.ts` (spray drift deposit geometry), `scouting.ts` (moisture scouting
  over seven days), `spray-ticket-terms.ts#weatherForSprayStop`,
  `crop-interventions.ts#sprayPassGeometry` and `#sprayRainWashoffFactor`, and
  `tools/registry/field-work-advisory.ts` (seven-day precipitation). Same field, same day,
  different local weather depending on which path asks. See FMC-03.
- `field-work.ts` harvest-quality path passes `field.microclimate` raw rather than
  `weather.ts#fieldWeatherProfileForField`, so a field without an explicit profile loses
  the id-derived location that other paths use.
- `fieldWeather` itself applies only elevation and frost pocket; `hailRiskMultiplier` and
  `drydownRatePctPerDay` are consumed elsewhere (agronomy hail settlement, harvest
  moisture). A caller that treats `weatherForField` as "the" microclimate view sees half
  the picture. See FMC-08.
- The sub-field cell layer does not receive the profile by default. In
  `spatial/grid-tick.ts#updateDirtyChunks` the profile options are spread into
  `cellDeltaOptions` only when `run-config.ts#microclimateGridCouplingEnabledFor` is true
  (lines 1317-1324); otherwise cells use id-derived geometry and neutral profile. The
  profile-aware `spatial/weather-field.ts#standardCellWeatherFor` exists but has no
  production caller (only `validity/authority-map.ts` names it). See FMC-04.

## Evidence

`src/farmbench/engine/weather.ts#fieldWeather` (848-904),
`#weatherForField` (944-970), `#forecastWeather` (559-643),
`#fieldWeatherProfileForField` (907-918),
`src/farmbench/engine/spatial/weather-field.ts#cellGeometryFor` (98-131),
`#cellDelta` (216-330), `#standardCellWeatherFor` (388-484),
`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (600-741),
`src/farmbench/engine/run-config.ts#microclimateGridCouplingEnabledFor` (360-364).
