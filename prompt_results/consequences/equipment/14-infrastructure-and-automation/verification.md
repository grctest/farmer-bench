# Verification — infrastructure and automation

All checks source-derived; runtime not re-probed.

| # | Claim | Check | Result |
|---|---|---|---|
| V1 | Infrastructure kinds are a closed published set | `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:161`) | Pass (source-verified) |
| V2 | Night failure/inspection is live | `advanceInfrastructureNight` (`:3093`) called from `runNightAutomations` (`automation.ts:501`) | Pass (source-verified) |
| V3 | Failed assets derate persisted field service | `applyInfrastructureServiceDerates` (`infrastructure-service.ts:259`), `drainageAssetServiceFactor` (`:212`) | Pass (source-verified) |
| V4 | Field work is gated by failed access assets | `infrastructureFieldGate` (`:319`), `infrastructureBlocksField` (`infrastructure-assets.ts:1216`) | Pass (source-verified) |
| V5 | Overdue days survive year boundary | `infrastructureOverdueDays` uses `(yearIndex-origin)*365 + day - dueDay` (`:103-115`) | Pass (source-verified) |
| V6 | Pump/well failure blocks irrigation and stock water | `pumpDependentOrdersGate` (`:2587`) → `field-work-irrigation-gates.ts:46`, `water-operations.ts:269` | Pass (source-verified) |
| V7 | Drainage runoff persists and is readable | `stampDrainageRunoff` (`:2630`, caller `:3247`), `drainageRunoffStampsFor` (`:2700`) | Pass (source-verified) |
| V8 | Predation consumes fence/gate failure | `predationRisk` (`predation.ts:368-433`) reads no infrastructure state | **Fail** → F14-1 |
| V9 | Night predation prices tonight's decayed hygiene | `:699` uses pre-decay `state` | **Fail** → F14-2 |
| V10 | Backup-load status agrees with actual availability | `automationLoadWithinBackup` (`automation-assets.ts:289`) vs `powerAvailable` (`power-system.ts:215`) | **Fail** → F14-3 |
| V11 | Generator failure disables backup | `generatorInfrastructureFactor` (`power-system.ts:120`), `GENERATOR_FAILED_CONDITION_PCT = 20` (`:108`) | Pass (source-verified) |
| V12 | Sensor drift has a priced recovery | `advanceSensorDriftNight` (`sensor-irrigation.ts:96`), `recalibrateSensor` (`:286`), `SENSOR_RECALIBRATION_COST_CENTS = 3_500` (`:42`) | Pass (source-verified) |
| V13 | Load shedding is one published policy | `POWER_LOAD_SHEDDING_MODE = 'skip_all'` (`power-system.ts:730`) | Pass (source-verified) |

## Year-boundary assertions (source-derived)

- Infrastructure `conditionPct`, `failed`, `dueDay`, `registeredYearIndex`/`lastInspectedYearIndex` are persisted asset fields; rollover does not clear them, and overdue math is absolute.
- `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor` are re-derived from assets, not reset.
- Predation events, bedding condition and pest count persist on `HerdState.predation`.
- Sensor drift persists on `SensorState.drift` with `lastDriftYearIndex/Day` (`sensor-irrigation.ts:127-128`).

## Replay idempotency

- Sensor drift accrual is stamped once per day and skips when `elapsed <= 0` (`sensor-irrigation.ts:120-122`).
- Pump-exposure notices use a per-field/day id (`infrastructure-assets.ts:2737`).
- Runoff stamps are FIFO-capped (`MAX_DRAINAGE_RUNOFF_STAMPS`, `:2675`).

## Not verified

- Solar/wind/digester generation and decommission settlement (`ENERGY_TECHNOLOGIES`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue`) were not traced end to end.
- Whether `moistureNoiseMultiplier` and `sensorNoiseMultiplier` double-apply on one advice path (probe candidate).
- Per-seed failure draws and predation outcomes.
- No tests, lint, typecheck, `lat check` or providers were run.
