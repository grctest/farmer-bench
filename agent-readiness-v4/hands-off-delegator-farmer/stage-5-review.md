# Stage 5 — Review (hands-off delegation, v4)

Task grading and coaching-to-quality remain live; the agent still cannot see why coaching is refused.

**Works.** `gradeTaskWork` (`src/farmbench/engine/task-assignments.ts`) consumes worker skill plus rolling `performance`, so coaching moves work quality (v2 NEW-1 FIXED). `coachWorker`/`warnWorker` (`src/farmbench/engine/worker-performance.ts:130-175`) enforce `tasksCompleted >= 1` and feedback caps; `workerPerformanceReport` (`:292-315`) publishes score, tier, morale band and resignation risk.

**Still broken (HD-3).** `workerPerformanceReport` does not expose `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount` or `reliabilityScoreFor`, so a fresh hand's `coach_worker` rejection with `enablingTool: 'assign_task'` has no discoverable eligibility counter. **Fix.** Extend the report and the `get_worker_performance` payload with those fields.
