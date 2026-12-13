# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Partially functional**.

Performance, coaching, warnings and autonomy are persisted and feed `workerSkillFactor` and `taskReviewScore`. Skill progression is measurable through training and exams. But skill does not change spray application quality or drift risk, so a high-skill certified hand behaves the same as a low-skill certified one on the application itself.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] (270-330); haul reviews folded (338-366). |
| Tier / report | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51); report 368-403.
| Coaching / warning | `coachWorker` (139-168), `warnWorker` (170-196).
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268); consulted in delegation Night (delegation.ts:455-480).
| Skill in settlement | `workerSkillFactor` (workforce.ts:1158-1178) is used by chore planning and harvest/milk settlement, not by the spray label/drift path (work-order-label-checks.ts; crop-interventions.ts).
| Training | `trainWorker` and the exam (+0.1) raise skill measurably.

## Findings

- **SPRAY-02 (Medium)** - skill changes no application-quality or drift variable.
