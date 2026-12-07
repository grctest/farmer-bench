# Gate 6 — Observable and actionable

**Verdict: pass.**

Cause, affected ids and an enabling repair action are disclosed before the service window is lost.

| Field | Trace |
|---|---|
| Public tool/action and schema | read tools (`get_machinery_status`, `get_field_status`); `schedule_maintenance` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool` |
| Scheduler/Night caller | observation built from persisted machinery/scheduler state |
| Persisted state | machine condition, outOfService, readyTick, coldStartRiskPct, partsStatus, order pause status |
| Observation/alert | `due_service` deadline names `schedule_maintenance`; `MACHINE_GROUNDED` names `repair_machine`/`schedule_maintenance`; `FUEL_RESERVE_LOW` names refuel; `IMPLEMENT_STRUCTURAL_BREAK` sets `enablingTool: 'repair_machine'` |
| Recovery action | the named tool resolves in the registry (`repair_machine`, `schedule_maintenance`) |
| Buyer/disposal gate | n/a for observation |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines ~992-1003) |
| Evidence class | source-verified |

Notes: the `due_service` deadline is emitted from the same `machineServiceOverdue`
predicate that drives the Night debit, so the warning and the charge agree.
