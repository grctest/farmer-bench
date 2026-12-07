# Stage 5 — Logged actions

`file_log_entry` and `get_records_status` agreeing with automatic work-order logging; action/target matching, `filedByAgent`, duplicate prevention, retention bounds and `loggedActionsFor`.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `file_log_entry`, `get_records_status` (`src/farmbench/tools/registry/records.ts:24`, `:57`) |
| Reachable | Pass | phase `M/A/E` / `*` |
| Executed | Pass | `fileOperationsLog` (`src/farmbench/engine/operations-log.ts:199`) |
| Effective | Partial | action text is caller-chosen; unbound rows are not tied to a work order |
| Observable | Pass | `get_records_status` returns coverage, entries and due rows (`records.ts:64-76`) |
| Settled | Pass | bounded log appended once per bound work order (`operations-log.ts:153-165`) |
| Repeatable | Partial | duplicates prevented only when `workOrderId` is supplied (`:220-222`) |

## Per-stage trace

- **Tool / schema:** `file_log_entry` (`action`, `targetId`/`fieldId`, `note`, `workOrderId`), `get_records_status`.
- **Registration / availability:** records registry.
- **Handler:** `fileOperationsLog`; auto rows via `autoLoggedEntries`/`withAutoRecordedWorkOrders` (`operations-log.ts:142`).
- **Engine mutation:** `extendedSystems.operationsLog`.
- **Scheduler / Night caller:** completion hook `recordCompletedWorkOrder` (`:153`).
- **Persisted state / invariants:** bounded history; `assertOperationsLogState`.
- **Observation / alert:** coverage percent and due list.
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/operations-log.ts#fileOperationsLog]]`, `[[src/farmbench/engine/operations-log.ts#autoLoggedEntries]]`, `[[src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders]]`, `[[src/farmbench/engine/operations-log.ts#loggedActionsFor]]`, `[[src/farmbench/engine/operations-log.ts#recordsDue]]`.
- **Evidence class:** source-verified.

## Key observations

- `actor` is bound from state, not the caller's `actor` string (`operations-log.ts:210-219`): a bound order logs its operator, otherwise `owner`.
- When a `workOrderId` is supplied the action must equal the order operation and a second row for that order is refused (`ALREADY_FILED`); unbound rows can be filed repeatedly with arbitrary action text.
- Verification's record check is bound when it runs through `verify_field` (state supplied), so unbound manual rows do not satisfy it there (V-C). Direct engine-API callers without state can still be fooled.

**Stage verdict: Partially functional.**
