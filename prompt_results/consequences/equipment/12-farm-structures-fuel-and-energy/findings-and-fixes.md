# Findings and fixes — farm structures, fuel and energy

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was traced in the covered seams.

## High

None. Prior High findings F-12-01 (fuel quality) and F-12-02 (tank leak) are superseded by implemented seams; residuals are tracked as Medium findings below.

## Medium

### F-12-11 — Fuel exit-gate and quality stamp lack traced outlet callers

Severity: Medium.
Finding: `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate` (contamination refusal + winter-grade mismatch),
`src/farmbench/engine/fuel-pricing.ts#fuelLotCollateralValueCents` (contaminated diesel pledges zero) and
`src/farmbench/engine/machinery.ts#stampMachineFuelQuality` exist with correct refusal semantics, but no caller in
sale, burn, collateral, custom-hire, feed-diversion or insurance paths was traced to them in this source-only pass.
They are helper-only refusal seams until wired.
Fix: consume `fuelLotExitGate` in `src/farmbench/engine/machinery.ts#machineFuelBurnL`,
`src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` and each diesel outlet, and `fuelLotCollateralValueCents`
in the collateral path; or document the wired outlets with exact callers.
Positive regression: burn/sell contaminated diesel → refusal with code, no state change, no charge.
Negative regression: burn/sell clean winter diesel → allowed, single settlement, replay posts once.

### F-12-12 — Tank-leak containment/cleanup cost posting lacks a traced ledger caller

Severity: Medium.
Finding: `src/farmbench/engine/fuel-pricing.ts#fuelTankLeakSettlement` computes once-only litres, containment
(850c/L) and cleanup (1,200c/L) with restore-without-history semantics, and
`src/farmbench/engine/machinery-system.ts#applyYardTankLeak` posts the physical quantity loss Nightly, but no caller
posting the containment/cleanup cents through `src/farmbench/engine/ledger.ts#postLedgerEntry` with an idempotency
key was traced.
Fix: post both cost legs via `postLedgerEntry` keyed by tank id + year + day, preserving the contamination stamp until
remediation.
Positive regression: leaking tank Night → quantity falls and exactly one cost entry posts.
Negative regression: intact tank Night → no quantity change and no cost entry across replay.

## Low

### F-12-13 — `scheduleFuelDelivery` anchor is module-private, not an export

Severity: Low.
Finding: the prompt anchor `scheduleFuelDelivery` resolves to a module-private helper in
`src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`, consumed by the public
`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` path. Documentation-only anchor drift.
Fix: correct the anchor display or re-export the helper; no behavior change.
Positive regression: cited anchor resolves to the live seam. Negative regression: none (documentation-only).

## Resolved since prior audit

- F-12-01 (fuel quality, was High): RESOLVED — contamination stamp, `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate`,
  `src/farmbench/engine/fuel-pricing.ts#fuelLotCollateralValueCents`,
  `src/farmbench/engine/fuel-pricing.ts#tankLeakLossLitres`,
  `src/farmbench/engine/fuel-pricing.ts#fuelTankLeakSettlement` and
  `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` now exist; residual outlet wiring is tracked as F-12-11.
- F-12-02 (tank leak, was High): RESOLVED — `src/farmbench/engine/machinery.ts#fuelTankLeakLitres`,
  `src/farmbench/engine/machinery.ts#applyFuelTankLeakReserve` and Night caller
  `src/farmbench/engine/machinery-system.ts#applyYardTankLeak` implement the condition-to-reserve path with
  idempotency guard and value-proportional lot write-down.
- F-12-03 (machine fire, was Medium): RESOLVED — `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`,
  `src/farmbench/engine/machinery.ts#applyMachineFireDamage`,
  `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss` and
  `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` implement ignition, damage, loss and
  once-per-fire cleanup with a refusal path.
- F-12-04 (greenhouse fault self-clear, was Low): RESOLVED —
  `src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS` (1,500c) posts a priced
  residual debit so waiting out a fault is strictly worse than servicing.

## Verified as current (not findings)

- Storm/flood damage, stamps, clamps, sandbagging (`#applyStructureWeatherDamage`, `#applyFloodAssetExposure`,
  `#protectAssetsFromFlood`, `#SANDBAGGING_COST_CENTS`, `#MAX_STORM_STRUCTURE_DAMAGE_PCT`,
  `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `#STRUCTURE_DAMAGE_EVENT_IDS`).
- Failed-bin spoilage at settlement (`#failedStorageSpoilageFactor` via market-system caller).
- Barn capacity loss and shed lay-up cover (`#barnCapacityLossHead`, `#FAILED_BARN_CAPACITY_LOSS_HEAD`,
  `#layUpCoverActive`, `#SHED_SQ_FT_PER_IMPLEMENT`, `#HOUSING_SQ_FT_PER_HEAD`).
- Fuel quote, burn, reserve floor, bulk tiers (`#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`,
  `#FUEL_TANK_RESERVE_L`, `#fuelBulkDiscountRate`, `#DIESEL_PRICE_CENTS_PER_L`).
- Storage explosion/combustion Night chain (`#applyStorageExplosion`, `#applyStorageCombustionNight`,
  `#authorizeStorageEntry`).
- Protected cultivation and greenhouse climate (`#PROTECTED_STRUCTURES`, `#advanceProtectedNight`,
  `#protectedYieldFactor`, `#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`,
  `#greenhouseToolEntries`, `#POWER_LOAD_SHEDDING_MODE`).
- Power, generator, automation load, outage, export (`#powerAvailable`, `#generatorUsable`,
  `#installedAutomationLoadKw`, `#lowGeneratorReserveAlert`, `#MAX_OUTAGE_DAYS`,
  `#GENERATOR_FAILED_CONDITION_PCT`, `#settlePowerExport`, `#ENERGY_TECHNOLOGIES`, `#buildDigester`,
  `#settleEnergyContracts`).
- Incidents, repair, resale, settlement, NAV (`#INCIDENT_PLAYBOOKS`, `#openIncident`, `#respondToIncident`,
  `#advanceIncidentsNight`, `#applyPlaybookAssetEffect`, `#incidentAlerts`, `#repairStructureToolEntries`,
  `#structuresToolEntries`, `#resaleValueAtCondition`, `#auctionSettlement`, `#postLedgerEntry`, `#computeNav`,
  `#scoreFarmRun`, `#assertStateInvariants`, `#waterSystemStatus`).
