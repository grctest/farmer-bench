# Stage 3 - Gap closure

**Verdict: Partially functional. The completion hook is live, the backfill helper has one caller, and the due-list matcher is over-broad (M-38-1).**

Three distinct mechanisms exist and they are not interchangeable:

1. **Ordinary scheduler completion** - `recordCompletedWorkOrder` is called from `runScheduler`'s caller in `scheduler/index.ts:2464` for every progressed order that completed. This is a live path.
2. **Manual filing** - the agent calls `file_log_entry` (stage 2) for any completed recordable order, optionally bound to the work-order id.
3. **Verification backfill** - `withAutoRecordedWorkOrders` materialises derived entries, but only inside the `verify_field` handler (`scheduler.ts:1121`).

`executeCommand` is explicitly unwired: it is a public planning surface and no tick invokes it (`commands.ts:1-5`, `validity/authority-map.ts:22-27`).

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | completion hook (internal) | `operations-log.ts#recordCompletedWorkOrder` (`:153`) | source-verified |
| Reachable | scheduler advance | `scheduler/index.ts:2440-2464` (live caller) | source-verified |
| Exposed | backfill (internal) | `operations-log.ts#withAutoRecordedWorkOrders` (`:138`) | source-verified |
| Reachable | verification only | `scheduler.ts:1121` inside `verify_field` | source-verified |
| Executed | due list | `allDueRecords` (`operations-log.ts:256`) → `recordsDue` (`:286`) | source-verified |
| Effective | matching | entry with same `workOrderId` and action, **or** an unbound entry with same action and `targetId === fieldId` (`:270-275`) | source-verified |
| Effective | machine entries are recordable-only | `RECORDABLE_OPERATIONS` (`:20-26`) and `order.status === 'complete'` (`:99-102`) | source-verified |
| Observable | due entries appear as alerts | `operationsLogAlerts` (`:313`) | source-verified |
| Settled | n/a | log-only | source-verified |
| Repeatable | dedupe | `recordCompletedWorkOrder` checks an existing bound entry (`:166-172`); `appendOperationsLogEntry` truncates to 120 | source-verified |
| Runtime | a season of completions | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Scheduler completion really logs recordable orders | `recordCompletedWorkOrder` call (`scheduler/index.ts:2464`) | source-verified |
| `executeCommand` has no engine caller | `@intentional-unwired` header (`commands.ts:1-5`), authority map row | source-verified |
| Backfill is not a general tick path | sole `withAutoRecordedWorkOrders` call (`scheduler.ts:1121`) | source-verified |
| One unbound entry can clear several orders | `allDueRecords` predicate (`operations-log.ts:270-275`) | source-verified |
| Contractor/other completion paths do not log | `recordCompletedWorkOrder` has one call site; other `status: 'complete'` writers (for example `hire-contractor.ts:961`) do not call it | source-verified |

## Gaps

- **R-38-01 (Medium, = M-38-1):** matching by `(action, targetId)` for unbound entries means one filed entry clears every completed work order with the same operation on the same field. Coverage can read 100 while several orders are individually undocumented. Fix: match unbound entries only when the due list has a single candidate, or require a bound `workOrderId` for record closure and treat unbound entries as narrative notes.
- Completed recordable work from non-scheduler paths (custom hire, contractor work) is not machine-logged; it is surfaced as due and must be filed manually. This is consistent with the tool contract, noted as friction rather than a defect.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
