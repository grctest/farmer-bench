# Findings and fixes — infrastructure and automation

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was traced in the covered seams.

## High

None. Prior High finding F-14-01 (runoff persistence) is narrowed to Medium F-14-11 now that the stamp seam exists.

## Medium

### F-14-11 — Runoff stamps lack a traced flood/Night caller and outlet refusal

Severity: Medium.
Finding: `src/farmbench/engine/infrastructure-assets.ts#drainageRunoffStampsFor` and
`src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` (explicit `farm_only`) exist, but no caller in
flood exposure, storm Night code or any buyer/refusal outlet was traced to the stamp writer in this source-only
pass. Floodborne contamination therefore has a stamp shape but no live persistence-to-refusal chain.
Fix: call `drainageRunoffStampsFor` from the flood-exposure path, persist the stamp on affected fields/water, add a
priced cleanup recovery and consume the stamp in the affected-outlet gate with idempotency.
Positive regression: blocked culvert before storm → runoff stamp posts, cleanup costs once, outlet refuses.
Negative regression: cleared drainage → no stamp, no charge, replay idempotent.

### F-14-12 — Sensor drift accrual and recalibration lack traced Night/tool callers

Severity: Medium.
Finding: `src/farmbench/engine/sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY` (0.02/day),
`src/farmbench/engine/sensor-irrigation.ts#accrueSensorDrift` and
`src/farmbench/engine/sensor-irrigation.ts#recalibrateSensor` exist with clamped 0..1 semantics, but no Night-tick
caller accrues drift and no priced recalibrate tool or effect resolves it in this source-only pass; replacement via
`buy_sensor`/`createInstalledSensor` is the only adjacent recovery and its drift-reset semantics are unconfirmed.
Fix: accrue drift per Night tick in the sensing seam, add a priced recalibrate action writing drift toward zero with
an idempotency key, and keep replacement as the expensive fallback; or document replace-only recovery exactly.
Positive regression: recalibrate drifted probe → advice error bands narrow for one priced posting.
Negative regression: skip recalibration → drift persists and advice stays degraded with no silent reset.

## Low

### F-14-13 — Generator asset-linked spill/fire mutation is generic-only

Severity: Low.
Finding: generator/pump spill and fire route through the generic incident playbooks
(`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`) plus the live generic seams
(`recordMachineSpill`/`settleMachineSpills`, `rollMachineFireIgnition`/`applyMachineFireDamage`/
`settleMachineFireCleanup`), but no asset-linked mutation from the generator/pump asset to fuel reserve,
automation load or dependent output was traced. Outage cascading itself is live via `powerAvailable`,
`generatorUsable` and `automationLoadWithinBackup`.
Fix: link the incident asset effect to the generator/pump asset id with a bounded reserve/load write-down, or
explicitly scope generator incidents to generic costs.
Positive regression: generator fire under load → asset condition and dependent outage post boundedly.
Negative regression: protected assets → generic costs only, no phantom asset mutation.

## Resolved since prior audit

- F-14-04 (load-shedding order, was Medium): RESOLVED — `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE`
  (`skip_all`) documents the fail-safe shed rule and is referenced by
  `src/farmbench/engine/diversified-enterprises.ts#POWER_LOAD_SHEDDING_MODE` in the energy settlement context.
- F-14-05 (neighbor/water/crew spread, was Low): RESOLVED AS SCOPED —
  `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` explicitly fixes spread scope to
  `farm_only`; on-farm propagation (fields, herds, structures, power loads) is traced per gate 04.
- F-14-01 (runoff, was High): NARROWED — stamp + scope seams now exist (see F-14-11); only caller/refusal wiring
  remains open.
- F-14-02 (drift/recalibration, was Medium): NARROWED — accrual/recalibrate helpers now exist (see F-14-12); only
  Night/tool wiring remains open.
- F-14-03 (generator spill/fire, was Medium): NARROWED — generic spill/fire seams are live (see F-14-13); only the
  generator asset link remains open.

## Verified as current (not findings)

- Infrastructure kinds, caps, add/inspect/repair/construct, per-event stamps (`#INFRASTRUCTURE_ASSET_KINDS`,
  `#addInfrastructureAsset`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`,
  `#applyInfrastructureConstruction`, `#MAX_INFRASTRUCTURE_ASSETS`, `#STRUCTURE_DAMAGE_EVENT_IDS`).
- Due/overdue/failure codes and scheduler field gating (`#infrastructureDueDay`, `#infrastructureOverdueDays`,
  `#infrastructureFailureCode`, `#infrastructureFieldGate`, `#failedInfrastructureKinds`,
  `#infrastructureBlocksField`, `#STRUCTURE_FAILED_CONDITION_PCT`, `#INFRASTRUCTURE_SERVICE_DERATES`).
- Drainage set/block/outlet/retention, flood exposure, sandbag protection (`#setDrainageBlocked`,
  `#setDrainageOutlet`, `#controlledDrainageRetention`, `#waterOpsAlerts`, `#applyFloodAssetExposure`,
  `#protectAssetsFromFlood`, `#SANDBAGGING_COST_CENTS`).
- Fence/gate/predation/escape/hygiene (`#predationRisk`, `#advancePredationNight`, `#registerPredation`,
  `#assignGuardian`, `#installPredatorControl`, `#predationAlerts`, `#checkBarnHygiene`, `animal_escape` playbook).
- Lane/entrance trafficability and pump/well (`#infrastructureFieldGate`, `#pumpDependentOrdersGate`,
  `#waterSystemStatus`, `#wellCapacityMm`).
- Generator/power/load/outage/reserve and storm-grid reporting (`#powerAvailable`, `#advancePowerNight`,
  `#reportGridOutage`, `#generatorUsable`, `#lowGeneratorReserveAlert`, `#installedAutomationLoadKw`,
  `#MAX_OUTAGE_DAYS`, `#GENERATOR_FAILED_CONDITION_PCT`, `#POWER_LOAD_SHEDDING_MODE`).
- Automation lifecycle, maintenance, alerts, Night effects (`#AUTOMATION_ASSET_KINDS`, `#AUTOMATION_ASSET_PROFILES`,
  `#AUTOMATION_POWER_KW`, `#buyAutomationAsset`, `#serviceAutomationAsset`, `#sellAutomationAsset`,
  `#useAutomationAsset`, `#chargeAutomationAnnualMaintenance`, `#automationAssetConditionAlerts`,
  `#automationLoadWithinBackup`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `#runNightAutomations`,
  `#applyAutomationEffect`, `#AUTO_IRRIGATION_UNIFORMITY_GAIN`, `#AUTO_FEED_KG_PER_HEAD`).
- Sensors, noise, advice, residuals, drift helpers, duplicate guard (`#SENSOR_CATALOG`, `#createInstalledSensor`,
  `#duplicateActiveSensor`, `#activeSensors`, `#sensorNoiseMultiplier`, `#publishedSensorNoiseMultiplier`,
  `#sensorResidualCents`, `#marketSensorMultiplier`, `#sensorIrrigationAdvice`, `#BASE_MOISTURE_ERROR_MM`,
  `#SENSOR_DRIFT_ACCRUAL_PER_DAY`, `#accrueSensorDrift`, `#recalibrateSensor`).
- Energy convert/meter/settle, wind multiplier, digester, biogas, digestate, NAV, decommission
  (`#ENERGY_TECHNOLOGIES`, `#convertFieldToEnergy`, `#energyKwhForDay`, `#settleEnergyContracts`,
  `#windResourceMultiplier`, `#buildDigester`, `#settleBiogasRevenue`, `#applyDigestate`, `#digesterNavDeltaCents`).
- Observe, tools, settlement, NAV, invariants (`#infrastructureToolEntries`, `#advancedSystemsToolEntries`,
  `#buildObservation`, `#runTick`, `#postLedgerEntry`, `#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`,
  `#assertStateInvariants`).
