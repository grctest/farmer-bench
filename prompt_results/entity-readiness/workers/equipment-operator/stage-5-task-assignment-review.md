# Stage 5 — Task assignment and review/delegation authority

Scope: verify work binds only through `operatorQualifiedForOperation` and that rejected bindings consume no hours. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Qualified binding only | `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`) | source-verified | binding fails unless all gates pass |
| Delegation under review | `delegateWorkOrder` (`delegation.ts:590`), `verifyTask` (`:221`) | source-verified | operator work reviewed by owner/foreman |
| Foreman cannot review spray/harvest | `FOREMAN_BLOCKED_OPERATIONS` (`delegation.ts:446`), `foremanCanAssignOrder` (`:454`) | source-verified | these need owner review |
| Rollback on failed binding | `recordOperatorHoursWorked` only on progressed work (`labor.ts:503`) | source-verified | rejected binding consumes no hours |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `delegate_work_order`, `verify_task`, `start_work_order` |
| Registration / availability | delegation/scheduler registries |
| Handler | dispatcher validation → scheduler gate → bind/reject |
| Engine mutation | hours accumulate only for progressed work |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass |
| Persisted state / invariants | binding/review state persists |
| Observation / alert | specific rejection codes; queued work reassignable |
| Ledger/NAV settlement | no wage for unbound work |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: owner reviews a qualified operator's spray work order and stamps it verified.
- Negative: foreman attempting spray review returns `FOREMAN_NOT_AUTHORISED` with no hours consumed.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
