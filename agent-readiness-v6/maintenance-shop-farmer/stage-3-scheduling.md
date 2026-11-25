# Stage 3 — Scheduling

## Stage verdict

Partially functional. `schedule_maintenance` is available in the evening and executes on the next Night with cost/service completion; no runtime replay of cash-failure behavior was executed (source-verified; runtime not re-probed).

## Scope

Verify `schedule_maintenance` in evening and `manage_shop action=due`: upcoming-Night execution, service cost preview, cash-failure behavior, completion notices and interaction with shop service jobs.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `schedule_maintenance` in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` with evening phase. | source-verified |
| Provider schema / fallback / aliases | `machineId`, `serviceKind` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` rejects unsupported `dry_run`; `invokeTool`. | source-verified |
| Handler | `machineryToolEntries` schedule invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` Night service caller; `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents`, `#readyTickAfterDays`. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` invokes machinery service. | source-verified |
| Persisted state / invariants | Service schedule, reset service hours; `assertStateInvariants`. | source-verified |
| Observation | Completion notices from Night; `shopAlerts`. | source-verified |
| Ledger / NAV / scoring | Service cost via `postLedgerEntry`; no NAV mint from scheduled service. | source-verified |

## Positive path

The agent schedules service in the evening; Night charges the service cost, resets `lastServiceEngineHours`/`maintenanceScheduled`, and the machine returns ready.

## Negative / guard path

Insufficient cash leaves the schedule unexecuted with a specific notice; duplicate scheduling does not double-charge. No defect confirmed.

## Citations

`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents`, `#readyTickAfterDays`.

## Stage findings

No stage-specific defect confirmed (source-verified).
