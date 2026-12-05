# Stage 5 — Review

Public tools: `verify_task`, `report_task_blocker`, `request_task_clarification`,
`refuse_task`, `reinstruct_task`, `coach_worker`, `warn_worker`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night/scheduler | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `verify_task` (`registry/delegation.ts:67-115`) M/A/E, employed-gated; outcome `ok|bad` (anything non-`bad` = ok) | reviewer = explicit arg ?? task manager ?? owner (`:82-93`) — see H88-04 | `verifyTask` | Night auto path Stage 3 | `reviewState/reviewSource`, worker `reviewState` | codes + enabling `set_autonomy_policy`/`set_worker_schedule` | wage-hold release on owner ok (below) | `engine/delegation.ts#verifyTask:226-417` | SV — pass, H88-04 Low |
| Executed | terminal rejection: done/verified/failed/refused → `TASK_NOT_REVIEWABLE` (`:300-308`) except failed-critical reopen; manager-only: `NOT_TASK_MANAGER`, `MANAGER_NOT_FOREMAN`, `MANAGER_EXHAUSTED`; foreman needs seam + `autoVerify` + score≥floor else `AUTONOMY_POLICY_BLOCKED`/`FOREMAN_NOT_AUTHORISED` (`:322-339`) | — | haul branch: manager-reviewed haul stamps operator seam `haulReview` (`:239-283`), scored once by `applyPendingHaulReviews` | `advanceWorkerPerformanceNight` EWMA 0.2, once via `lastScoredTaskId` (`worker-performance.ts:250-255`) | verification outcome recorded `source=delegation` (`recordVerificationOutcome(..., 'delegation')`) | `get_worker_performance` (Stage 1) | owner reopen releases withheld pay bounded by hold and task hours×wage (`delegation.ts:358-394`), `assertWithholdingReconciled` | SV — pass |
| Effective | blocker/clarification/refuse bounded to 8 messages × 200 chars (`MAX_TASK_MESSAGES:537`); empty note = no-op returning same state → handler `UNKNOWN_TASK` | `reinstructTask` re-scores instruction (`scoreTaskInstruction`), audits (`appendInstructionAudit`/`nextAuditId`), clears refusal/clarification, sets `accepted` (`:638-664`); terminal → `TASK_NOT_REINSTRUCTABLE` | — | performance folds refused as 0.2 quality / 0 completions (`worker-performance.ts:263-282`) | audit trail persisted | queue shows blockers | — | `engine/delegation.ts#reportTaskBlocker:560`, `#refuseTask:591`, `#reinstructTask:609` | SV — pass |
| Effective | `coach_worker` needs ≥1 completed task, caps 4 events, +0.05; `warn_worker` caps 6, −0.10 (`worker-performance.ts:132-188`) | — | `upsertWorkerSeam` | feeds `performanceScore` → `taskReviewScore` | caps persisted | tier bands | no cash effect (stated) | SV — pass |
| Settled/durable | **telemetry break:** engine records delegation outcomes and `delegationVerificationTelemetry` counts them (`verification.ts:727-742`), `verificationFieldsFor` republishes as `delegatedReview` (`:846-903`) — but no season/runner producer passes it to `verificationRankabilityConsequence` | — | — | — | outcomes bounded 200 (`MAX_VERIFICATION_OUTCOMES:689`) | records tool exposes fields (`registry/records.ts:90`) | rankability unaffected | `runner/rankability.ts#verificationRankabilityConsequence:58-68`, producers in H88-01 | SV — **fail, H88-01 High** |

## Trace

Review, coaching, warnings, and re-instruction form a complete source-verified
loop with distinct metrics (`reliabilityScoreFor` attendance vs
`performanceScore` quality vs `delegationQuality` discipline). The loop's
*consequence* layer is severed: `recordVerificationOutcome` writes
`source:'delegation'` rows, the telemetry helper reads them, and the
rankability predicate exists — but `season/attempt.ts:574-577` calls
`shouldExcludeFromRanking({outcome, failureClass})` with no delegated-review
field, and `validity/gates.ts:753-755` passes only `outcome`. Blind trust
therefore stays rankable. Full producer trace in `findings-and-fixes.md`
H88-01.

**Stage verdict: Partially functional (H88-01 downstream; H88-04 Low).**
Runtime not re-probed.
