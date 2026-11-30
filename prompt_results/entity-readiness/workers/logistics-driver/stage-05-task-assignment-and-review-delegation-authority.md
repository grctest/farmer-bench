# Stage 5 — Task assignment and review/delegation authority

Scope: verify haul binds through `delegateWorkOrder`, rejected haul rolls back inventory/fuel/queue, and hired haul stays in the worker channel. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Haul binding | `delegateWorkOrder` (`delegation.ts:590`), `verifyTask` (`:221`), `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`) | source-verified | qualified bind only |
| Rollback | guards precede inventory/fuel mutation; hours only on progress | source-verified | no phantom completion |
| Review authority | owner/foreman review where allowed; owner supervision never assignable | source-verified | as designed |
| Channel separation | hired haul via worker tools; CONTRACTOR booking via separate registry | source-verified | no conflation |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `delegate_work_order`, `verify_task`, logistics delivery tools |
| Registration / availability | delegation/logistics registries |
| Handler | dispatcher → compliance gate → inventory mutation |
| Engine mutation | lots move only on successful bind |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | review backlog and blocked hauls disclosed |
| Ledger/NAV settlement | freight/shrink via sale path |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open; rollback runtime proof absent (LG-06). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: owner reviews a completed haul and inventory/receivable settle.
- Negative: rejected haul leaves inventory, fuel and queue unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-06`. No runtime provider or full suite was run.
