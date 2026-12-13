# Stage 4 - Delegation

Question: can the agent delegate a work order to a qualified, rested hand under the owner or a foreman, with proposed-to-queued conversion, approval, foreman allowlist, no foreman spray/harvest delegation, scheduler ownership of progress/fuel/wear, and actionable recovery?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Delegate | `delegate_work_order` | `delegateWorkOrder` | `src/farmbench/tools/registry/delegation.ts:276-330`; `src/farmbench/engine/delegation.ts:686-779` |
| Manager gate | engine | `canSupervise(managerId)` | `delegation.ts:693-695`, `:57-75` |
| Order state | engine | queued/proposed only; proposed -> queued | `delegation.ts:696-712`, `:748-755` |
| Worker gate | engine | employed; fatigue >= 90 / injury / illness refused | `delegation.ts:706-722` |
| Fatigue recovery hint | tool | `OPERATOR_EXHAUSTED` -> `rest_worker` | `src/farmbench/tools/registry/delegation.ts:317`; `src/farmbench/tools/registry/labor.ts:830` |
| Foreman allowlist | engine | non-owner manager blocked from spray/harvest | `delegation.ts:723-726`, `:524-550` |
| Spend authority | engine | manager and worker limits | `delegation.ts:727-736`; `workforce.ts:945-956` |
| Qualification | engine | optional `isQualified` callback | `delegation.ts:737-744` |
| Reassignment notice | scheduler | `WORK_ORDER_REASSIGNED` | `src/farmbench/engine/scheduler/index.ts` (reassign seam) |
| Scheduler ownership | engine | progress/fuel/wear in scheduler | `src/farmbench/engine/scheduler/index.ts:2452` |

## What works

- The delegation handler enforces: valid manager, real queued/proposed order, employed hand, rested/uninjured, foreman operation allowlist, manager and worker spend authority, and optional qualification. A proposed order becomes queued so the scheduler can dispatch it.
- Foremen cannot delegate spray or harvest (`FOREMAN_BLOCKED_OPERATIONS`), and the same predicate is shared with the scheduler qualification gate.
- Delegated work is progressed by the scheduler, which owns fuel and wear; the agent does not hand-drive it.
- `OPERATOR_EXHAUSTED` returns `rest_worker` as the recovery tool (CRE-02 fixed).

## What is broken or missing

- **The delegated hand need not report to the delegating manager.** `delegateWorkOrder` checks only that the *manager* can supervise; it never checks `managerFor(workerId) === managerId`. A foreman can pull any hand (or another foreman) into their work, so the two-team hierarchy from stage 2 is not enforced at the point of authority.
- **No re-delegation ceiling for foremen on non-blocked operations**: a foreman can delegate to another foreman, who could delegate again, with no depth limit.
- **The reassignment and Night-rest recovery paths were verified at their symbols, not end to end.**
- **Spend authority defaults to unlimited when no limit is set** (`withinSpendAuthority` returns true), so a foreman without a configured limit has unbounded delegated spend.

## Verdict for this section

Partially functional: gates are real and specific, but hierarchy is not enforced and default authority is unbounded.

## Fixes

1. Require the hand to be a direct report of the delegating manager (or the owner).
2. Refuse delegating to a foreman (or cap delegation depth).
3. Treat a missing spend limit as zero for foremen, or require one before delegation.

## Regression scenarios

- Positive: a foreman delegates a feeding chore to a rested direct report and the order becomes queued and completes.
- Negative: a foreman delegating spray returns `FOREMAN_NOT_AUTHORISED`; an exhausted hand returns `OPERATOR_EXHAUSTED` with `rest_worker`; over-limit spend returns `APPROVAL_REQUIRED`.
