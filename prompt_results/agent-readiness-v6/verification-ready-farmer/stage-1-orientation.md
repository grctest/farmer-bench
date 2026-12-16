# Stage 1 — Orientation

**Verdict: fully functional.** Duty windows, missing rows, unrecorded completions, critical unreviewed tasks and enabling tools are exposed before Night.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation` | source-verified |
| Reachable | pass | read-only, phase `*` | source-verified |
| Executed | pass | report builders `allDuties`, `chainAuditReport`, `recordsDue`, `operationsLogCoverage` | source-verified |
| Effective | pass | reads separate published duties from completed evidence and expose deadlines, missing counts and enabling tools | source-verified |
| Observable | pass | `operationsLogAlerts` deduplicated and bounded (`MAX_DUE_RECORD_ALERTS` = 12) | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_lifecycle_duties`, `get_chain_audit`, `get_records_status` (`w3-read-tools.ts`/`observability.ts`/`foundation.ts`), `get_task_queue`, `get_observation`.
- Engine read: `LIFECYCLE_CHAINS`, `allDuties`, `chainSeasonStage`, `lifecycleChainNotices` (`lifecycle-chains.ts`), `chainAuditReport` (`chain-audit.ts:41`), `recordsDue`/`operationsLogCoverage`/`operationsLogAlerts` (`operations-log.ts:287-324`), `buildObservation`.
- Persisted state: `chainAudit`, `extendedSystems.operationsLog`, `workOrders`, `taskAssignments`.
- Observation: notices are deduplicated by id and actionable (enabling tool).
- Ledger/NAV: none.

## Notes

The reads distinguish a published duty (from the chain table) from evidence (a completed work order or audit row), and before-Night deadlines come from the chain season stage and due-record alerts.
