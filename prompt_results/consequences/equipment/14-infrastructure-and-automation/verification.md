# Verification — infrastructure and automation

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check
chains, live providers, or public-dispatcher calls were executed; no fixed-seed probe
was authorized. Every claim below is a source check.

## Source checks performed

- Read the prompt, `prompts/consequences/README.md` (10 gates, matrix columns,
  anti-disappearance/anti-laundering rules), root `README.md`/`CHANGELOG.md` headers,
  and sampled `lat.md/` design docs (`navigation.md`, `machinery-labor.md`,
  `land-water.md`).
- Read the infrastructure, automation, sensing, power and diversified-enterprise
  implementation before consulting any prior audit.
- Verified each cited `src/...#symbol` with directory-level content search and read
  the defining and calling sites; only real ids/symbols are cited.

## Symbols verified (live caller traced)

`INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `addInfrastructureAsset`,
`inspectInfrastructureAsset`, `repairInfrastructureAsset`,
`applyInfrastructureConstruction`, `applyStructureWeatherDamage`,
`applyFloodAssetExposure`, `protectAssetsFromFlood`, `infrastructureBlocksField`,
`failedInfrastructureKinds`, `drainageAssetServiceFactor`, `DRAINAGE_ASSET_KINDS`,
`infrastructureOverdueDays`, `infrastructureDueDay`, `infrastructureFailureCode`,
`infrastructureFieldGate`, `STRUCTURE_FAILED_CONDITION_PCT`,
`INFRASTRUCTURE_SERVICE_DERATES`, `SANDBAGGING_COST_CENTS`, `setDrainageBlocked`,
`setDrainageOutlet`, `controlledDrainageRetention`, `waterOpsAlerts`,
`wellCapacityMm`, `waterSystemStatus`, `predationRisk`, `advancePredationNight`,
`registerPredation`, `assignGuardian`, `installPredatorControl`, `predationAlerts`,
`checkBarnHygiene`, `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`,
`AUTOMATION_POWER_KW`, `buyAutomationAsset`, `serviceAutomationAsset`,
`sellAutomationAsset`, `useAutomationAsset`, `chargeAutomationAnnualMaintenance`,
`automationAssetConditionAlerts`, `automationLoadWithinBackup`,
`runNightAutomations`, `applyAutomationEffect`, `SENSOR_CATALOG`,
`createInstalledSensor`, `duplicateActiveSensor`, `activeSensors`,
`sensorNoiseMultiplier`, `sensorResidualCents`, `sensorIrrigationAdvice`,
`BASE_MOISTURE_ERROR_MM`, `buy_sensor`, `get_sensors`, `buy_automation`,
`service_automation`, `powerAvailable`, `advancePowerNight`, `reportGridOutage`,
`generatorUsable`, `lowGeneratorReserveAlert`, `installedAutomationLoadKw`,
`MAX_OUTAGE_DAYS`, `ENERGY_TECHNOLOGIES`, `convertFieldToEnergy`,
`energyKwhForDay`, `windResourceMultiplier`, `settleEnergyContracts`,
`buildDigester`, `settleBiogasRevenue`, `applyDigestate`, `digesterNavDeltaCents`,
`diversifiedDecommissionLiabilityCents`, `diversifiedDisposalProceedsCents`,
`retire_enterprise`, `infrastructureToolEntries`, `advancedSystemsToolEntries`,
`repair_infrastructure_asset`, `protect_flood_assets`, `refuel_generator`,
`repair_tile`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`,
`forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Condition, failure/overdue stamps, blockage, escape liability, drift, outage debt and
  damaged output persist with no wipe located; registration year anchors the overdue
  baseline; construct/maintenance/per-event stamps block duplicate effects.
- Replay safety rests on those stamps plus dispatcher idempotency (design-doc
  committed-artifact); energy settles once at day 365 on metered output.

## Seed and ruleset identity

Seeds 1/2/3, `standard` ruleset, observability `full`, herd detail, `baseline`
perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon (730 days for
year-boundary claims; `realism_v1` where zone/grid sensing matters). Runtime not
re-probed, so seed-indexed outcomes are asserted only as designed behavior.

## Unverified items

- Any runtime success, price level, or timing outcome (no probe authorized).
- The sensor-drift writer (no located setter; drift state and invariant verified only).
- Runoff contamination, sensor recalibration, load-shedding order, generator-specific
  spill/fire, neighbor/water-body spread, and flood-output outlet gates (symbols
  absent; findings F-14-01–05, not seams).
