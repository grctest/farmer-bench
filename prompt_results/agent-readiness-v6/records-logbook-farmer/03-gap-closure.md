# Stage 3 - Gap closure

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - scheduler completion hook and `verify_field` |
| Reachable | Pass |
| Executed | Pass (source) - `recordCompletedWorkOrder` has a live scheduler caller; `withAutoRecordedWorkOrders` has a tool caller |
| Effective | **Partial** - a log entry without `workOrderId` clears every matching order (`M-38-1`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Scheduler writes machine records on completion | `src/farmbench/engine/scheduler/index.ts:2538` (`recordCompletedWorkOrder`) | SV |
| Tool path can backfill | `src/farmbench/tools/registry/scheduler.ts:1129` (`withAutoRecordedWorkOrders`) | SV |
| Due matching accepts action+target without order id | `src/farmbench/engine/operations-log.ts:268-276` | SV |
| Coverage uses the same due list | `#operationsLogCoverage` | SV |
| Command log is intentionally unwired | `src/farmbench/engine/commands.ts` header; `src/farmbench/validity/authority-map.ts:23-27` | SV |

## Trace

- Tools: scheduler completion, `verify_field` backfill.
- Availability: completed recordable operation.
- Handler mutation: log append.
- Night: scheduler completion.
- Persisted state: bounded log.
- Observation: due alerts.
- Ledger/NAV: missing-record rework is priced by `priceMissingRecord`.
- Rejection/recovery: file the missing entry.

## Notes

`M-38-1`: because `allDueRecords` matches on `(workOrderId, action)` **or** `(action, targetId)` when the entry has no order id, one hand-filed entry for "spray on F-001" satisfies every completed spray order on that field. Prior note reproduces.
