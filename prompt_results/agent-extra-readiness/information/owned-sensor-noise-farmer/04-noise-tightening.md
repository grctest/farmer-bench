# 04 — Noise tightening

Question: does `sensorNoiseMultiplier` actually drop once the sensor is owned?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` (`lat.md/information-programs.md:25-27`): `sensorNoiseMultiplier` multiplies active hardware multipliers and clamps the product to a `0.15` floor. `lat.md/land-water.md:106` says the sensor irrigation reading error shrinks when an active soil probe is installed.

## Live caller chain (`source-verified`)

- `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:203`) filters `activeSensors` (`:174`) by kind and field scope, multiplies per-sensor `noiseMultiplier`, clamps to `[0.15, 1]`.
- Convenience wrappers: `scoutingSensorMultiplier` (`:237`), `weatherSensorMultiplier` (`:252`), `marketSensorMultiplier` (`:260`).
- Live callers:
  - `get_advice` — `src/farmbench/tools/registry/info-advice.ts:579` (weather) and `:581` (price), folded into `fidelityMultiplier` at `:590-602`.
  - `get_weather_forecast` — `src/farmbench/tools/registry/observe.ts:611-616`.
  - `scout_field_visit` — `src/farmbench/tools/registry/info-economy.ts:760-771`.
  - `run_strip_trial` — `src/farmbench/tools/registry/info-economy.ts:1063-1072`.
  - `scout_field` — `src/farmbench/tools/registry/field-work.ts:857-864`.
  - `get_observation` `info.sensorCoverage` — `src/farmbench/engine/observe.ts:5682-5686`.
  - imagery — `src/farmbench/engine/imagery.ts:171`.
- Irrigation uses a parallel authority: `moistureNoiseMultiplier` (`src/farmbench/engine/sensor-irrigation.ts:232`) reads `publishedSensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:101`) against `state.sensors`, including drift and accuracy (`:246-262`); `sensorIrrigationAdvice` (`:265`) calls it at `:271`.
- Drift path: `advanceSensorDriftNight` (`src/farmbench/engine/sensor-irrigation.ts:106`) is called by `src/farmbench/engine/machinery-system.ts:734` each night; `recalibrate_sensor` is routed in `src/farmbench/tools/registry/machinery-repair.ts:681`.

## Fixed-seed runtime evidence (`--seed 1`)

`probes/probe-sensor-ab.seed1.out` → `noise`:

| Check | Before | After probe purchase |
|---|---|---|
| `sensorNoiseMultiplier(info.sensors, ['soil_probe'], 'F-001')` | `1` | `0.62` |
| `moistureNoiseMultiplier(state.sensors, 'F-001')` | `1` | `0.62` |
| `sensorIrrigationAdvice(...).noiseMultiplier` | `1` | `0.62` |
| `sensorIrrigationAdvice(...).confidencePct` | `0` | `38` |

The weather-station path is separately evidenced in [06-forecast-confidence.md](06-forecast-confidence.md) (`0.5` multiplier; `get_weather_forecast` band halved). The market terminal path is evidenced in [05-advice-fidelity.md](05-advice-fidelity.md) (`0.7` multiplier; price error band `170.5 → 123.5`).

## Gaps

- Observation listings (`get_observation`, `get_sensors`, `get_info_network`) publish the catalog `noiseMultiplier` but not the live `drift`/`accuracy` of `state.sensors`. A `SENSOR_DRIFT_DUE` notice does name the drifted sensor id and `recalibrate_sensor`, but the list itself cannot show how far a sensor has degraded (F-07). Evidence: `source-verified` (`src/farmbench/engine/observe.ts:5690-5698`, `src/farmbench/tools/registry/info-economy.ts:443-448`) and `runtime-probed` (`persistence.firstStillOwned` has no drift field).

## Verdict

**Works.** Both the general observation multiplier and the irrigation-specific moisture multiplier drop on live reads after purchase, and every documented wrapper has a live caller.
