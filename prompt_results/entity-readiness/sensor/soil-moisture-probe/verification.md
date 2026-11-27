# Verification record — `soil_moisture_probe`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `SENSOR_CATALOG` `soil_moisture_probe` row | present | `engine/info-sensors.ts:48–58` |
| `createInstalledSensor`, `sensorAppliesToField` | present | `info-sensors.ts:119/111` |
| `sensorDefinition`, `sensorNoiseMultiplier`, `sensorResidualCents` | present | `info-sensors.ts:102/161/224` |
| `toSensorState` bridge | present | `tools/registry/info-records.ts:28` |
| `sensorIrrigationAdvice`, `moistureNoiseMultiplier` | present | `engine/sensor-irrigation.ts:65/31` |
| `schedule_irrigation` live caller | present | `tools/registry/crop-animal-expansion.ts:280` |
| `assertIrrigationOrderGates` → `checkIrrigationFeasibility` | present | `tools/registry/field-work-irrigation-gates.ts:32/70` |
| `settleVariableIrrigation`, `withIrrigationSettlement` | present with live caller | `engine/variable-irrigation.ts:99/129`; `water-rights.ts:1200` |
| `buy_sensor`, `get_sensors`, `infoEconomyToolEntries` | present once each | `tools/registry/info-economy.ts:259/381/255` |
| Duplicate-install guard | **absent** (SM-01) | `info-economy.ts:312–354` |
| Enabling-tool hint on `schedule_irrigation` | **absent** (SM-03) | `crop-animal-expansion.ts:320–329` |

## Evidence classes

- **source-verified**: every symbol row and arithmetic above.
- **committed-artifact**: design docs/CHANGELOG as dated intent.
- **runtime-probed**: none.
- **historical**: prior audits not used for status.

## Arithmetic sanity (source-derived, not runtime)

- Published band: `noise = 1 − 0.62 = 0.38` mapped to `accuracy`; `moistureNoiseMultiplier ≈ 1.2 − 0.38 = 0.82`; `errorMm = ±12 × 0.82 ≈ ±9.84 mm`. Without a probe the band is ±12 mm.
- Two probes on one field multiply `0.62 × 0.62 = 0.3844` in the info seam (floored at 0.15) — the SM-01 stacking effect.
- Purchase 24,000¢ plus 1.5 owner-hours; NAV residual `sensorResidualCents('soil_probe') = 24,000¢`, so no asset mint.
- No fixed-seed 365-day run, duplicate-install probe or second-season replay was executed; terminal economics are **not verifiable**.
