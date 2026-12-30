# Stage 08 — Performance, coaching and autonomy

Prompt section 3.8: do `workerPerformanceTier`, `coachWorker` and `warnWorker` persist
performance and feed `workerSkillFactor` / `taskReviewScore`, does `setAutonomyPolicy` govern
review of delegated chores, do late/no-show statuses affect performance, and is a failed duty
review recoverable?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Performance score | `advanceWorkerPerformanceNight` folds finished/verified/failed/refused lifecycle tasks once into `workerSeams[].performanceScore`; `performanceScore` is clamped and default 0.85 | `worker-performance.ts#advanceWorkerPerformanceNight`, `#performanceScore` | source-verified |
| Tier | `workerPerformanceTier` (strong ≥0.85, steady ≥0.65, watch ≥0.45, else improving) | `worker-performance.ts#workerPerformanceTier` | source-verified |
| Coaching / warning | `coachWorker` and `warnWorker` persist `coachingQualityPct`-style bounded feedback bumps and `coachingCount`/`warningCount`; `coach_worker` requires at least one finished task | `worker-performance.ts#coachWorker`, `#warnWorker`, `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | source-verified |
| Feeds skill | `workerSkillFactor` uses `performanceScore * 0.1` | `workforce.ts#workerSkillFactor` | source-verified |
| Feeds review score | `taskReviewScore` is the per-manager review quality used by `verifyTask`'s foreman override and the review floor | `worker-performance.ts#taskReviewScore`, `delegation.ts#verifyTask` | source-verified |
| Autonomy policy | `setAutonomyPolicy(workerId, reviewThreshold, autoVerify)` stores on the foreman seam; `verifyTask` and `advanceDelegationNight` consult it | `worker-performance.ts#setAutonomyPolicy`, `delegation.ts#verifyTask`, `#nightAutoVerify` | source-verified |
| Late/no-show effect | duty `late`/`no_show` bumps `incidentCount` (+`warningCount` on no_show) and lowers `reliabilityScore` (reported by `workerPerformanceReport`); it does **not** change the quality `performanceScore` | `workforce.ts#advanceStandingDuties`, `worker-performance.ts#workerPerformanceReport` | source-verified |
| Failed review recoverable | a `bad` review sets `status: failed` and rework; `verify_task` may re-open a failed critical ticket (owner unconditionally, foreman above `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`) and the withheld pay is released | `delegation.ts#verifyTask`, `labor.ts#settleWorkerPay` | source-verified |
| Performance readout | `get_worker_performance` returns score, tier, moraleBand, resignationRisk, tasksCompleted, coachingCount, warningCount, reworkCount, incidentCount, reliabilityScore | `worker-performance.ts#workerPerformanceReport`, `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | source-verified |

## Notes

- Standing-duty attendance affects the attendance reliability seam and the `incidentCount`
  field, and is visible in `get_worker_performance`, but is **not** folded into the rolling
  quality `performanceScore` that feeds `workerSkillFactor`/`taskReviewScore`. That split is
  documented in `machinery-labor.md` (reliability vs quality vs delegation discipline) and is
  not counted as a defect here.
- There is no review surface for a `DutyCompletionRecord` (see Stage 05): a "failed health-duty
  review" cannot be expressed by an agent; only the attendance path exists. A failed lifecycle
  task review is fully recoverable.

## Stage verdict

**Functional** (source-verified). Performance, coaching, warnings and autonomy all persist and
feed settlement. The absence of a duty-review surface is noted in Stage 05.
