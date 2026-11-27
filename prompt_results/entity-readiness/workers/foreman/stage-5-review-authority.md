# Stage 5 — Task assignment and review / delegation authority

**Stage verdict:** Partially functional. Delegated work routes to a foreman and critical unreviewed work fails closed at Night with a real score gate; however `verify_task` has no autonomy-policy gate and the default reviewer is the owner, so `set_autonomy_policy` is not the sole grant of review power (FW-02).

## What the stage must do

`delegateWorkOrder` must route work to the foreman and `verifyTask` must let the foreman review delegated work. `set_autonomy_policy` must set `reviewThreshold` in 0..1 and `autoVerify`, and owner supervision must never be assignable. Without a policy `verify_task` should return `FOREMAN_NOT_AUTHORISED`; critical work must fail closed when unreviewed; `autoVerify` must pass only when `taskReviewScore` clears the floor.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `delegateWorkOrder` binds a queued/proposed order to an employed, rested, qualified worker under a supervisor | `engine/delegation.ts:443-511`; tool `delegation.ts:255-268` | source-verified |
| `verifyTask` records `reviewed_ok`/`reviewed_bad` on a non-terminal task | `engine/delegation.ts:191-234` | source-verified |
| `setAutonomyPolicy` sets 0..1 threshold + `autoVerify` for a foreman only | `engine/worker-performance.ts:191-229`; tool `labor-performance.ts:68-107` | source-verified |
| Owner supervision is unassignable: `assignReport` and `promote_worker` reject the owner | `delegation.ts:169-173`; `tools/registry/labor.ts:450-455` | source-verified |
| `verifyTask` checks only `canSupervise` + manager match, **not** the autonomy policy; default reviewer is owner | `delegation.ts:211-220`; `tools/registry/delegation.ts:67-76` | source-verified |
| Critical unreviewed work fails closed at Night unless `autoVerify && taskReviewScore ≥ floor` | `delegation.ts:258-281`; `worker-performance.ts:85-99` | source-verified |
| `FOREMAN_NOT_AUTHORISED` is returned only by blocklist/policy tools, never by `verify_task` | `delegation.ts:476`, `worker-performance.ts:207`, `tools/registry/labor.ts:804`; tool-codes `tool-codes.ts:448` | source-verified |
| Runtime review round-trip or Night failure | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `delegate_work_order` (phase `M/A/E`, `tools/registry/delegation.ts:244-252`): generated schema `{workOrderId, workerId, managerId}` plus all aliases. `verify_task` (`:57-86`): generated schema `{taskId, task_id, outcome, reviewerId, reviewer_id}`. `set_autonomy_policy` (domain `labor`, `labor-performance.ts:68-75`): generated schema admits `workerId`/`worker_id`, `reviewThreshold`, `autoVerify` (`input-schema-fallbacks.json` `set_autonomy_policy`). `get_task_queue` (`:104-129`) exposes `{status}`; `get_delegation_status` (`:296-341`) shows records and lifecycle tasks.

**Registration / availability predicate.** All registered once (`registry.ts:432-441`). `verify_task`, `assign_report` and `delegate_work_order` are hidden until the first hire (`delegation.ts:63-64,33-34,250-252`); `set_autonomy_policy` has no availability predicate and returns `FOREMAN_NOT_AUTHORISED` with `enablingTool:'promote_worker'|'hire_worker'` for a non-foreman (`labor-performance.ts:94-103`).

**Handler.** `verify_task` resolves `outcome` (`'bad'` else `'ok'`) and defaults `reviewerId` to `ORG_OWNER_ID` (`delegation.ts:67-76`), then calls `verifyTask`. `delegate_work_order` injects `operatorQualifiedForOperation` (`:255-268`). `set_autonomy_policy` reads `reviewThreshold` default 0.5 and `autoVerify === true` (`labor-performance.ts:75-85`).

**Engine mutation.** `verifyTask` sets `status:'verified'`, `reviewSource:'manager'`, `reviewState: reviewed_ok|reviewed_bad` (`delegation.ts:221-233`). `delegateWorkOrder` writes `operatorId`, promotes `proposed → queued`, and appends a `WORK_ORDER_DELEGATED` notice (`:488-511`). `setAutonomyPolicy` writes `reviewThreshold` (2-dp rounded) and `autoVerify` on the worker seam (`worker-performance.ts:216-220`).

**Scheduler / Night caller.** `advanceDelegationNight` (`delegation.ts:237-283`) is called pre-payroll at `labor-system.ts:676-679` and again in both owner-only and hired Night paths (`:591,659-667,1070`). It computes `critical = TASK_KIND_SPECS[kind]?.critical`, finds the manager seam with `autoVerify === true`, uses `reviewFloor = reviewThreshold ?? 0`, and sets `status: failed | verified | done`; `autoVerified` requires `taskReviewScore(seeded, task) >= reviewFloor` (`:258-270`). `taskReviewScore` returns `min(delegationQuality(priorTasks), workerPerformance.performanceScore)` rounded to 2 dp (`worker-performance.ts:85-99`).

**Persisted state + invariants.** Task lifecycle on `state.taskAssignments` with status enum `accepted|done|verified|failed|refused` and review enum `unreviewed|reviewed_ok|reviewed_bad`, checked by `assertDelegationState` (`invariants-extra.ts:483-554`), including "verified requires a review" (`:525-527`). Owner-manager edge preserved by `managerFor` healing (`delegation.ts:63-70`). `assertOrgHierarchy` rejects non-foreman supervisors (`:129-158`), invoked from `assertStateInvariants` (`invariants.ts:89,104`).

**Observation / alert.** Review backlog with `criticalUnreviewed` and `taskIds` on `Observation` (`observe.ts:1519-1523,1838-1845`) plus a medium alert naming `get_task_queue` and `verify_task` (`observe-views.ts:2114-2125`). `get_worker_performance` returns `failedReviewTaskIds`, `reviewWithheldCents` and `enablingTool:'verify_task'` when a failed review exists (`labor-performance.ts:118-143`). The configured policy itself is not published (FW-05).

**Ledger / NAV settlement.** A failed critical task withholds pay: `failedReviewWithholdingCents` prices `task.hours × hourlyWageCents` (`labor.ts:169-188`), `settleWorkerPay` caps withholding at accrued pay and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool:'verify_task'` (`labor.ts:125-167`), and the Notice is posted at `labor-system.ts:861-884`. No cash mint; withheld pay is never released to cash in source.

**Exact source symbols.** `verifyTask` `delegation.ts:191`; `advanceDelegationNight` `:237`; `delegateWorkOrder` `:443`; `foremanCanAssignOrder` `:307`; `setAutonomyPolicy` `worker-performance.ts:191`; `taskReviewScore` `:85`; `assertDelegationState` `invariants-extra.ts:483`; `verify_task` tool `tools/registry/delegation.ts:59`; `set_autonomy_policy` tool `tools/registry/labor-performance.ts:70`. All `source-verified`.

## Gate detail

- **Exposed:** pass — one registration each; generated schemas cover all handler arguments and aliases.
- **Reachable:** pass — delegation tools unlock after the first hire; policy tool unlocked in every M/A/E phase but role-gated in the handler.
- **Executed:** pass — dispatcher validation/normalization (`:1154-1179,1385-1389`) reach real handlers; Night pass consumed by `createLaborSystem`.
- **Effective:** partial — fail-closed and score floor are real; manual review authority is role-based, not policy-based (FW-02).
- **Observable and recoverable:** partial — backlog alert and `verify_task` recovery exist; policy settings and score floor not disclosed (FW-05).
- **Settled and durable:** pass — review state and policy persist on seams; withholding posted once at Night.
- **Repeatable and economical:** technical pass (re-review/reinstruct are non-destructive); economic Not verifiable.

## Findings touching this stage

FW-02 (High), FW-05 (Medium), FW-09 (Low). See `findings-and-fixes.md`.
