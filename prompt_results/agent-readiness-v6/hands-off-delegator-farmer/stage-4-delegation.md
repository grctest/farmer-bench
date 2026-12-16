# Stage 4 — Delegation

**Verdict: partially functional.** Employment, fatigue, qualification, blocklist and status transitions are enforced; spend authority is open by default and priced by acreage proxy.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `assign_task`, `delegate_work_order` | source-verified |
| Reachable | pass | need a queued/proposed order and an employed worker | source-verified |
| Executed | pass | `delegateWorkOrder` (`delegation.ts:823`) queues a proposed order and binds the operator; scheduler owns execution | source-verified |
| Effective | partial | foreman blocklist spray/harvest; `APPROVAL_REQUIRED`; delegated-hand preference in scheduler. Spend limit absent → unlimited (HD-2); cost is acres × per-acre proxy (HD-3) | source-verified |
| Observable | pass | notices `WORK_ORDER_DELEGATED`, operations-log dispatch row, rejection codes | source-verified |
| Settled/durable | pass | order binding persists; real fuel/wear/pay settle in the scheduler/Night | source-verified |

## Trace

- Engine: `delegateWorkOrder` (823), `foremanCanAssign` (673), `foremanCanAssignOrder` (686), `FOREMAN_BLOCKED_OPERATIONS` (678), `withinSpendAuthority` (`workforce.ts:977`), `setSpendLimit` (881), `operatorQualifiedForOperation` (`scheduler/index.ts`).
- Tool handlers: `assign_task`/`delegate_work_order` in `registry/labor.ts` and `registry/delegation.ts`.
- Persisted state: `workOrders[].operatorId/status`, `taskAssignments`, `workerSeams[].spendLimitCents`.
- Observation: delegation notices and log rows.
- Ledger/NAV: delegated work consumes machine fuel/wear and worker pay.

## Notes

- HD-2: `withinSpendAuthority` returns true when no `spendLimitCents` is set, so a fresh foreman can delegate any job; `setSpendLimit` is the only way to make the gate bite, and `MAX_SPEND_AUTHORITY_CENTS` only caps the configured limit.
- HD-3: `delegatedJobCostCents` is `max(base, acres × per-acre)` unless a caller estimate is passed; it is not the order's actual cash cost.
