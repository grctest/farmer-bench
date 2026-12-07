# Gate 3 — Progressive and bounded

**Verdict: partial.**

Accrual and hazard are bounded with integer settlement, but routine service is
an unbounded restore that breaks the "no instant reset" requirement.

| Field | Trace |
|---|---|
| Public tool/action and schema | `schedule_maintenance`; automatic Night service when `machineServiceOverdue` |
| Registration/availability predicate | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`) |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` lines ~2683-2689: `repairMachine(machine, 100 - machine.condition, 0)` |
| Scheduler/Night caller | Night pass in `createMachinerySystem` |
| Persisted state | condition → 100, lastServiceEngineHours, odometerKm → 0, maintenanceScheduled → false |
| Observation/alert | `SERVICE_DUE`, `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED` |
| Recovery action | the service itself |
| Buyer/disposal gate | resale recomputed at condition 100 |
| Ledger/NAV settlement | `repairs` debit / `cash` credit of `machineMaintenanceCostCents` |
| Exact source symbol | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`; `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` |
| Evidence class | source-verified |

## Finding G3-1 (High)

`runScheduledMaintenance` restores **all** lost condition to 100 for a fee of
`2% of machine value + 12,000c` (`machineMaintenanceCostCents`). A machine at
condition 5 pays the same service fee as one at condition 95 and skips straight
to 100, which also defeats `GROUNDED_CONDITION = 40`. This is not a bounded
gain: it erases wear history and can be cheaper than one `repair_machine` claim
for the same condition points. Hazard growth itself is bounded
(`breakdownHazard` cap 0.25, combined cap 0.6; wear cap 5/tick), and deferred
upkeep is capped at 53 weeks/year by
`UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`.
