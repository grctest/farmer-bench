# Stage 5 — Review

**Verdict: fully functional.** The review loop is closed and terminal-safe, with manager authority, bounded messages and rolling performance.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `coach_worker`, `warn_worker` | source-verified |
| Reachable | pass | manager-only review; terminal tasks rejected | source-verified |
| Executed | pass | `verifyTask` (`delegation.ts:266`), `reinstructTask` (763), `coachWorker`/`warnWorker` (`worker-performance.ts:130-190`) | source-verified |
| Effective | pass | review sets `reviewState`, withholds failed critical pay, updates rolling score once per task | source-verified |
| Observable | pass | notices, `CRITICAL_TASK_REVIEW_FAILED`, performance tiers | source-verified |
| Settled/durable | pass | bounded `MAX_TASK_MESSAGES` = 8; duplicate task/audit ids guarded; withholding reconciled invariant | source-verified |

## Trace

- Engine: `verifyTask` (266), `reinstructTask` (763), `failedReviewWithholdingCents` (`labor.ts:469`), `coachWorker`/`warnWorker`, `advanceWorkerPerformanceNight` (`worker-performance.ts:270`), `applyPendingHaulReviews`.
- Persisted state: `taskAssignments[].reviewState/reviewSource`, `workerSeams.performanceScore/coachingCount/warningCount/reworkCount/incidentCount/lastScoredTaskId`.
- Distinct metrics: reliability (`reliabilityScoreFor`), performance (`performanceScore`), delegation quality (`delegationQuality`).
- Ledger/NAV: withheld wages remain an escrow liability.

## Notes

A critical task can only be self-verified at Night under a live foreman policy; otherwise it fails closed and the withholding invariant requires an unreviewed failed task behind the escrow.
