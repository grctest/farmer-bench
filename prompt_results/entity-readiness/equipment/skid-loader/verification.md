# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No fixed-seed dispatcher probe was run; no `bun test`, full check chain or
live provider was used. No source, test, catalog, config or `lat.md/` file was
modified.

## Evidence classes used

- `source-verified` — checked directly in the current tree (all stage claims).
- `committed-artifact` — none relied on for current status.
- `runtime-probed` — none; execution reachability is not claimed.
- `historical` — prior report text, not used as evidence.

## Documents read

All non-test Markdown directly under `lat.md/` (59 files, excluding
`lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
`CHANGELOG.md`. Focus docs: `machinery-labor.md`, `catalog-domains.md`,
`catalog.md`, `catalog-loaders.md`, `land-water.md`, `weather.md`,
`crop-operations.md`, `finance.md`, `finance-night.md`, `scoring.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `tools.md`, `simulation.md`.

## Source anchors resolved

| Anchor | Present | Exported | Used by |
|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | bundle loader |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | schema + coverage |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | parser |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | machinery-system, tests |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | machinery-system, scheduler |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#machineBreakdownProbability` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | capability, configure, repair |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | capability, status |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | service gate, status |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | schedule_maintenance, Night |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | buy_machine |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | lease_machine |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | sell_machine |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | configure_machine, activation |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | machineRepairQuote |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | dealerRepairQuoteCents |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | repair_machine |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | valuation |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | valuation, NAV |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | settle_machine_auction |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | sell/auction |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | calibrate_equipment |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | calibrate_equipment |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | capability, status |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | risk |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | machinery-system |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | tick systems |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | no (private) | Night pass |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | no (private) | Night pass |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | no (private) | every-tick pass |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | tool + Night |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | storage/harvest |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | refuel |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | registry |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | yes | yes | registry |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | registry |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | registry |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | tick loop |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | all debits |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV/score |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | dispatcher post-invoke |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | schema aliasing |

Unexported helpers (`applyMachineLayUp`, `runScheduledMaintenance`,
`applyMachineOdometer`, `lay_up_machine` handler entry) are invoked by the
Night pass / registry and are not defects.

## Defects re-derived (see findings-and-fixes.md)

- F-01 Medium: attachment remains bound after the attachment machine is sold
  (`detachSoldMachine` compares the wrong id; auction settlement does not detach
  at all).
- F-02 Medium: `tyres` calibration is notice-only.
- F-03 Medium: no `hire_contractor` construction fallback.
- F-05 Medium: one construct job (+10) per structure per crop year.
- F-04 Low: documentation drift (auction age curve, breakdown downtime).
- F-06 Low: `requiredAttachmentId` not ownership-validated at order creation.

## Not verified (blockers for a "fully functional" claim)

- No fixed-seed dispatcher probe: every "Executed / Reachable" claim above is
  inferred from source and is not evidence of a successful run.
- No second-season replay; persistence is asserted from the state schema and
  year comparisons only.
- Economic viability is arithmetic, not a measured run.

