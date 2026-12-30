# Stage 8 — Performance, coaching and autonomy

## Scope

`workerPerformanceTier`, `coachWorker` and `warnWorker` persist driver
performance and feed `workerSkillFactor` or `taskReviewScore`; `setAutonomyPolicy`
governs review of delegated hauls; late deliveries affect performance; failed
review is recoverable.

## Trace

- `worker-performance.ts#workerPerformanceTier` — tier from seam
  `performanceScore`; surfaced via `workerPerformanceReport`.
- `coachWorker` / `warnWorker` — adjust `performanceScore` with caps
  (`MAX_COACHING_EVENTS`, `MAX_WARNINGS`), exposed as tools in
  `registry/labor-performance.ts`.
- `setAutonomyPolicy` — foreman-only, sets `reviewThreshold`/`autoVerify`,
  requires the foreman to be available; used by `verifyTask` (`AUTONOMY_POLICY_BLOCKED`).
- Haul reviews: `verifyTask` writes `haulReview`; `advanceWorkerPerformanceNight`
  → `applyPendingHaulReviews` folds it into `performanceScore` once.
- `taskReviewScore` in `worker-performance.ts` gates `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
- Missed delivery windows: `market-system.ts#applyDeliveryWindowMisses` lowers
  buyer standing but **does not** touch the driver's performance (LOG-07).
- Recovery: a `bad` review is recorded on the seam; a follow-up `ok` review can
  overwrite `haulReview`; coaching raises the score again.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Tier persisted/read | `workerPerformanceReport` | source-verified | Pass |
| Coach/warn tools | `registry/labor-performance.ts` | source-verified | Pass |
| Autonomy policy | `setAutonomyPolicy` + `verifyTask` | source-verified | Pass |
| Haul review scores once | `applyPendingHaulReviews` | source-verified | Pass |
| Late delivery affects performance | no link | source-verified | **Fail — LOG-07** |
| Failed review recoverable | next review overwrites `haulReview` | source-verified | Pass |

**Stage verdict: Partially functional (late-delivery gap LOG-07).**
