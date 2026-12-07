# Gate 1 — Triggerable and reachable

**Verdict: Fully functional (source-verified).**

A public care, milk, service, harvest or Night path can genuinely skip the action.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `manage_dairy`, `schedule_maintenance`, `calibrate_equipment`, `start_work_order`, `pay_payroll`; `TOOL_REGISTRY` |
| Registration / availability predicate | `availableToolsForState`, `providerVisibleTools` |
| Handler | `dispatcher.ts#invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask`, `machinery.ts#applyMachineWear`, `wellbeing-system.ts#advanceOwnerWellbeing` |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler`, `tick.ts#runTick` |
| Persisted state | `HerdState.care`, `MachineState.hours`, `WorkerState` seams |
| Observation / alert | `observe-alerts.ts#namedDeadlines` |
| Recovery action | the skipped chore/service itself |
| Buyer / disposal gate | n/a for the trigger |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/care.ts#CARE_TASKS` |
| Evidence class | source-verified |

## Notes
Omitting a chore is reachable simply by not calling `husbandry_task`; the clock then advances from the
persisted last-done stamps. No special "skip" path is required.
