# Verification record: farm weather station

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/info-sensors.ts` (`SENSOR_CATALOG` `:34-90`; `sensorNoiseMultiplier` `:203`; `weatherSensorMultiplier` `:252`; `sensorResidualCents` `:272`)
- `src/farmbench/tools/registry/info-economy.ts:290-380`
- `src/farmbench/tools/registry/info-advice.ts:192-196`, `:547`
- `src/farmbench/tools/registry/observe.ts:540`
- `src/farmbench/engine/imagery.ts:171`
- `src/farmbench/engine/sensor-irrigation.ts:275-283`, `:326`
- `src/farmbench/engine/scoring.ts:370`

## Limits

- No 365-day run proves repeatability or economics; forecast-band effects were traced, not measured.
