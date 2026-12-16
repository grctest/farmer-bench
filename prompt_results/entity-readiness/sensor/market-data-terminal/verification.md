# Verification record: market data terminal

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/info-sensors.ts` (`SENSOR_CATALOG` `:34-90`; `createInstalledSensor` `:147`; `sensorNoiseMultiplier` `:203`; `marketSensorMultiplier` `:259`; `sensorResidualCents` `:272`)
- `src/farmbench/tools/registry/info-economy.ts:290-380`
- `src/farmbench/tools/registry/info-advice.ts:192-196`, `:547-549`, `:774`
- `src/farmbench/engine/scoring.ts:370`

## Limits

- No 365-day run proves repeatability or economics; the advice-band effect was traced, not measured.
