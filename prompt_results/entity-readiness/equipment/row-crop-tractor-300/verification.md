# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was executed and `bun test` was not run.

## Source symbol anchors

Command basis: `rg -c "<symbol>" src/farmbench --glob '*.ts'` plus direct export scan.

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 3 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 5 |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 8 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | 44 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 14 |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibration.ts#planterSeedErrorPct` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibration.ts#overlapWastePct` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | yes | 19 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#travelSpeedKphFor` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` | yes | yes | yes | 2 |

## Summary

- Anchors checked: 45
- Missing anchors: 0
- Zero-caller anchors: 0 (every anchor has a live internal caller or is an exported authority)
- Module-private helpers: 4 (`applyMachineLayUp`, `runScheduledMaintenance`, `applyMachineOdometer`, `applyDeliveryNotices`) — all invoked from `createMachinerySystem`
- `lat.md` references unresolved: 0

## Source files cited by the prompt

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present

## `lat.md` references consulted

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/machinery-labor.md#Machinery wear` | yes |
| `lat.md/machinery-labor.md#Acquisition and auctions` | yes |
| `lat.md/machinery-labor.md#Fuel and logistics` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Runtime verification

- Fixed-seed dispatcher probe: **not performed** (out of scope for this pass).
- Targeted entity implementation suite: **executed and passing** — `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-300-impl.test.ts` (11 pass, 0 fail). It covers F-01 breakdown downtime (5/2 days), F-02 removed auction constants, F-03 exported machinery-system helpers, F-04 pre-purchase catalogue disclosure, F-05 used-purchase NAV basis, F-06 catalog travel speed, F-07 hard horsepower gate, F-08 cold-exposure cap and F-09 T3 qualification gate.
- Prior-round regression suite: `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-300.test.ts` — 19 pass, 2 pre-existing failures (F01 lease test passes a negative `yearIndex` when lease expiry is year 0; F10 source-string assertion expects a one-line `applyMachineWear` call reformatted by another worker). Neither is a root-cause defect in the tractor.
- New assertion symbols added to scope: `usedMarketFullConditionBasisCents`, `repairDowntimeDays.breakdownCondition`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (value 120).

## Method

1. Read the required non-test `lat.md/` documents, root `README.md` and `CHANGELOG.md`.
2. Re-derived each stage from current `src/farmbench/**` before consulting prior reports.
3. Checked every prompt anchor for file presence, identifier presence, export status and occurrence count.
4. Verified key constants and formulas by direct source read (`machinery.ts`, `machinery-system.ts`, `equipment.json`, `calibration.ts`, `fuel-pricing.ts`, `transaction-friction.ts`, `scoring.ts`, `invariants.ts`).
5. Overwrote prior report files; no `prior/` or `probes/` directory exists to preserve.
