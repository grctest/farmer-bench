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

## Enhancement pass

### Re-verified from current source

- Purchase: `buy_sensor` (`info-economy.ts:273-407`), `payCash(... 'equipment')` (`:375-380`), `addOwnerHours` (`:381`), dual write to `info.sensors` and `state.sensors` (`:381-392`).
- F1: `SENSOR_RECALIBRATION_ENABLING_TOOL` (`sensor-irrigation.ts:86`), notice (`:142`), `sensorRecalibrationAction` (`:371-391`) has no caller, `recalibrateSensor` (`:286-351`); `advanceSensorDriftNight` called at `machinery-system.ts:685`.
- F1 correction: no `recalibrate_equipment` tool exists; the registered machine tool is `calibrate_equipment` (`tools/registry/machinery-logistics.ts:113`), and `machinery-system.ts:1303` names the phantom `recalibrate_equipment`.
- F2: `moistureNoiseMultiplier` prefers `publishedSensorNoiseMultiplier` (`sensor-irrigation.ts:187-190`); all catalog sensors publish a multiplier (`info-sensors.ts:34-95`, `:101-105`); `drift` is read only at `sensor-irrigation.ts:303` and in the drift loop.
- F3: direct `forecastWeatherWithConfidence` calls at `registry-work-order-harvest.ts:220`, `field-work-advisory.ts:198`, `info-advice.ts:129`, `observe-alerts.ts:1578`, `:1607`, `:1889`, `:2740`, `observe-views.ts:2374`; tightening at `observe.ts:557-568`, `info-advice.ts:187-211`.
- F4: `observe.ts:3025-3074` infoView has no sensor block.
- F5: `sensorCapitalCents` (`scoring.ts:234-240`) checks only `sensor.active`; `SensorState` (`sensing-state.ts:17-43`) has no expiry; `active: true` at `info-records.ts:49`; no `active: false` write exists for sensors.
- Advice-to-order chain: `sensorIrrigationAdvice` (`crop-animal-expansion.ts:314-319`), `createIrrigateWorkOrder` (`:329`), gates (`:327-334`).

### New finding

- NEW-01 (Medium): the drift notice is emitted every Night while drift accrues (`sensor-irrigation.ts:120-131`, `:135-147`), with a day-unique id, flooding the bounded notice list.

### Grep/read queries used in this pass

- `recalibrate_sensor|sensorRecalibrationAction|advanceSensorDriftNight` over `src/farmbench`
- `recalibrate_equipment|recalibrate_machine|recalibrate` and `calibrate_equipment` over `src/farmbench`
- `forecastWeatherWithConfidence` over `src/farmbench`
- `sensorCapitalCents` over `src/farmbench`
- `active: false` over `src/farmbench`
- `herd_collar` over `src/farmbench`
- Direct reads of `engine/sensor-irrigation.ts`, `engine/info-sensors.ts`, `engine/state/sensing-state.ts`, `tools/registry/info-records.ts`, `tools/registry/info-economy.ts:260-460`, `:580-1058`, `tools/registry/info-value.ts`, `tools/registry/crop-animal-expansion.ts:290-350`, `tools/registry/weather` call sites, `engine/scoring.ts:215-250`, `:560-700`, `engine/state/invariants-extra.ts:1670-1710`, `lat.md/information-programs.md`.

### What could not be re-verified

- The fixed-seed A/B (with vs without a sensor) and the exact NAV cents per device: no dispatcher probe authorized; runtime not re-probed.
- Whether tightening a gate forecast actually flips a work-order decision in a season - requires runtime.

### Evidence classes

Original findings and NEW-01: source-verified. No committed-artifact, runtime-probed or historical claims were added.
