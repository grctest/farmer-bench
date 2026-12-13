# Stage 2 - Filing

**Verdict: Executed and Effective; one Low evidence-integrity gap.**

`file_log_entry` appends one bounded entry with actor, action, optional target and note, and marks it agent-filed. Entries are immutable and retention-bounded; the tool layer rejects empty or over-long actions and unknown/mismatched work-order bindings.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `file_log_entry` | `records.ts:24`, domain `documents`, phase `M/A/E` | source-verified |
| Reachable | any phase with an owned action | no inventory/cash prerequisite; action must be 1..64 chars | source-verified |
| Executed | `fileOperationsLog` | `operations-log.ts:199` | source-verified |
| Effective | daily identity | id `LOG-<year>-<day>-<suffix>` with a taken-set bump (`:225-232`) | source-verified |
| Effective | bounded retention | `appendOperationsLogEntry` keeps the last `MAX_OPERATIONS_LOG_ENTRIES = 120` (`:16`, `:87-96`) | source-verified |
| Effective | work-order binding | `UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED` (`:210-223`) | source-verified |
| Effective | note truncation | `note.slice(0, 200)` (`:239`) | source-verified |
| Observable | entry returned in tool data and through `get_records_status` | `FileLogResult.data.entry`; `records.ts:80-84` | source-verified |
| Settled | no cash/inventory effect | none in handler | source-verified |
| Invariant | shape validated at tick | `assertOperationsLogState` (`invariants-extra.ts:1977-2001`): bounded array, unique ids, day 1..365, action length, note length, boolean filedByAgent | source-verified |
| Repeatable | duplicate handling | bound entries dedupe by work-order id; unbound entries may repeat | source-verified |
| Runtime | a season of filings | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Entry is marked agent-filed | `filedByAgent: true` (`operations-log.ts:243`) | source-verified |
| Bound filing takes the operator from the work order | `boundActor = order.operatorId ?? 'owner'` (`:214`) | source-verified |
| Caller-supplied actor overrides the default for unbound entries | `actor.length > 0 ? actor : undefined` (`records.ts:34-36`), `boundActor` default `'owner'` | source-verified |
| Invalid action is rejected, not truncated | `VALIDATION_ERROR` when empty or > 64 (`operations-log.ts:203-206`) | source-verified |
| One work order can be filed at most once | `ALREADY_FILED` (`:221-223`) | source-verified |
| Binding does not require the work order to be complete | no `status` check in `fileOperationsLog` (`:210-223`) | source-verified |

## Gaps

- **R-38-03 (Low):** a log entry can be bound to a work order that is not complete (`operations-log.ts:210-223` checks existence, operation match and duplicates only). Once the order completes, the pre-filed row satisfies `allDueRecords` and verification's retained-row requirement, so evidence can precede the work. Fix: require `order.status === 'complete'` before accepting a `workOrderId` binding (or stamp the entry with the order's completion day and have readers compare).
- **R-38-04 (Low):** an unbound entry's `actor` is caller-chosen and unvalidated (`records.ts:34-36`), while machine-filed entries always say `actor: 'owner'` even when the order's operator was a hired hand (`operations-log.ts:105-118`, `:214`). Fix: validate the actor against known operator ids and use `order.operatorId` for machine entries.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
