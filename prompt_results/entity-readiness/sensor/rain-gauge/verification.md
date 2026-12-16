# Verification record: rain gauge

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/info-sensors.ts` (`SENSOR_CATALOG` `:34-90`; `sensorAppliesToField` `:135`; `createInstalledSensor` `:147`; `duplicateActiveSensor` `:189`; `sensorNoiseMultiplier` `:203`; `sensorKindsForFocus` `:222`; `scoutingSensorMultiplier` `:237`; `sensorResidualCents` `:272`)
- `src/farmbench/tools/registry/info-economy.ts:290-380`
- `src/farmbench/tools/registry/field-work.ts:848`
- `src/farmbench/engine/scoring.ts:370`

## Limits

- No 365-day run proves repeatability or economics.
