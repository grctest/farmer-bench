# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Fully functional** technically (Low-severity drift).

The driver's performance score, coaching, warnings and autonomy policy are persisted, reach haul reviews, and feed `workerSkillFactor` and `taskReviewScore`.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] EWMA (27-35, 270-330); haul reviews folded once via `lastScoredHaulId` (`applyPendingHaulReviews`, 338-366). |
| Tier | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51). |
| Coaching / warning | `coachWorker` (139-168), `warnWorker` (170-196), bounded by 4/6 events. |
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268); a foreman haul reviewer needs `autoVerify` (delegation.ts:266-275). |
| Feeds skill | `workerSkillFactor` reads `performanceScore` (workforce.ts:1160-1165); `taskReviewScore` reads performance and delegation quality (worker-performance.ts:86-137). |
| Recoverable failure | `reinstruct_task` on non-terminal tickets and `verifyTask` reopening a failed task; the withholding invariant is reconciled (labor.ts:404-428). |

## Findings

- **LOG-07 (Low)** - late delivery is not scored unless a manager files a review.
