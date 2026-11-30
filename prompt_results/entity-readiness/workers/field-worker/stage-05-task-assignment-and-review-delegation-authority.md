# Stage 5 — Task assignment and review/delegation authority

Scope: verify field work binds through `TASK_KIND_SPECS` and review is live with rollback. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore binding | `TASK_KIND_SPECS` (`task-assignments.ts:55-135`), `FIELD_WORK_MIN_SKILL = 0.5` | source-verified | skill gate at bind |
| Delegation/review | `delegateWorkOrder` (`delegation.ts:590`), `verifyTask` (`:221`) | source-verified | owner/foreman review where allowed |
| Allowlist interaction | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:428-438`) | source-verified | irrigation/fence-style chores delegable; scouting needs owner |
| Rollback | hour accumulation only on progressed work (`labor.ts:503-534`) | source-verified | rejected bind consumes no hours |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `delegate_work_order`, `verify_task`, `assign_task` |
| Registration / availability | delegation/labor registries |
| Handler | dispatcher → handler → chore/work-order gate |
| Engine mutation | task state; hours only on progress |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | `readiness.reviewBacklog` (`observe.ts:3052`) |
| Ledger/NAV settlement | wages only for completed work |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open; rollback runtime proof absent (FW-07). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: above-skill field work order binds and verifies under owner review.
- Negative: sub-skill binding rejects with no hours consumed.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-07`. No runtime provider or full suite was run.
