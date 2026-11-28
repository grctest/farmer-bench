# Stage 5: Task assignment and review/delegation authority

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Partially functional (FOR-01 Medium).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Delegation to foreman | `delegateWorkOrder` (`delegation.ts:590-622`) | source-verified | allowed operations only; owner supervision never assignable |
| Review by foreman | `verifyTask` (`delegation.ts:221-324`) | source-verified | requires policy seam (`FOREMAN_NOT_AUTHORISED`) and score ≥ threshold |
| Autonomy grant | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified | sole grant of `reviewThreshold` 0..1 + `autoVerify`; foreman-only |
| Failed critical exception | `delegation.ts:268-272` | source-verified | owner-only even with autoVerify (FOR-01) |
| Fail-closed | `advanceDelegationNight` (`delegation.ts:396-421`) | source-verified | unreviewed critical work fails closed |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `set_autonomy_policy`, `delegate_work_order`, `verify_task` registered once in `laborPerformanceToolEntries`/`delegationToolEntries`. |
| Reachable | Foreman must be employed; policy must exist at review time. |
| Executed | Dispatcher → handler → `verifyTask` policy/score checks → task mutation and wage-hold release. |
| Effective | A successful review stamps `reviewSource: 'manager'` and `reviewState`; a failed critical review stays owner-only. |
| Observable/recoverable | `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `NOT_TASK_MANAGER` are specific and non-destructive; owner recovery path exists. |
| Settled/durable | Review state persists on tasks/worker seams; no runtime probe. |
| Repeatable/economical | Deterministic review gating; no run executed. |

## Stage-specific trace

Without a policy, `verifyTask` returns `FOREMAN_NOT_AUTHORISED` (`delegation.ts:296-305`). With a policy, `autoVerify` must be true and `taskReviewScore(state, task) ≥ reviewThreshold` (`:306-312`). But a failed critical task short-circuits at `:270` with `NOT_TASK_MANAGER` for any non-owner — the prompt's "autoVerify clears the floor" expectation does not hold for that case (FOR-01). `setAutonomyPolicy` validates the foreman role and threshold range (`worker-performance.ts:196-218`).

## Stage findings and fixes

FOR-01 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a foreman with policy 0.7 and score 0.8 verifies a normal delegated task.
- Negative: the same foreman gets `NOT_TASK_MANAGER` on a failed critical task; no policy gives `FOREMAN_NOT_AUTHORISED`.
- Probe status: **not run**.
