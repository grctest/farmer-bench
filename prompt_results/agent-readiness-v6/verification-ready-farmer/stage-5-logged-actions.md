# Stage 5 — Logged actions

**Verdict: partially functional.** Filing is bounded and duplicate-safe, and auto-logging agrees with work-order truth, but unbound caller text can satisfy a record requirement.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `file_log_entry` (action, optional workOrderId/targetId/note), `get_records_status` | source-verified |
| Reachable | pass | action 1-64 chars required; unknown/mismatched work order refused | source-verified |
| Executed | pass | `fileOperationsLog` (`operations-log.ts:199`) appends; `withAutoRecordedWorkOrders` (142) and `recordCompletedWorkOrder` (153) add machine-filed rows | source-verified |
| Effective | partial | `allDueRecords` (266-273) accepts `workOrderId === undefined && action === order.operation && targetId === order.fieldId`, so caller text satisfies the requirement (VR-1) | source-verified |
| Observable | pass | `recordsDue`, `operationsLogCoverage`, `operationsLogAlerts` | source-verified |
| Settled/durable | pass | `MAX_OPERATIONS_LOG_ENTRIES` = 120; ids `LOG-<year>-<day>-<n>` unique; one bound entry per work order | source-verified |

## Trace

- Engine: `fileOperationsLog`, `autoLoggedEntries` (120), `loggedActionsFor` (168), `loggedWorkOrderIdsFor` (175), `recordsDue` (287), `operationsLogCoverage` (292), `operationsLogAlerts` (312).
- Invariants: `assertOperationsLogState` (`invariants-extra.ts`).
- Consumed by: `verificationEvidenceForState` (`verification.ts:236`), `evaluateVerificationCheck` record check (307).
- Persisted state: `extendedSystems.operationsLog` with `filedByAgent`.

## Notes

- VR-1: `fileOperationsLog` forces `actor` to the bound operator (or owner) and validates a bound order's operation, but an unbound entry lets the caller choose `action` and `targetId`. `allDueRecords` treats such a row as the record for a completed order on that field, which suppresses missing-record pricing. The `verify_field` record check is stronger because it requires a bound work-order id when state is supplied.
- VR-3: a bound entry is accepted for an order in any status, so it can be filed before completion and satisfy the later check.
- VR-4: `loggedActionsFor` returns every entry including `filedByAgent: false`; the `filedByAgent` flag is never read by verification.
