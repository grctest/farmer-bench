# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Fully functional** technically (Low drift).

Performance, coaching, warnings and autonomy are persisted and feed `workerSkillFactor` and review scores. Duty attendance is not folded into the score.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] (27-35, 270-330); haul reviews folded once (338-366). |
| Tier | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51). |
| Coaching / warning | `coachWorker` (139-168), `warnWorker` (170-196). |
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268); consulted at delegation Night (delegation.ts:455-480). |
| Feeds skill | `workerSkillFactor` reads performance (workforce.ts:1160-1165); `taskReviewScore` reads it too (worker-performance.ts:86-137). |
| Recoverable failure | `reinstruct_task` / `verifyTask` reopen a failed task and reconcile the hold (labor.ts:404-428). |

## Findings

- **STK-09 (Low)** - duty `late`/`no_show` changes reliability and morale but never the performance score (workforce.ts:732-800).
