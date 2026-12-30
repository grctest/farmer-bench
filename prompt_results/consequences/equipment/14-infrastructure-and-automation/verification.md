# Verification

Source-derived verification of `prompts/consequences/equipment/14-infrastructure-and-automation.md` on 2026-12-28 against the current tree.

## Evidence class and non-re-probe statement

- **No runtime probe was authorized or performed.**
- No tests, lint, typecheck, `lat check`, full checks or live provider calls were run.
- No `bun test`, no fixed-seed dispatcher probe, no 730-day run.
- Every behavioural assertion in this report is **source-verified** by reading the current `src/` and `lat.md/`; no **runtime-probed** claim is made.
- Prior `prompt_results/` in this folder (a static-reference stub) was treated as historical only.

## Documentation read

Non-test Markdown under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md` were read. The authoritative implementation map used was `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md`; domain docs read for context included `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/precision-agronomy.md`, `lat.md/enterprise-economics.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/finance-night.md` and `lat.md/scoring.md`.

## Source anchors resolved (source-verified)

| Anchor | File | Resolved | Notes |
|---|---|---|---|
| `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `InfrastructureState`, `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureBlocksField`, `failedInfrastructureKinds`, `MAX_INFRASTRUCTURE_ASSETS`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood` | `src/farmbench/engine/infrastructure-assets.ts` | yes | 3,601 lines; symbols present |
| `infrastructureServiceFactor`, `fieldInfrastructureServiceFactor`, `drainageAssetServiceFactor`, `DRAINAGE_ASSET_KINDS`, `infrastructureOverdueDays`, `infrastructureDueDay`, `infrastructureFailureCode`, `infrastructureFieldGate`, `STRUCTURE_FAILED_CONDITION_PCT`, `INFRASTRUCTURE_SERVICE_DERATES` | `src/farmbench/engine/infrastructure-service.ts` | yes | 362 lines |
| `setDrainageBlocked`, `setDrainageOutlet`, `controlledDrainageRetention`, `waterOpsAlerts` | `src/farmbench/engine/water-operations.ts` | yes | 1,185 lines |
| `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW` | `src/farmbench/engine/automation-profiles.ts` | yes | 196 lines |
| `buyAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `useAutomationAsset`, `chargeAutomationAnnualMaintenance`, `automationAssetConditionAlerts`, `automationLoadWithinBackup`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT` | `src/farmbench/engine/automation-assets.ts` | yes | 871 lines |
| `runNightAutomations` | `src/farmbench/engine/automation.ts` | yes | called by `scheduler/index.ts` |
| `applyAutomationEffect`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `AUTO_FEED_KG_PER_HEAD` | `src/farmbench/engine/automation-effects.ts` | yes | 1,046 lines |
| `SENSOR_CATALOG`, `createInstalledSensor`, `duplicateActiveSensor`, `activeSensors`, `sensorNoiseMultiplier`, `publishedSensorNoiseMultiplier`, `sensorResidualCents`, `marketSensorMultiplier` | `src/farmbench/engine/info-sensors.ts` | yes | 284 lines |
| `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM` | `src/farmbench/engine/sensor-irrigation.ts` | yes | 467 lines |
| `powerAvailable`, `advancePowerNight`, `reportGridOutage`, `generatorUsable`, `lowGeneratorReserveAlert`, `installedAutomationLoadKw`, `MAX_OUTAGE_DAYS`, `GENERATOR_FAILED_CONDITION_PCT` | `src/farmbench/engine/power-system.ts` | yes | 937 lines |
| `ENERGY_TECHNOLOGIES`, `convertFieldToEnergy`, `energyKwhForDay`, `settleEnergyContracts`, `windResourceMultiplier`, `buildDigester`, `settleBiogasRevenue`, `applyDigestate`, `digesterNavDeltaCents` | `src/farmbench/engine/diversified-enterprises.ts` | yes | 1,931 lines |
| `predationRisk`, `advancePredationNight`, `registerPredation`, `assignGuardian`, `installPredatorControl`, `predationAlerts`, `checkBarnHygiene` | `src/farmbench/engine/predation.ts` | yes | 1,192 lines |
| `drainageRunoffStampsFor`, `pumpDependentOrdersGate`, `OFF_FARM_SPREAD_SCOPE` | `src/farmbench/engine/infrastructure-assets.ts` | yes | present |
| `SENSOR_DRIFT_ACCRUAL_PER_DAY`, `accrueSensorDrift`, `recalibrateSensor` | `src/farmbench/engine/sensor-irrigation.ts` | yes | present |
| `POWER_LOAD_SHEDDING_MODE` | `src/farmbench/engine/power-system.ts` | yes | `'skip_all'` |
| `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS` | `src/farmbench/engine/greenhouse-climate.ts` | yes | 1,500 |
| `infrastructureToolEntries` | `src/farmbench/tools/registry/infrastructure.ts` | yes | tool orders 59.91–61 |
| `advancedSystemsToolEntries` | `src/farmbench/tools/registry/advanced-systems.ts` | yes | present |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes | fan-in via `observe-views.ts` |
| `runTick` | `src/farmbench/engine/tick.ts` | yes | present |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | yes | present |
| `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | yes | present |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | yes | present |

Additional symbols verified beyond the prompt's list:

- `src/farmbench/engine/infrastructure-assets.ts#stampDrainageRunoff`, `#applyPumpDependentOrderExposure`, `#floodRunoffExposureBonusPct`, `#applyStorageCombustionNight`, `#advanceInfrastructureNight`, `#assertInfrastructureState`.
- `src/farmbench/engine/automation-assets.ts#automationServiceObservation`, `#automationRuleAssets`, `#AUTOMATION_EXCHANGE_CAPABILITIES`.
- `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor`, `#derivePowerAvailabilityFactor`, `#generatorNightFuelLitres`, `#powerLoadSheddingPolicy`, `#settlePowerExport`.
- `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight`, `#moistureNoiseMultiplier`, `#sensorRecalibrationEffect`, `#sensorRecalibrationAction`.
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `#stormTileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout`.
- `src/farmbench/engine/scoring.ts#sensorCapitalCents`, `#automationCapitalCents`, `#uptimeConditionAdjustment`.
- `src/farmbench/engine/systems.ts#settleEnergyAtYearEndNight` (year-end energy pass).
- `src/farmbench/engine/farm-security.ts#theftExposureFactor`, `#theftUpliftForKind`.

## Caller-chain checks (source-verified)

| Chain | Verified |
|---|---|
| `runNightAutomations` → `advanceInfrastructureNight` → `applyInfrastructureServiceDerates` → `field.drainage.assetServiceFactor` | yes (`automation.ts:574`, `scheduler/index.ts:2326`) |
| `runNightAutomations` → `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`, rule evaluation, `advancePowerNight` | yes |
| `advanceInfrastructureNight` → `applyPumpDependentOrderExposure` → `pumpDependentOrdersGate` | yes |
| `applyInfrastructureServiceDerates` → `fieldInfrastructureServiceFactor` / `drainageAssetServiceFactor` → `effectiveDrainageCoefficientMmPerDay` | yes |
| `infrastructureBlocksField` / `infrastructureFieldGate` → `scheduler/index.ts` gates; `structures.ts` | yes |
| `manage_water_ops` → `setDrainageBlocked` / `setDrainageOutlet` → `effectiveDrainageCoefficientMmPerDay` / `stormTileBlowoutProbability` | yes |
| `schedule_irrigation` → `sensorIrrigationAdvice` → `createIrrigateWorkOrder` → `crop-zone-commit` (`irrigate_run` writes `effectData.mm`) | yes |
| `advanceSensorDriftNight` called from `machinery-system.ts:734` | yes |
| `lowGeneratorReserveAlert`, `automationAssetConditionAlerts`, `predationAlerts`, `waterOpsAlerts` in `observe-views.ts#alertFanIn` | yes |
| `settleEnergyContracts` called by `settleEnergyAtYearEndNight` (systems) and by `diversification.ts` tool | yes |
| `settleBiogasRevenue` called only by `diversification.ts` tool (no year-end caller) | yes (gap F7) |

## Replay and year-boundary assertions (source-derived, not executed)

1. **No year reset**: condition, `failed`, `lastInspectedYearIndex`, `outletBlocked`, `runoffStamps`, `sensor.drift`, `outageDaysRemaining`, `automation.conditionPct` are plain state fields with no year-boundary clear in the code.
2. **Overdue continues across years**: `infrastructureOverdueDays` uses `(yearIndex − origin) * 365 + day − dueDay`.
3. **Notices re-arm**: `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` compare against the current year index, so a new year re-emits until the asset is repaired.
4. **Annual maintenance re-charges** on the first Night of a new year (`lastMaintenanceYearIndex !== clock.yearIndex`).
5. **Energy settlement re-arms** for the new year (`lastSettledYearIndex !== clock.yearIndex` and `energySettlementOnceKey(site, year)`).
6. **Replay of a repair** after condition 100 and not failed returns `PRECONDITION_FAILED` / `NO_REPAIR_NEEDED`, so no double charge.
7. **Replay of a recharge / settlement** is blocked by ledger once keys and per-site/per-asset year stamps.
8. **Invariant sweep** `assertInfrastructureState` validates all inspected fields; `assertPowerAvailabilityParity` (invariants-extra) checks the opt-in power availability bucket.

## Unresolved / not verifiable

- **No runtime probe**, so the actual NAV/cash impact of a 365- or 730-day neglected vs. maintained run is unknown.
- A fixed-seed dispatcher probe would require explicit operator authorization (not granted per the prompt).

## Summary

- Source anchors checked: all prompt anchors resolve; 0 missing.
- Behavioural findings recorded: 10 (2 High, 6 Medium, 2 Low).
- Runtime probes: 0.
