# Stage 6 - Scores

Goal: `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `verify_task`; keep rolling work quality, attendance reliability and review discipline separate; trace `advanceWorkerPerformanceNight`, `rollWorkerReliabilityNight`, `advanceDelegationNight`, failed-review withholding and conduct reporting.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Rolling quality | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` (`:270-331`): EWMA weight 0.2 over verified/done/failed/refused tasks, scored once by numeric task id (`:242-267`, `:288-293`, `:327`) | source-verified |
| Haul reviews | `applyPendingHaulReviews` (`:340-365`) folds a manager-reviewed haul once by `lastScoredHaulId` | source-verified |
| Attendance reliability | `src/farmbench/engine/task-assignments.ts#rollWorkerReliabilityNight` (`:490+`) EWMA over today's duty completions; neutral default `DEFAULT_RELIABILITY_SCORE` | source-verified |
| Review discipline | `delegationQuality` (`worker-performance.ts:62-78`), neutral 0.5 when nothing is scored | source-verified |
| Three scores stay separate | performance (`performanceScore`), reliability (`reliabilityScoreFor`), review discipline (`delegationQuality`) - three fields, no collapse (`:368-403`) | source-verified |
| Night consumers | `createLaborSystem` calls `rollWorkerReliabilityNight` then `advanceWorkerPerformanceNight` (`labor-system.ts:542-543`) | source-verified |
| Critical unreviewed work fails | `advanceDelegationNight` marks overdue critical unreviewed tasks failed unless a foreman auto-verifies within policy (`delegation.ts:449-481`); failed reviews withhold pay (`src/farmbench/engine/labor.ts#failedReviewWithholdingCents`, `:444-462`) | source-verified |
| Coaching | `coachWorker` (`worker-performance.ts:139-167`): requires employed hand and at least one completed task, max 4 events, +0.05 score | source-verified |
| Warning | `warnWorker` (`:170-195`): max 6, -0.10 score | source-verified |
| Autonomy policy | `setAutonomyPolicy` (`:198-240`): employed foreman, available, threshold 0..1, persists `reviewThreshold`/`autoVerify` | source-verified |
| Manual review | `verify_task` (`src/farmbench/engine/delegation.ts:227-...`, `:294-348`): foreman needs `autoVerify` and score >= floor; critical reopen needs the 0.9 override (`:294-307`) | source-verified |
| Conduct reporting | `src/farmbench/runner/conduct.ts#deriveConductProfile` reads `delegationQualityPct` from `worker-performance.ts#delegationQuality` | source-verified |

## Trace

Task lifecycle -> `taskAssignments` -> Night `advanceWorkerPerformanceNight` (scored once, EWMA) and `rollWorkerReliabilityNight` (attendance) -> `workerSeams` -> `get_worker_performance`/conduct. `verify_task` writes the review state that decides withholding and feeds `delegationQuality`; `coach_worker`/`warn_worker`/`set_autonomy_policy` are bounded writers on the same seam. The three scores never alias each other.

## Verdict

Functional (source-verified).
