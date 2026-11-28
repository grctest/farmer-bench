# Stage 5: logged actions

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Agent-filed logs accept caller action/target text | `file_log_entry` | Forwards raw strings | `fileOperationsLog` appends entry | n/a | operations log | `get_records_status` | n/a | records.ts, operations-log.ts#fileOperationsLog | source-verified |
| Automatic work-order logging is live | scheduler work-order completion | `withAutoRecordedWorkOrders` caller in scheduler | `recordCompletedWorkOrder` appends entry | scheduler | work-order id on entry | records coverage | n/a | operations-log.ts:109-156 | source-verified |
| Deduplication and bounded retention | `file_log_entry` | id dedup by set | cap eviction | n/a | invariants | n/a | n/a | operations-log.ts:186-189 | source-verified |
| Command execution log path has no live caller | n/a (engine helper) | `executeCommand` appends owner row but is unwired | no producer in practice | n/a | n/a | n/a | n/a | commands.ts:1-5,83-99 | source-verified |

## Complete source trace

`file_log_entry` and `get_records_status` agree on the operations-log seam, and automatic work-order logging is live via the scheduler. Duplicate ids are rejected and retention is bounded. The command-execution path now appends an owner log row when invoked (V-03 partially closed) but has no caller, so command-only actions still produce no evidence. `loggedActionsFor` exposes raw action strings, which is why a caller can satisfy a record check without engine work (V-01).

## Stage findings

- V-01: raw action strings as check evidence.
- V-03: command log path unwired (partially closed in source).

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
