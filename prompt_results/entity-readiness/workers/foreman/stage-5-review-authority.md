# Stage 5 — Task assignment and review/delegation authority

Scope: verify delegation routes work to the foreman, review requires an autonomy policy, and failed critical work fails closed. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Delegation to foreman | `delegateWorkOrder` (`delegation.ts:590-622`) | source-verified | allowed operations only; owner supervision unassignable |
| Review by foreman | `verifyTask` (`delegation.ts:221-324`) | source-verified | needs policy seam (`FOREMAN_NOT_AUTHORISED`) and score ≥ threshold |
| Autonomy grant | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified | sole writer of threshold 0..1 + autoVerify, foreman-only |
| Failed critical exception | `delegation.ts:268-272` | source-verified | owner-only even with autoVerify (FOR-01) |
| Fail-closed | `advanceDelegationNight` (`delegation.ts:396-424`) | source-verified | unreviewed critical work fails closed |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `set_autonomy_policy`, `delegate_work_order`, `verify_task` |
| Registration / availability | laborPerformance/delegation registries |
| Handler | inline handlers → `verifyTask` policy/score checks |
| Engine mutation | task status/review stamp; releases withheld pay |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass |
| Persisted state / invariants | review state on tasks and worker seams |
| Observation / alert | `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `NOT_TASK_MANAGER` specific |
| Ledger/NAV settlement | wage hold released only through review |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-01 (Medium). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: foreman with policy 0.7 and score 0.8 verifies a normal delegated task.
- Negative: same foreman gets `NOT_TASK_MANAGER` on a failed critical task; no policy gives `FOREMAN_NOT_AUTHORISED`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
