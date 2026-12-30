# 1. Orientation

Does the agent see the indices, thresholds and herd exposure at all?

**Status: works (source-verified and runtime-probed).**

## What exists

- `buildObservation` spreads `herdClimateProjection(...)` into every herd block
  (`src/farmbench/engine/observe.ts:6241`), publishing `thi`, `windChillC`,
  `heatDanger`, `coldDanger`, `thermalThreshold`, `heatCeilingC` and
  `heatFertilityCeilingC`. The `HerdObservation` type carries the same optional
  fields (`src/farmbench/engine/observe.ts:2101`).
- `herdClimateProjection` (`src/farmbench/engine/observe-views.ts:6263`) is the
  single shared readout: it computes `heatStressIndex`, `coldStressIndex`,
  `heatStressDanger`, `stressIsDangerous(..., 'cold')` and
  `heatStressThresholdForHumidity` from the day's weather. The v6 herd block
  uses the same helper (`src/farmbench/engine/observe-views.ts:6378`).
- `herdDetailView` copies `heatDanger` / `coldDanger` through to the detail view
  (`src/farmbench/engine/observe-views.ts:6223`).
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:148`) returns a
  `thermal` object per herd: `thi`, `windChillC`, `heatDanger`, `coldDanger`,
  `heatThreshold`, `coldThreshold` and `shelterKind`
  (`src/farmbench/tools/registry/foundation.ts:624`).
- Top-level `observation.weather` publishes the raw inputs the formulas need:
  `tMinC`, `tMaxC`, `windMs`, `relativeHumidityPct` and a bounded three-day
  `forecastOutlook` (`src/farmbench/engine/observe.ts:4440`,
  `src/farmbench/engine/observe-views.ts:3435`). The forecast band type is
  `PublishedForecastBandDay` (`src/farmbench/engine/observe-alerts.ts:2377`).
- `get_weather_forecast` returns raw point forecasts plus p10/p50/p90 bands for
  up to 7 days (`src/farmbench/tools/registry/observe.ts:557`) but does **not**
  publish THI, wind chill or danger flags.

## What is broken or missing for an agent

- The design docs do not describe the thermal indices. `lat.md` has no
  `thermal`/`THI`/`wind-chill` section; the only mention is in
  `lat.md/api-barrels.md` (the `heatStressIndex` export from the livestock
  facet). The prompt asks the reader to start from `lat.md/livestock-systems.md`
  and `lat.md/weather.md`, but neither documents the indices, their formulas,
  the thresholds or the forecast-alert contract.
- `get_weather_forecast` gives temperatures, humidity and wind but not the
  derived indices or danger flags, so an agent using only the forecast tool
  must know the NWS THI and wind-chill formulas and the 32 °C / -12 °C rules to
  plan ahead. The observation's three-day `forecastOutlook` has the same gap.
- The danger booleans are flat booleans with no `enablingTool`, so a herd block
  tells the agent *that* the herd is at risk but not *which* tool clears it.

## Runtime evidence

Dispatcher probe, `createRun({ seed: 1 })`, day 1 morning:

- `get_observation` herd H-001 (layer): `thi: 53`, `windChillC: -9`,
  `heatDanger: false`, `coldDanger: false`, `thermalThreshold: 86`,
  `heatCeilingC: 38`, `heatFertilityCeilingC: 38`.
- Top-level weather: `tMaxC: 11.6`, `tMinC: -1.3`, `relativeHumidityPct: 80.9`,
  `windMs: 11.1` — re-computing gives THI 53 and wind chill -9, matching.
- `get_herd_status` returned `thermal: { thi: 53, windChillC: -9,
  heatDanger: false, coldDanger: false, heatThreshold: 86,
  coldThreshold: -12, shelterKind: "open" }`.

## Fix direction

Add a `lat.md` thermal-index section that documents `HEAT_DANGER_THI`,
`COLD_DANGER_WINDCHILL_C`, the THI/wind-chill formulas and the forecast-alert
contract; and publish the indices on `get_weather_forecast` rows (same helper as
the herd projection) so the forecast and the observation agree. See
[findings-and-fixes.md](findings-and-fixes.md) F-4 and F-5.
