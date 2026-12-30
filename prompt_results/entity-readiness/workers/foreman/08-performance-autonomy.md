# 08 — Performance, coaching and autonomy

**Stage verdict: Partially functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Tier | `workerPerformanceTier` (`worker-performance.ts:42`) maps the 0..1 score to a named tier, published on `crewReadiness[].performance`. |
| Coaching / warning | `coach_worker` → `coachWorker` (`:139`) and `warn_worker` → `warnWorker` (`:170`) persist `performanceScore`, counters and tier on the worker seam (`upsertWorkerSeam`), bounded by `MAX_TASK_MESSAGES`-style caps. |
| Score use | `performanceScore` feeds `workerSkillFactor` when the worker operates and the performance report. It does **not** feed `taskReviewScore`. |
| Review score | `taskReviewScore` (`:86`) = `min(delegationQuality(prior tasks managed by reviewer), performanceScore(task.workerId))`, rounded to 0.01. The hand's seam, not the reviewer's. |
| Autonomy | `setAutonomyPolicy` is the only writer of `reviewThreshold`/`autoVerify`; callers cannot set them through any other tool. |
| Recoverability | A `reviewed_bad` ticket withholds pay and adds a rework count but remains recoverable (re-instruct, re-verify); a refused task is supposed to hold for re-instruction. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Coach/warn persist performance for the foreman | source-verified |
| Foreman's own performance does not feed review authority | source-verified |
| `setAutonomyPolicy` is the sole grant of review power | source-verified |
| Failed review is non-destructive and recoverable | source-verified |
| Runtime coaching delta | not re-probed |

## Gaps

- **FOR-07 (Medium):** audit requirement that coaching changes feed `taskReviewScore` is not met; only the assigned hand's performance does.
- **FOR-01 (Medium):** the critical override requires 0.9, above the 0.85 hand default.
- **FOR-06 (High):** refusal recovery is broken by the Night pass.
