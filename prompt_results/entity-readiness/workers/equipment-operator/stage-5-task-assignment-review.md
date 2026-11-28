# Stage 5: Task assignment and review/delegation authority

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Qualified binding only | `operatorQualifiedForOperation` (`scheduler/index.ts:270-393`) | source-verified | binding fails unless all gates pass |
| Delegation under review | `delegateWorkOrder` (`delegation.ts:590-622`), `verifyTask` (`:221-324`) | source-verified | operator work reviewed by owner/foreman |
| Foreman cannot review spray/harvest | `FOREMAN_BLOCKED_OPERATIONS` (`delegation.ts:446`), `foremanCanAssignOrder` (`:454-455`) | source-verified | spray/harvest must be owner-reviewed |
| Rollback on failed binding | Dispatcher transaction (`runner/dispatcher.ts:1221`, `invokeBatch` rollback) | source-verified | rejected binding consumes no hours |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `delegate_work_order`, `verify_task`, `start_work_order` registered once. |
| Reachable | Qualified operator + work order + reviewer with authority. |
| Executed | Dispatcher validation → handler → scheduler gate → bind/reject; idempotency keys prevent replay. |
| Effective | Bound work persists; operator hour seam accumulates only for progressed work (`recordOperatorHoursWorked`, `labor.ts:355`). |
| Observable/recoverable | Rejection codes specific; queued work recoverable via `delegate_work_order`/`activate_work_order`. |
| Settled/durable | Binding and review state persist through Night. |
| Repeatable/economical | Deterministic binding; no run executed. |

## Stage-specific trace

`delegateWorkOrder` refuses foreman-managed spray/harvest with `FOREMAN_NOT_AUTHORISED` (`delegation.ts:622`), so an operator performing those operations must be owner-reviewed. A qualified binding persists; a rejected one rolls back without consuming operator hours because hour accumulation happens only on progressed work (`labor.ts:355-386`) and dispatcher batches roll back on failure (`dispatcher.ts`).

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an owner reviews a qualified operator's spray work order and stamps it verified.
- Negative: a foreman attempting to review spray returns `FOREMAN_NOT_AUTHORISED` and no hours are consumed.
- Probe status: **not run**.
