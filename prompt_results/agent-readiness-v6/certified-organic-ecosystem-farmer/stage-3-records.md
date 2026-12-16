# Stage 3 - Records

Goal: `file_log_entry`, `get_records_status`, `recordsDue`, `operationsLogCoverage`, automatic completed-work-order entries, and verification checks accepting `loggedActions`; no double counting; missing records priced and recoverable.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `file_log_entry`, `get_records_status`, `get_verification_status` in `recordsToolEntries` | committed-artifact |
| Reachable | pass | filing needs a bounded note/target; auto-record has no agent prerequisite | committed-artifact |
| Executed | pass | `recordCompletedWorkOrder` is called by `src/farmbench/engine/scheduler/index.ts`; `executeCommand` is intentionally unwired | committed-artifact |
| Effective | pass | `evaluateVerificationCheck` with state requires a retained log row bound to the checked work-order id, so a hand-typed action cannot clear a record check | committed-artifact |
| Observable / recoverable | pass | `operationsLogAlerts` surfaces gaps; missing records are priced through `priceMissingRecord` (max 5,000 c and four rework hours) | committed-artifact |
| Settled / durable | pass | `assertOperationsLogState` validates; retention 120 entries with coverage windowed to the same bound | committed-artifact |

## Trace

- Tools: `file_log_entry`, `get_records_status`, `get_verification_status`.
- Owner symbols: `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `#withAutoRecordedWorkOrders`, `#recordsDue`, `#operationsLogCoverage`, `#loggedActionsFor`; `src/farmbench/engine/verification.ts#evaluateVerificationCheck`.
- Ledger/NAV: re-filing cost debit `labor`/credit `cash`; wellbeing hours.

## Findings

None confirmed.
