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
`catalog-domains.md#Water, sensors, and contracts`, `precision-agronomy.md#Variable rate`,
`land-water.md` and `remediation-state.md#Economy, information and capacity`.

## What was verified (source-verified)

- Catalog and sensor helpers `SENSOR_CATALOG`, `publishedSensorNoiseMultiplier`,
  `sensorAppliesToField`, `createInstalledSensor`, `activeSensors`,
  `duplicateActiveSensor`, `sensorNoiseMultiplier`, `sensorResidualCents`
  (`engine/info-sensors.ts:34-270`).
- Tools `buy_sensor` and `get_sensors` (`tools/registry/info-economy.ts:274-440`),
  the `SensorState` mirror (`tools/registry/info-records.ts:28-51`,
  `engine/state/sensing-state.ts:17-43`).
- Irrigation band and advice (`engine/sensor-irrigation.ts:55-230`), drift
  accrual and its Night caller (`:96-150`, `engine/machinery-system.ts:690`),
  the recovery helpers (`:286-395`).
- Decision reach `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts:293-355`),
  gate helper (`tools/registry/field-work-irrigation-gates.ts:32-140`),
  `checkIrrigationFeasibility` (`engine/water-rights.ts:643`).
- Settlement `settleVariableIrrigation` (`engine/variable-irrigation.ts:100-124`)
  and the irrigation completion posting (`water-rights.ts:1740-2034`).
- NAV `sensorCapitalCents` (`scoring.ts:385-405`).

## What could not be verified

- Any runtime behaviour: whether a seeded run buys a probe, whether the advice
  materially changes water use or yield, the realised payoff. Source reads
  establish the dead ends; they cannot prove a dispatcher path succeeds.
- Whether an optimal probe count pays back its 24,000c.
- Full invariant behaviour for sensing state (read, not executed).

## Commands / queries used

```text
SENSOR_CATALOG|publishedSensorNoiseMultiplier|sensorAppliesToField|createInstalledSensor
duplicateActiveSensor|sensorNoiseMultiplier|activeSensors|sensorResidualCents
buy_sensor|get_sensors|MAX_SENSORS|toSensorState
sensorIrrigationAdvice|moistureNoiseMultiplier|advanceSensorDriftNight|recalibrateSensor
sensorRecalibrationAction|recalibrate_sensor|SENSOR_RECALIBRATION_ENABLING_TOOL
schedule_irrigation|assertIrrigationOrderGates|checkIrrigationFeasibility
settleVariableIrrigation|sensorCapitalCents
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all five findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (SM-01 published band reaches advice, catalog price authority, NAV residual) were re-checked; the "duplicateActiveSensor has no caller" caveat is stale at current source (`info-economy.ts:331`) |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
