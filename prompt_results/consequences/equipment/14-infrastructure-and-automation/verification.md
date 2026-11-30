# Verification — infrastructure and automation

Runtime behavior was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers
were run. No public-dispatcher probe was authorized. All claims are source-derived only; source derivation proves
seam structure, never dispatcher-path success.

## Source checks performed

- Read the current prompt file, `prompts/consequences/README.md`, every non-test Markdown file directly under
  `lat.md/`, plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Read current infrastructure, service, water-operations, automation (profiles, assets, Night, effects),
  info-sensors, sensor-irrigation, power-system, diversified-enterprises, predation, greenhouse-climate and the
  infrastructure/advanced-systems tool registries.
- Grep-verified every cited `src/...#symbol`: all resolve except the three open findings (runoff callers/refusal,
  drift/recalibrate wiring, generator asset link) plus the not-run probe placeholder in gate 10.

## Symbols verified (definition + caller where stated)

`INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`,
`applyInfrastructureConstruction`, `infrastructureBlocksField`, `failedInfrastructureKinds`,
`MAX_INFRASTRUCTURE_ASSETS`, `drainageRunoffStampsFor` (definition only), `pumpDependentOrdersGate`,
`OFF_FARM_SPREAD_SCOPE`, `infrastructureServiceFactor`, `fieldInfrastructureServiceFactor`,
`drainageAssetServiceFactor`, `DRAINAGE_ASSET_KINDS`, `infrastructureOverdueDays`, `infrastructureDueDay`,
`infrastructureFailureCode`, `infrastructureFieldGate` (scheduler consumers), `STRUCTURE_FAILED_CONDITION_PCT`,
`INFRASTRUCTURE_SERVICE_DERATES`, `setDrainageBlocked`, `setDrainageOutlet`, `controlledDrainageRetention`,
`waterOpsAlerts`, `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW`,
`buyAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `useAutomationAsset`,
`chargeAutomationAnnualMaintenance`, `automationAssetConditionAlerts`, `automationLoadWithinBackup`,
`AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `runNightAutomations`, `applyAutomationEffect`,
`AUTO_IRRIGATION_UNIFORMITY_GAIN`, `AUTO_FEED_KG_PER_HEAD`, `SENSOR_CATALOG`, `createInstalledSensor`,
`duplicateActiveSensor`, `activeSensors`, `sensorNoiseMultiplier`, `publishedSensorNoiseMultiplier`,
`sensorResidualCents`, `marketSensorMultiplier`, `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM`,
`SENSOR_DRIFT_ACCRUAL_PER_DAY` (definition only), `accrueSensorDrift` (definition only),
`recalibrateSensor` (definition only), `powerAvailable`, `advancePowerNight`, `reportGridOutage`,
`generatorUsable`, `lowGeneratorReserveAlert`, `installedAutomationLoadKw`, `MAX_OUTAGE_DAYS`,
`GENERATOR_FAILED_CONDITION_PCT`, `POWER_LOAD_SHEDDING_MODE`, `ENERGY_TECHNOLOGIES`, `convertFieldToEnergy`,
`energyKwhForDay`, `settleEnergyContracts`, `windResourceMultiplier`, `buildDigester`, `settleBiogasRevenue`,
`applyDigestate`, `digesterNavDeltaCents`, `predationRisk`, `advancePredationNight`, `registerPredation`,
`assignGuardian`, `installPredatorControl`, `predationAlerts`, `checkBarnHygiene`, `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS`,
`infrastructureToolEntries`, `advancedSystemsToolEntries`, `buildObservation`, `runTick`, `postLedgerEntry`,
`computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Condition, failed/overdue stamps, blockage, escape liability, drift values, outage debt and damaged output persist
  by the same fields across the 365/366-day boundary; no reset writer was located.
- Inspection/repair, maintenance, energy and liability settlements carry once-only shapes guarded by invariants.
- Structural readings only, not runtime proofs.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 days for year-boundary claims). No authorized probe.

## Explicitly unverified

- Runtime success of any dispatcher path (not probed).
- Flood/Night callers and outlet refusal for `drainageRunoffStampsFor` (F-14-11).
- Night accrual and tool wiring for `accrueSensorDrift`/`recalibrateSensor` (F-14-12).
- Generator asset-linked spill/fire mutation (F-14-13).
- Numeric bounds beyond quoted clamps; behavior under retry/replay storms.
