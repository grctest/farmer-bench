# Stage 3 — Records

Verdict: **Fully supported by source** (prior auto-log gap is closed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `file_log_entry`, `get_records_status`, `verify_field` (`records.ts`, `scheduler.ts`) — one entry each (source-verified) |
| Reachable | Pass | Agent filings carry owner hours; machine filings are bounded (source-verified) |
| Executed | Pass | `withAutoRecordedWorkOrders` now called by `scheduler.ts:1016` and `recordCompletedWorkOrder` by `scheduler/index.ts:2077` (source-verified) |
| Effective | Pass | `recordsDue` and `operationsLogCoverage` feed `get_records_status` and scoring (`scoring.ts:939`) (source-verified) |
| Observable/recoverable | Pass | `evaluateVerificationCheck` receives `loggedActions` from the operations log (`scheduler.ts:731`) (source-verified) |
| Settled/durable | Pass | `assertOperationsLogState` called by `assertStateInvariants` (`invariants.ts:134`) (source-verified) |
| Repeatable/economical | Partial | `executeCommand` still has no caller (F09-02), so command-driven entries remain dead |

## Trace

`recordCompletedWorkOrder` (`operations-log.ts:147`) is invoked at `engine/scheduler/index.ts:2077` when a work order completes, producing one bounded `filedByAgent:false` entry per order; `withAutoRecordedWorkOrders` (`operations-log.ts:136`) is a reconciliation pass in the verify tool (`scheduler.ts:1016`). `loggedActionsFor` (`:160`) feeds `evaluateVerificationCheck`, so machine and agent entries are not double-counted when they target the same action. `assertOperationsLogState` (`invariants-extra.ts:1750`) is live via `assertStateInvariants`. Finding **F09-02 (Low)** and stale-doc **F09-03 (Low)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
