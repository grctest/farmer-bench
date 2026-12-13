# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Fully functional** technically.

Performance is persisted on the seam, coaching and warnings are bounded actions, autonomy policy gates foreman auto-review, and performance feeds `workerSkillFactor` (and therefore the milk lot multiplier).

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] EWMA (27-35, 270-330), haul reviews folded (338-366). |
| Tier | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51). |
| Coaching / warning | `coachWorker` (139-168), `warnWorker` (170-196). |
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268); consulted by `advanceDelegationNight` (delegation.ts:455-480). |
| Feeds skill | `workerSkillFactor` reads `performanceScore` (workforce.ts:1160-1165) and prices the collect lot (registry-livestock.ts:1746-1756). |
| Recoverable failure | `reinstruct_task` and `verifyTask` reopen; hold reconciled (labor.ts:404-428). |

## Findings

- Note (not numbered): a collect session creates no lifecycle ticket, so the milker's own performance only moves through delegated work and haul reviews - the parlor round itself is not scored.
