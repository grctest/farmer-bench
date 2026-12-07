# Gate 1 — Triggerable and reachable

**Verdict: pass.**

Every deferral, breakdown and parts-delay path under test is reachable from a
public tool, the Night pass or persisted state. No chain rests on a
configuration-only helper.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine {machineId, conditionGain?, vendor?, express?, workerId?}`; `schedule_maintenance`; `lay_up_machine`; `manage_shop`; `calibrate_equipment`; `resume_work_order` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`; entries at `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `machinery.ts` (`buy_machine`, `sell_machine`, `schedule_maintenance`), `machinery-logistics.ts` (`lay_up_machine`, `calibrate_equipment`), `shop.ts` (`manage_shop`), `scheduler.ts` (`resume_work_order`) |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` → registry `invoke` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairMachine`, `withRecomputedResale`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `applyMachineLayUp` |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (Night pass), `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | `MachineState` condition, engineHours, odometerKm, lastServiceEngineHours, outOfService, readyTick, partsStatus, workshopJobId, laidUp/layUpYearIndex |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`due_service` → `schedule_maintenance`); `SERVICE_DUE`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `MAINTENANCE_DEFERRED` notices |
| Recovery action | `repair_machine`, `schedule_maintenance`, `manage_shop` repair jobs, `lay_up_machine` |
| Buyer/disposal gate | `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `#machineGrounded`, `#breakdownHazard`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Evidence class | source-verified |

Notes: `machineWorkRateFactor` has live callers (`scheduler/index.ts`,
`crop-operations.ts`, `dairy-operations.ts`, `livestock-tick-helpers.ts`), so the
condition→work-rate consequence is not helper-only. `machineServiceOverdue` is
called by the Night maintenance pass, the capability gate, input tooling and the
observation deadline list.
