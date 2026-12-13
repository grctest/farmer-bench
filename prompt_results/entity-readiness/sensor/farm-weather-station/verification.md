# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `information-programs.md#Sensors and subscriptions`,
`weather.md#Daily weather`, `catalog-domains.md#Water, sensors, and contracts`
and `plan-prompts.md#Land and water entities`.

## What was verified (source-verified)

- Catalog row and helpers `SENSOR_CATALOG`, `publishedSensorNoiseMultiplier`,
  `sensorAppliesToField`, `createInstalledSensor`, `activeSensors`,
  `duplicateActiveSensor`, `sensorNoiseMultiplier`, `sensorKindsForFocus`,
  `weatherSensorMultiplier`, `sensorResidualCents`
  (`engine/info-sensors.ts:34-270`).
- `buy_sensor` and `get_sensors` (`tools/registry/info-economy.ts:274-440`),
  the mirror (`tools/registry/info-records.ts:28-51`,
  `engine/state/sensing-state.ts:17-43`).
- Band consumers: `engine/imagery.ts:171-190`,
  `tools/registry/info-advice.ts:543-556`, `tools/registry/observe.ts:531-590`,
  `tools/registry/field-work.ts:840-860`.
- Drift and recovery (`engine/sensor-irrigation.ts:55-150`, `:286-395`), Night
  caller (`engine/machinery-system.ts:690`).
- NAV `sensorCapitalCents` (`scoring.ts:385-405`).
- `buildDayPrompt` (`providers/prompt.ts:494`) - no sensor input.

## What could not be verified

- Any runtime behaviour: whether a seeded run buys the station, the realised
  value of tighter forecast bands, or whether the field-id trap happens in
  practice. Source reads establish the logic; they cannot prove a dispatcher
  path succeeds.
- Calibration of the 0.5 noise multiplier and of the forecast interval model.
- Full invariant behaviour for sensing state (read, not executed).

## Commands / queries used

```text
SENSOR_CATALOG|publishedSensorNoiseMultiplier|createInstalledSensor|sensorAppliesToField
activeSensors|duplicateActiveSensor|sensorNoiseMultiplier|sensorKindsForFocus
weatherSensorMultiplier|scoutingSensorMultiplier|marketSensorMultiplier|sensorResidualCents
buy_sensor|get_sensors|toSensorState|MAX_SENSORS
advanceSensorDriftNight|recalibrateSensor|recalibrate_sensor|sensorRecalibrationAction
buildDayPrompt|sensorCapitalCents
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all four findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (WST-01 shared band, drift corrected, farm-wide acquisition) were re-checked; WST-02 is only partly corrected at current source (drift is generated but never read by the band) |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
