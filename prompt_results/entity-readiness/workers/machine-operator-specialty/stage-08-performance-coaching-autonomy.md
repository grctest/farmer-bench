# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Fully functional** technically (one Low).

Performance, coaching, warnings and autonomy are persisted and feed `workerSkillFactor` and `taskReviewScore`; training measurably raises skill; the observation publishes the performance report with the next enabling action.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] (270-330); haul reviews folded (338-366). |
| Tier / report | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51); report 368-403. |
| Coaching / warning | `coachWorker` (139-168), `warnWorker` (170-196). |
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268); delegation.ts:455-480. |
| Skill in outcome | `workerSkillFactor` -> harvest value (crop-completion-harvest.ts:1263). |

## Findings

- **MO-01 (Low)** - breakdown and wear do not read operator skill, so the high-skill operator avoids value loss but not machine failure.
