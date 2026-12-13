# Verification

## Method

Source-only audit. Every check below was performed by reading current
`src/farmbench/**`, `src/farmbench/catalog/data/equipment.json` and `lat.md/`.
No app, dispatcher probe, test, lint, typecheck, `lat check` chain or live model
provider was run (batch RULES). Runtime behavior is **not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Six assets exist in the catalog and opening state | Pass | `equipment.json` machine rows; `starting_fleet` |
| V2 | `MachineState.machineId`/`equipmentId` equal catalog ids for opening fleet | Pass | [[src/farmbench/engine/scenario.ts#buildStartingState]] |
| V3 | Purchased units get generated ids, not caller ids | Pass | `buy_machine`/`lease_machine` use `nextMachineId` |
| V4 | Wrong implement refused (`IMPLEMENT_INCOMPATIBLE`) | Pass | [[src/farmbench/engine/machinery.ts#checkMachineConfigure]], [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] |
| V5 | Underpowered tractor refused | Pass | same; required_power_hp versus bound power_hp |
| V6 | Breakdown pauses the same order for power unit **and** implement | Pass | `broken` set + `workingMachineId` in machinery-system |
| V7 | Wear grows with hours and weather clamps | Pass | [[src/farmbench/engine/machinery.ts#applyMachineWear]] |
| V8 | Breakdown hazard bounded | Pass | [[src/farmbench/engine/machinery.ts#breakdownHazard]], [[src/farmbench/engine/machinery.ts#machineBreakdownProbability]] |
| V9 | Till completion writes compaction, deep compaction, rooting depth, residue, seedbed, tillage stamps | Pass | [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]] |
| V10 | Repair posts once and resumes only persisted order ids | Pass | [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]], [[src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine]] |
| V11 | Sale/auction consume condition/hours/age, not caller price | Pass | [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]], [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| V12 | Lien blocks sale | Pass | [[src/farmbench/engine/lender.ts#lienSaleGuard]] |
| V13 | Fire path is wired: ignition → damage → once-keyed loss → cleanup | Pass | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]], [[src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup]] |
| V14 | Spill seam has a writer | **Fail** | no caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]] |
| V15 | `clean_implement` is registered | **Fail** | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] omits it |
| V16 | Fuel contamination stamp is written | **Fail** | no caller of [[src/farmbench/engine/machinery.ts#stampMachineFuelQuality]] |
| V17 | Service is bounded and does not bypass downtime | **Fail** | `runScheduledMaintenance` full-heals and clears `outOfService` |
| V18 | Automatic lay-up is once-per-year and cash-gated | **Fail** | `applyMachineLayUp`; no cash check, re-charge after draw-out |
| V19 | Deep till requires a subsoiler | **Fail** | `createOperationWorkOrder` checks only global bounds |

## Replay / year-boundary assertions (source-derived, not executed)

- Condition, engine hours, odometer, calibration ordinals and lay-up year stamps
  are ordinary persisted fields; no year-rollover reset was found.
- Deep compaction carries `0.9^years` by absolute ordinals
  ([[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]]).
- A prior-year lay-up does not create a next-year slot
  ([[src/farmbench/engine/machinery.ts#machineLaidUpForYear]]).
- Repair, fire, cleanup, leak and upkeep postings all check a persisted once-key
  or marker before writing.
- The automatic lay-up has no once-key, so the year-boundary "no phantom slot"
  rule holds for the *gate* but not for the *charge*.

## Authorized probe evidence

None. No probe was authorized in this batch.

## Explicit non-re-probed statements

- Seeded breakdown/fire frequencies at seeds 1, 2, 3.
- 365-day and 730-day outcomes, cash paths and terminal states.
- Buyer behavior and auction draws.
- Human/agent observability of notices in a live run.
