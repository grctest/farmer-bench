# Gate 6 — Observable and actionable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `get_water_status`, `manage_water_ops status`, `get_infrastructure_status` |
| Handler | `waterToolEntries` (`tools/registry/water.ts:107`), `waterOpsAlerts` (`water-operations.ts:1005`) |
| Engine mutation | read-only |
| Scheduler / Night caller | notices emitted at settlement and Night |
| Persisted state | notices array |
| Observation | `winterisationStatus` (overdue, dueDay), `burstActive`/`burstUntilDay`, `waterSystemStatus`, `burstPipeOutcome`, `PIPE_BURST_ACTIVE` with `enablingTool: repair_burst_pipe` (`water-rights.ts:1104`), `PUMP_DEPENDENT_ORDER_BLOCKED` with `enablingTool: repair_infrastructure_asset` |
| Recovery action | named `enablingTool` on each notice |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a |
| Exact source symbol | `waterOpsAlerts`, `winterisationStatus`, `applyBurstFromField` |
| Evidence class | source-verified |

Cause, affected ids and registered enabling tool are disclosed. The burst deadline is surfaced as `repairDeadline` (`tools/registry/water.ts:236`). Capacity clamps and over-application are disclosed rather than silent (`water-rights.ts:1686,1872`).
