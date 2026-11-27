# Stage 6: Scores

## Verdict

**Partially functional.** Work quality, attendance reliability and review discipline are separate scores with distinct Night jobs; failed critical reviews withhold pay before payroll.

## Public surface and trace

- **Public tool / action:** get_worker_performance, coach_worker, warn_worker, set_autonomy_policy, verify_task (M/A/E for mutations)
- **Exact schema / aliases:** workerId, taskId, score/review inputs; no caller-trusted final score accepted at settlement.
- **Registration & availability predicate:** laborPerformanceToolEntries (registry/labor-performance.ts), laborTrainingToolEntries.
- **Handler:** coachWorker/warnWorker/setAutonomyPolicy (worker-performance.ts), gradeTaskWork (task-assignments.ts:557).
- **Engine mutation:** Rolling scores; instruction audits; withholding markers.
- **Scheduler / Night caller:** advanceWorkerPerformanceNight (:232), rollWorkerReliabilityNight (:472), advanceDelegationNight.
- **Persisted state & invariants:** worker seams, task-assignments seam; payroll withholding.
- **Observation / alert:** performance view exposes all three scores; conduct profile derived at runner layer.
- **Ledger / NAV settlement:** Failed critical review withholds pay before payroll.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple entries (source-verified). |
| Reachable | Worker/task ids (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Scores feed capacity and pay (source-verified). |
| Observable | Performance view (source-verified). |
| Settled | Withholding before payroll (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Three separate scores with distinct Night callers | source-verified | labor-system.ts:686-688 |
| DEFAULT_RELIABILITY_SCORE and reliabilityScoreFor have live callers | source-verified | task-assignments.ts:409, :426 |
| deriveConductProfile used by personas/season attempts | source-verified | runner/conduct.ts:391; season/attempt.ts:245 |

## Notes

No additional stage-specific notes.
