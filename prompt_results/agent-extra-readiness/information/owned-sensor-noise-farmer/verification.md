# Verification

## What was verified

- `buy_sensor` debits cash, charges install hours, and writes both `info.sensors` and `state.sensors`.
- `sensorNoiseMultiplier` is live in `get_advice` (weather/price) and scouting; `get_weather_forecast` tightens bands by the owned weather station.
- `sensorIrrigationAdvice` consumes `state.sensors` and feeds a real `schedule_irrigation` work order.
- `sensorCapitalCents` buckets residual capital into NAV.
- `advanceSensorDriftNight` is live each Night, but its output is not read by the moisture multiplier for catalog sensors.
- No `recalibrate_sensor` tool is registered; `sensorRecalibrationAction` has no caller.

## What was not verified

- No fixed-seed A/B was executed; no dispatcher probe is authorized. Runtime evidence is "not re-probed".
- The exact cents of NAV contribution per device were not recomputed at runtime.

## Queries used

- `rg -n "sensorIrrigationAdvice|moistureNoiseMultiplier|scoutingSensorMultiplier|weatherSensorMultiplier|marketSensorMultiplier" src/farmbench`
- `rg -n "recalibrate_sensor|advanceSensorDriftNight|sensorRecalibrationAction" src/farmbench`
- `rg -n "sensorCapitalCents|sensorResidualCents|sensors" src/farmbench/engine/scoring.ts`
- Direct reads of `info-sensors.ts`, `info-subscriptions.ts`, `sensor-irrigation.ts`, `info-economy.ts`, `info-records.ts`, `observe.ts`, `crop-animal-expansion.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. The prompt persona mentions `--seed 1`; neither seed was executed.
