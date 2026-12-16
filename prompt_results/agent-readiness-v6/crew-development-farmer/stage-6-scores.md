# Stage 6 - Scores (performance, coaching, review discipline)

Verdict: **Partially functional** - dangerous operations lack a named certificate gate. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `verify_task` registered once each. |
| Reachable | pass | Requires an employed worker / lifecycle task. |
| Executed | pass | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `#rollWorkerReliabilityNight` and `src/farmbench/engine/delegation.ts#advanceDelegationNight` run at Night; `#coachWorker`, `#warnWorker`, `#setAutonomyPolicy` mutate records. |
| Effective | **partial** | `operatorQualifiedForOperation` requires the mapped specialty and its skill floor, but only `spray` checks a named safety certificate. A specialty alone satisfies `plant`, `harvest`, `till` and every other mapped operation (CW-02), so `train_worker certification=...` is not actually required for most dangerous work. |
| Observable / recoverable | pass | Terminal tasks cannot be re-reviewed; failed reviews withhold pay. |
| Settled / durable | pass | Records persist; payroll uses the scores.
| Repeatable / economical | pass | Rolling windows repeat.

## Trace

- Tools: performance/coaching/verification tools.
- Engine: `advanceWorkerPerformanceLevelNight`, `rollWorkerReliabilityNight`, `gradeTaskWork`, `reliabilityScoreFor`, `DEFAULT_RELIABILITY_SCORE`, `performanceScore`, `DEFAULT_PERFORMANCE_SCORE`, `delegationQuality`.
- Scheduler consumer: `operatorQualifiedForOperation`.
- Persisted state: performance/reliability records.
- Observation/alert: performance view.
- Ledger/NAV: withheld wages.
- Exact symbols as above.

## Notes

CW-02 in findings-and-fixes.md.
