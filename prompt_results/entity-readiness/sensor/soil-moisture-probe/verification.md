# Verification record: soil-moisture probe

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/info-sensors.ts` (`SENSOR_CATALOG` `:34-90`; `publishedSensorNoiseMultiplier` `:101`; `sensorAppliesToField` `:135`; `createInstalledSensor` `:147`; `duplicateActiveSensor` `:189`; `sensorNoiseMultiplier` `:203`; `sensorResidualCents` `:272`)
- `src/farmbench/engine/sensor-irrigation.ts` (`SENSOR_DRIFT_ACCRUAL_PER_DAY` `:70`; `accrueSensorDrift` `:78`; `advanceSensorDriftNight` `:101`; `moistureNoiseMultiplier` `:185`; `sensorIrrigationAdvice` `:239`; `recalibrateSensor` `:326`)
- `src/farmbench/tools/registry/info-economy.ts:290-380`
- `src/farmbench/engine/machinery-system.ts:675` (Night drift caller)
- `src/farmbench/engine/variable-irrigation.ts:101`
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#WATER_CALLER_INPUT_HANDLING`

## Limits

- No 365-day run proves repeatability or economics; the probe's water-saving effect was traced, not measured.
