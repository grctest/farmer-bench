# Verification

## Method and non-re-probe statement

- Written 2026-12-28 against the current `src/` and `lat.md/` tree.
- **No runtime probe was authorized or executed.** No tests, lint, typecheck,
  `lat check`, full check chain or live providers were run. All runtime claims
  in this report are source-derived (`source-verified`) and are labeled as such.
- `lat.md/` docs read: every non-test Markdown file under `lat.md/` (excluding
  `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`,
  with `tool-catalog.md`, `tool-plumbing.md`, `tools.md` used as the tool map.
- Prior `prompt_results/` (placeholder static report) was read only as a
  historical lead and is fully superseded.

## Source anchors verified in this pass

`source-verified`, file + symbol present and (where relevant) production caller
found.

| Anchor | Present | Live caller |
|---|---|---|
| `engine/scenario.ts#buildStartingState` / `STRUCTURES` | yes | same-module use |
| `engine/machinery.ts#applyMachineWear` | yes | `machinery-system.ts` |
| `engine/machinery.ts#breakdownHazard`, `#rollBreakdown` | yes | `machinery-system.ts` |
| `engine/machinery.ts#machineGrounded`, `#machineWorkRateFactor` | yes | `machinery-system.ts` |
| `engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue` | yes | `schedule_maintenance`, capability gate |
| `engine/machinery.ts#machineryNeglectUpliftPct` | yes | `machinery-system.ts` |
| `engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve` | yes | `machinery-system.ts` |
| `engine/machinery.ts#coldStartFailureRisk`, `#machineColdExposureLossPct` | yes | `machinery-system.ts` |
| `engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairDowntimeDays` | yes | `repair_machine` |
| `engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` | yes | `sell_machine`, auction |
| `engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` | yes | `machinery-system.ts` |
| `engine/machinery.ts#applyMachineFireDamage`, `#stampMachineFuelQuality`, `#fuelQualityUpliftPct` | yes | fire: live; **fuel quality: no writer** |
| `engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#completeReadyRepairs` | yes | Night / scheduler |
| `engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills` | yes | called internally by Night |
| `engine/calibration.ts#CALIBRATION_KINDS`, `#calibrationOverdue`, `#tyreFuelUpliftPct`, `#cultivatorDepthFuelUpliftPct`, `#calibrationFuelUpliftPct` | yes | `machinery-system.ts`, `crop-operations.ts` |
| `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry` | yes | registered |
| `engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` | yes | `manage_shop` |
| `engine/shop.ts#bookCustomHireReplacement` | yes | **no caller** (F-02) |
| `engine/shop.ts#quoteCustomHireReplacement` / `quoteRepairReplacementCover` | yes | `shopAlerts` (observable) |
| `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery.ts#machineryToolEntries` | yes | registered |
| `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#advanceWorkOrder`, `#completeWorkOrder`, `#customHireWindowAvailable` | yes | scheduler |
| `engine/scheduler/carry-over.ts#autoResumeDecision` | yes | scheduler tick |
| `engine/scheduler/index.ts#createSchedulerSystem`, `#operatorQualifiedForOperation` | yes | Night / dispatch |
| `engine/ledger.ts#postLedgerEntry` | yes | every reducer |
| `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | yes | end-of-run settlement |
| `engine/emergency-response.ts#settleMachineFireCleanupsAtNight`, `#settleMachineFireCleanup`, `#MACHINE_FIRE_CLEANUP_COST_CENTS` | yes | Night |
| `engine/emergency-response.ts#machineFireRecoveryQuoteCents` | yes | **no caller** (F-03) |
| `engine/application-constraints.ts#constructAttachmentGate` | yes | `configure_machine`/activation |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry`, `#machinePhysicsForOrder` | yes | activated per order |
| `engine/soil-grading.ts#compactionUplift` | yes | settlement + projectors |
| `engine/tillage-policy.ts#tillagePolicyFor`, `#tillagePolicySettlement` | yes | agronomy/till completion |

## Replay and year-boundary assertions (source-derived)

1. `deepCompaction` carries by absolute ordinals (`deepCompactionCarryover`) and
   is disclosed with its enabling tool; no day-365 reset.
2. `laidUp` / `layUpYearIndex` is year-scoped: next winter re-runs
   `applyMachineLayUp` and re-charges 8500 c (no phantom capacity).
3. `coldExposureCount` is keyed by `lastColdExposureYearIndex` (resets), while the
   condition and resale loss it caused **persists**.
4. `calibrationDays` are absolute ordinals, so a 365-day interval stays overdue
   into the next crop year until `calibrate_equipment`.
5. `outOfService` / `readyTick`, repair jobs, spill records and `upkeep.items`
   debt survive snapshot/replay; once-keys (`onceKey`) prevent a double posting.
6. `repair_machine` after `sell_machine` is gated by `MACHINE_IN_USE` / missing
   machine; NAV re-derives from persisted condition.

## What was not verified

- No fixed-seed public-dispatcher probe (authorized? no) — thus no runtime
  before/after state hash, no ledger hash, no measured economics.
- No test/lint/typecheck/`lat check` was run.
- No probe hashes to record; `probes/` and `prior/` were not touched.
