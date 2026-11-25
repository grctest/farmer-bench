# Stage 5 — Logged actions — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

`file_log_entry` and `get_records_status` must agree with automatic work-order logging; verify action/target matching, `filedByAgent` semantics, duplicate prevention, bounded retention and whether agent-filed evidence is required.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | records tools in `recordsToolEntries`; `file_log_entry` | Exposed | source-verified |
| Provider schema / fallback / aliases | `action`, `target`, `limit` argument keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `fileOperationsLog` `operations-log.ts:176`, `records.ts:36` | Real handler | source-verified |
| Engine mutation | `withAutoRecordedWorkOrders` `scheduler.ts:897` appends verification-driven rows | Mutates | source-verified |
| Scheduler / Night caller | verification handler calls auto-record | Runs | source-verified |
| Persisted state / invariants | `assertOperationsLogState` `invariants-extra.ts:1406` | Guarded | source-verified |
| Observation | `recordsDue`, `operationsLogCoverage`, `operationsLogAlerts` | Observable | source-verified |
| Ledger / NAV / scoring | `operationsLogCoveragePct` feeds `stewardshipSignals` | Settled | source-verified |

## Positive path

`loggedActionsFor(state)` is now always passed into verification; a missing log produces a priced `missing_record` finding. Agent-filed `file_log_entry` rows satisfy `requiredRecord` actions. Auto-recorded work-order rows feed coverage.

## Negative / guard path

`commands.ts` is still `@intentional-unwired` and `executeCommand` has no tick-system caller, so generic work-order completion does not append an operations-log row. Auto-recording is limited to the verification path (`scheduler.ts:897`); a completed spray/harvest with no check leaves no automatic evidence.

## Exact citations

- `src/farmbench/engine/operations-log.ts#fileOperationsLog` (`:176`)
- `src/farmbench/engine/operations-log.ts#loggedActionsFor` (`:160`)
- `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` (`:136`)
- `src/farmbench/engine/operations-log.ts#operationsLogCoverage` (`:250`)
- `src/farmbench/engine/commands.ts` (`:1`)
- `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` (`:1406`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-01 | Medium | Generic work-order completion has no auto-log; `commands.ts` remains intentionally unwired. |
