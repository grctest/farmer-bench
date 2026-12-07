# Stage: delegated spend authority

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `setSpendLimit` `src/farmbench/engine/workforce.ts:835`; `withinSpendAuthority` `:930`; `delegateWorkOrder` `src/farmbench/engine/delegation.ts:668`. |
| Reachable | yes | `manage_workforce` tool and the delegation tool call these. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Over-limit cost returns `APPROVAL_REQUIRED` before any mutation. |
| Observable/recoverable | yes | `AUTHORITY_EXCEEDED` on set; `APPROVAL_REQUIRED` on delegate; state unchanged on rejection. |
| Settled/durable | yes | `spendLimitCents` persisted on the worker seam (`workforce.ts:848-855`). |
| Repeatable/economical | yes | Limit is checked on every delegation. |

## Per-stage trace

- Tool/schema: workforce spend-limit action; work-order delegation.
- Registration/availability: `setSpendLimit` rejects unknown worker, negative
  or non-finite limits (`VALIDATION_ERROR`), and anything above
  `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) with `AUTHORITY_EXCEEDED`
  (`workforce.ts:58,835-847`). An "enormous" limit is therefore refused.
- Handler: `delegateWorkOrder` requires a supervising manager
  (`MANAGER_NOT_FOREMAN`), a queued/proposed order, an employed worker, and a
  rested/uninjured/unill worker (`delegation.ts:679-703`).
- Engine mutation: `cashCostCents = delegatedJobCostCents(order.acres)` is
  checked with `withinSpendAuthority(state, managerId, ...)`; failure returns
  `APPROVAL_REQUIRED` before the work order is mutated (`delegation.ts:707-710`).
- Scheduler/Night caller: the scheduler later dispatches the order under crew
  capacity.
- Persisted state/invariants: only assignment (`operatorId`) and a notice are
  written on success (`delegation.ts:717-736`).
- Observation/alert: `WORK_ORDER_DELEGATED` notice plus an operations-log row.
- Ledger/NAV: no cash posts at delegation; the cost is priced at execution.
- Recovery: a rejected delegation returns the original state, and a rejected
  `setSpendLimit` returns `state` unchanged (`workforce.ts:840-847`).
- Source symbol file:line: `workforce.ts:58,835-940`; `delegation.ts:668-750`.
- Evidence class: source-verified.

## Conclusion

A delegate's spend limit is capped, and an over-limit delegated job is refused
with `APPROVAL_REQUIRED` before any state change. Fully functional.
