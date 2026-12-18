# Stage 4 — Noise tightening

**Question:** does `sensorNoiseMultiplier` actually drop once the sensor is owned, on live reads?

## What works (source-verified)

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (lines 202–220) multiplies active, kind-matched, field-matched catalog multipliers, de-duplicates by `sensorId:fieldId`, and clamps to `[0.15, 1]`. With no active device it returns 1; with a single owned farm weather station (0.5) it returns 0.5. `activeSensors` uses inclusive `infoNotExpired`, so an expired device stops tightening.
- It has live callers, not just a published helper:
  - `scout_field_visit` in `src/farmbench/tools/registry/info-economy.ts` lines 679–697 passes focus-derived kinds and reports `sensorMultiplier` in the result.
  - `run_strip_trial` in the same file lines 980–991 folds it into trial noise.
  - `weatherSensorMultiplier` and `marketSensorMultiplier` (info-sensors.ts lines 252–265) are thin wrappers with live callers in `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (line 540), `src/farmbench/tools/registry/info-advice.ts` (lines 545–550, 774), and `src/farmbench/engine/imagery.ts` line 171.
  - `scoutingSensorMultiplier` (info-sensors.ts lines 237–249) is used by `src/farmbench/tools/registry/field-work.ts` line 848 for pest scouting noise.
- **Irrigation uses a parallel but coherent multiplier.** `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (lines 189–236) reads `state.sensors`, takes `publishedSensorNoiseMultiplier(sensor.sensorId)` from the same `SENSOR_CATALOG`, factors in drift/accuracy, and clamps to `[0.15, 1]`. Because `buy_sensor` writes the mirror (`toSensorState` maps `sensorId` unchanged), a fresh probe yields the catalog multiplier exactly (`accuracy = 1 - baselineNoise` makes `accuracyFactor = 1`). Its live caller is `sensorIrrigationAdvice` (line 245), itself called by `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_irrigation` line 312.
- Drift widens the multiplier over time (`SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02`, `advanceSensorDriftNight`, live on Night via `machinery-system.ts:682`), and the priced `recalibrate_sensor` tool restores it. So the multiplier is dynamic, not a one-time flag.

## What is broken or missing

- **F5 (Low, second part): inconsistent focus→kind mapping.** `scout_field_visit` inlines its own kind list (`info-economy.ts` lines 680–685): moisture uses `['weather_station', 'soil_probe']`, omitting `field_sensor`. The published helper `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus('moisture')` (lines 222–234) returns `['weather_station', 'soil_probe', 'field_sensor']`, and that helper is live through `scoutingSensorMultiplier` in `field-work.ts:848`. A rain gauge therefore tightens the agronomy pest/moisture scouting helper but not an explicit moisture scouting visit, despite its catalog description ("Field rainfall and canopy-wetness observations with a modest noise reduction").

## How to fix

Replace the inline focus switch in `info-economy.ts#scout_field_visit` (lines 680–685) with `sensorKindsForFocus(focus)` from `info-sensors.ts`, so all readers share one focus→kind authority. If the omission was deliberate (rain gauge does not measure root-zone moisture), document that distinction on `SensorDefinition.description` and on `sensorKindsForFocus` and remove the contradiction.

## Doc cross-reference

`lat.md/information-programs.md#Sensors and subscriptions` promises "Noise on scouting, weather and market signals shrinks with sensors and subscriptions" and a 0.15 stacking floor; both hold in `sensorNoiseMultiplier`. `lat.md/land-water.md#Farm utilities` promises advice error shrinks with an installed probe; `moistureNoiseMultiplier` implements it with the same catalog authority.
