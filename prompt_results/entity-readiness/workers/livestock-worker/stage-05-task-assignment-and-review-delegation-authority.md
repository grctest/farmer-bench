# Stage 5 — Task assignment and review/delegation authority

Scope: verify care duties bind through chore specs, review is live, and rejected bindings roll back. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore binding | `TASK_KIND_SPECS` (`task-assignments.ts:55`), `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:104-119`) | source-verified | health chores gated |
| Delegation/review | `delegateWorkOrder` (`delegation.ts:590`), `verifyTask` (`:221`) | source-verified | owner/foreman review where allowed |
| Allowlist interaction | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:428-438`) includes feeding_assist; not vaccinate/vet | source-verified | as prompt expects |
| Rollback | hours accumulate only on progressed work (`labor.ts:503-534`) | source-verified | rejected duty consumes no hours |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `delegate_work_order`, `verify_task`, `assign_task` |
| Registration / availability | delegation/labor registries |
| Handler | dispatcher → chore gate → task mutation |
| Engine mutation | care task persisted; hours only on progress |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | review backlog disclosed |
| Ledger/NAV settlement | wages only for completed duties |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open; rollback runtime proof absent (LW-06). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: feeding_assist delegated to foreman; vaccinate requires stockperson/owner.
- Negative: rejected duty leaves hours and herd state unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-06`. No runtime provider or full suite was run.
