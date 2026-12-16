# Stage 3 - Scheduling (evening booking, Night service)

Verdict: **Partially functional** - service executes but leaves a stale downtime marker. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `schedule_maintenance` registered once in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (order 68 region, phase `E`). |
| Reachable | pass | Requires a known machine and a genuinely due service clock; `SERVICE_NOT_DUE` publishes `hoursUntilService`, `odometerKm` and the intervals. |
| Executed | pass | The Evening booking sets `maintenanceScheduled: true`; Night `runScheduledMaintenance` in `src/farmbench/engine/machinery-system.ts` charges and heals. |
| Effective | pass | Service restores condition to 100, resets `lastServiceEngineHours` and `odometerKm`, and emits `NOTICE-MAINTENANCE-COMPLETED-...`. Insufficient cash defers with `NOTICE-MAINTENANCE-DEFERRED-...` and clears the flag - no partial posting. |
| Observable / recoverable | pass | Cost preview `machineMaintenanceCostCents(machine)` equals the Night debit; `MAINTENANCE_ALREADY_SCHEDULED` prevents duplicates. |
| Settled / durable | **partial** | `runScheduledMaintenance` sets `outOfService: false` but does not clear or recompute `readyTick` (machinery-system.ts service block). A machine with a future repair `readyTick` can be reported ready while its downtime window is still open. |
| Repeatable / economical | pass | The due gate re-arms after the service resets the clocks. |

## Trace

- Tool/action: `schedule_maintenance {machineId}`; `manage_shop action=due` read.
- Registration/availability: `machineryToolEntries`; phase `E`.
- Handler: `invoke` -> sets `maintenanceScheduled`.
- Engine mutation: `runScheduledMaintenance` -> `repairMachine(machine, 100 - condition, 0)` + counter resets.
- Scheduler/Night caller: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- Persisted state/invariants: `MachineState.maintenanceScheduled`, `readyTick`, `outOfService`.
- Observation/alert: `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED` notices.
- Ledger/NAV: `repairs` debit / `cash` credit at `machineMaintenanceCostCents`.
- Exact symbols: `schedule_maintenance`, `runScheduledMaintenance`, `machineMaintenanceCostCents`, `machineServiceOverdue`.

## Notes

The stale `readyTick` is MSH-17 in findings-and-fixes.md.
