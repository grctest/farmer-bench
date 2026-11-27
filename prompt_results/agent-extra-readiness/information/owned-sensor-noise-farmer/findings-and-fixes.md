# Findings and fixes — owned sensor noise

All findings are **source-verified**; no runtime probe was executed (`bun` unavailable), so the requested `--seed 1` A/B is recorded as not run.

## MEDIUM-1 — Generic forecast bands ignore owned sensors

`src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (lines 572-593) has no sensor/fidelity parameter; its bands depend only on horizon and `CENTRAL_80_Z`. Narrowing occurs only in `src/farmbench/tools/registry/info-advice.ts#publishedForecast` (lines 154-178, called at 489-492) for paid weather reads. The standalone forecast read therefore looks identical before and after purchase.

**Fix:** add `fidelity = 1` to `forecastWeatherWithConfidence`, apply `tightenForecastInterval` to each band inside it, and pass `weatherSensorMultiplier(info.sensors, current)` from the forecast tool handler.

## MEDIUM-2 — `get_sensors` does not publish the multiplier its description promises

`src/farmbench/tools/registry/info-economy.ts#get_sensors` (lines 381-401) advertises "the current observation-noise multiplier by focus", but its `data` contains only `sensors`, `expired` and `catalogue`. No `noiseByFocus`, no `enablingTool: 'buy_sensor'`. An agent cannot see the benefit it paid for without recomputing it.

**Fix:** add `noiseByFocus` computed via `sensorNoiseMultiplier`/`scoutingSensorMultiplier` for `pest|weed|nutrient|moisture|stand`, plus `enablingTool: 'buy_sensor'`, to the result.

## LOW-3 — Two divergent multiplier formulas for the same sensor

`info-sensors.ts#sensorNoiseMultiplier` (catalog multiplier, floor 0.15) governs scouting and advice, while `sensor-irrigation.ts#moistureNoiseMultiplier` computes `1.2 − accuracy + drift` over the mirrored `SensorState` records (floor 0.2). A soil probe of catalog 0.62 yields 0.62 in one path and ≈0.82 in the other.

**Fix:** derive both from one authority — either call `sensorNoiseMultiplier` on `InstalledSensor` records in `moistureNoiseMultiplier`, or publish the `1.2 − accuracy + drift` transform as the documented sensor-fidelity contract.

## Verified working (no fix needed)

- `buy_sensor` debits cash/owner hours and persists the sensor into `info.sensors` and `state.sensors`.
- `sensorNoiseMultiplier` reaches `scout_field_visit` and paid `get_advice` fidelity.
- `sensorIrrigationAdvice` changes `advisedMm` with owned probes/stations.
- `sensorCapitalCents` buckets residual value into NAV at or below purchase cost; no NAV minting.
