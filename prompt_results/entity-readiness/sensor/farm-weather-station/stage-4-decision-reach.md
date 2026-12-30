# Stage 4 — Decision reach

Scope: `sensorKindsForFocus` and the station's readings change at least one real decision (work-window, forecast-skill audit, scouting or irrigation timing), not just a prettier prompt string.

Evidence class: **source-verified** (2026-12-29; seed 1 declared, `realism_v1`, standard opening, 365-day horizon, `full` observability). No dispatcher or live-run probe.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `sensorKindsForFocus` (`info-sensors.ts:223-235`) and its consumer `scoutingSensorMultiplier` (`:237-247`) are exported; `weatherSensorMultiplier` is exported | source-verified |
| Reachable | PASS | The station is purchasable in any phase; once active it is picked up by `weatherSensorMultiplier`, `scoutingSensorMultiplier`, `sensorNoiseMultiplier` and `moistureNoiseMultiplier` | source-verified |
| Executed | PASS | Four real decision paths consume the station: (1) `get_weather_forecast` tightens the band used for frost/spray/harvest planning; (2) `get_advice` weather topics return a tighter error band; (3) `scout_field_visit` moisture uses the station in its sensor list (`info-economy.ts:760-770`); (4) `moistureNoiseMultiplier`/`sensorIrrigationAdvice` (`sensor-irrigation.ts:229, 267`) applies the farm-wide station to every field's irrigation advice | source-verified |
| Effective | PASS | Each path changes a sealed numeric output (`confidence`, `errorBand`, `noiseMultiplier`, `advisedMm`), so the reading is a decision variable, not a prompt ornament | source-verified |
| Observable and recoverable | PASS | `get_sensors`/`get_info_network` show the installed station and its 0.5 multiplier; `get_observation.info.sensorCoverage` reports the combined weather multiplier; a missing station points at `buy_sensor` via `get_info_value` | source-verified |
| Settled and durable | PASS | No settlement reads the band as truth; the station's effect persists through its `InstalledSensor` record and lifetime | source-verified |
| Repeatable and economical | PARTIAL | The station is never consumed by work-window flags (seed-derived), and the moisture focus has two disagreeing sensor-kind lists; economic benefit is not established without a run | source-verified |

## Trace

- **Work-window** — `workWindowForDay` (`engine/work-windows.ts:95-115`) uses only the `weather.ops` rng stream (smoke/lightning). It never reads a sensor. Station ownership therefore does **not** change work-window flags. This is by design; reported so the prompt's list is accurately scoped.
- **Forecast skill** — `get_weather_forecast` returns the station-tightened central 80% band (`tools/registry/observe.ts:630-674`) which an agent can submit through `submit_forecast` and score via `get_forecast_calibration` (`info-economy.ts:1272, 1445`). The station does not alter how submissions are scored; it only changes the interval the agent can derive from a forecast. (No direct link from the station to `forecastCalibrationReport`.)
- **Weather advice** — `get_advice` weather topic (`tools/registry/info-advice.ts:575-600`) applies `weatherSensorMultiplier` to `fidelityMultiplier`; the returned `observation.errorBand` shrinks. The price topic uses `marketSensorMultiplier` instead, so a weather station cannot tighten price advice.
- **Scouting** —
  - `scout_field_visit` (`tools/registry/info-economy.ts:709-790`) chooses its sensor kinds inline: `nutrient → ['soil_probe']`, `moisture → ['weather_station','soil_probe']`, otherwise `['field_sensor']` (`:760-766`). The weather station therefore tightens a moisture scouting visit.
  - `scout_field` (`tools/registry/field-work.ts:708, 857`) calls `scoutingSensorMultiplier(..., 'pest', ...)`, which reads `sensorKindsForFocus('pest') = ['field_sensor']`; the station is not a pest sensor.
  - **Drift (WST-06):** `sensorKindsForFocus('moisture')` returns `['weather_station','soil_probe','field_sensor']` (`info-sensors.ts:226-228`), but the only live moisture path (`scout_field_visit`) uses `['weather_station','soil_probe']`. A `rain_gauge` (`field_sensor`) that the helper advertises for moisture will not tighten a moisture scouting visit. `sensorKindsForFocus` is otherwise consumed only by `scoutingSensorMultiplier`.
- **Irrigation timing** — `sensorIrrigationAdvice` (`sensor-irrigation.ts:267-300`) calls `moistureNoiseMultiplier(state.sensors, fieldId, current)`; `sensorLive` (`:191-206`) admits `weather_station` (with an undefined `fieldId` matching every field), so the station reduces `BASE_MOISTURE_ERROR_MM` (12 mm) by half and changes `advisedMm`. This is a genuine per-field decision effect from a farm-wide device.
- **Imagery** — `orderImagery` (`engine/imagery.ts:171`) scales the observation noise by the station, changing the imagery `confidence` and `values` used for crop inspection.

## Stage verdict

**Functional on explicit tools; partial on the shared observation/prompt surface.** The station demonstrably changes forecast bands, weather advice, moisture scouting and irrigation advice. It does not touch work-window flags (seed-only) and does not tighten the observation's own forecast bands (WST-04). The `sensorKindsForFocus`/`scout_field_visit` moisture disagreement is WST-06.

