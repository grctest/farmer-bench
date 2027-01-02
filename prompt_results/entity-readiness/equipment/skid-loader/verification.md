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



## Implementation verification (2026-01-02)

Targeted tests were used (no whole-repo tsc, no full suite, no repo-wide lat
check).

- `tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts`
  (new): 14 pass, 0 fail. Covers F-01 (`sell_machine` and
  `settle_machine_auction` detach `attachmentId`/`configure.attachmentId`),
  F-02 (overdue tyres raise `workOrderFuelBurnL`), F-03 (`hire_contractor`
  service `construct` restores a structure with no loader owned; unknown
  service refuses), F-04 (`APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT === 0.05`;
  `repairDowntimeDays` keys on `breakdownCondition`), F-05 (40-point annual
  construct cap, duplicate work-order id refused), F-06 (unowned
  `requiredAttachmentId` returns `UNKNOWN_MACHINE`; owned one books).

Source changes made in this pass:

- `src/farmbench/engine/equipment-acquisition.ts` — `detachSoldMachine` matches
  both machine id and equipment id; `sellMachine` passes both ids.
- `src/farmbench/tools/registry/machinery-auction.ts` — `settle_machine_auction`
  removes the sold machine via `sellMachine`, so attachments detach there too.
- `src/farmbench/engine/contractor-capacity.ts`,
  `src/farmbench/tools/registry/machinery/hire-contractor.ts`,
  `src/farmbench/engine/coop-system.ts`,
  `src/farmbench/engine/state/record-state.ts`,
  `src/farmbench/tools/registry/advanced-systems.ts` — new `construct`
  contractor service wired through immediate hire and booking settlement.
- `src/farmbench/tools/registry-work-orders.ts` — ownership check on
  `requiredAttachmentId`; capacity sizing ignores unowned raw attachment ids.

Already-fixed findings re-verified (no source change needed): F-02
(`calibrationFuelUpliftPct` + `SOFT_TYRE_FUEL_UPLIFT_PCT`), F-04
(`APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT = 0.05`, `breakdownCondition`
downtime), F-05 (`STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT = 40`).

Observed unrelated failures in the shared tree (pre-existing / parallel work,
not introduced here): `equipment-skid-loader.test.ts` (3: SL-002
repair_structure expectation vs current machinery-repair.ts; SL-007 resale
figure), `contractors-capacity-guard.test.ts` (3: plant_field schema rejects
`contractorBookingId`), `final-equip-skidloader.test.ts` (1:
configure-without-operation code), `contractor-quote.test.ts` (1: quotes list
length 12 vs 9), `contractors-custom-baling.test.ts` (shared forage/quote
drift), `machinery-auction-readiness` / `equipfixes-machinery` (shared
machinery-configure / cold-exposure drift).

Environment-limited: no whole-repo `tsc`, no full `bun test`, no repo-wide
`lat check`, no golden regeneration.
