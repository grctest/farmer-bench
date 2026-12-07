# Stage 6: Scores

Whether rolling work quality, attendance reliability and review discipline stay separate and are folded into performance exactly once, and whether failed reviews withhold pay.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `verify_task` (`tools/registry/delegation.ts:69-114`, labor-performance registry). |
| Reachable | Verified | Mutations require an employed worker; autonomy policy requires a foreman (`engine/worker-performance.ts:191-208`). |
| Executed | Verified (symbol) | `advanceWorkerPerformanceNight` (`:232-293`), `rollWorkerReliabilityNight` (`engine/task-assignments.ts`), `advanceDelegationNight` (`engine/delegation.ts:420`). |
| Effective | Partial | Three measures are distinct (`performanceScore`, `reliabilityScoreFor`, `reviewState`), but the once-only guard compares unpadded task ids lexicographically, so a later task can be skipped and a re-review can be ignored (CW-01). |
| Observable | Verified | `workerPerformanceReport` returns score, tier, morale band, resignation risk, rework/incident counts, reliability. |
| Settled | Verified | EWMA score and counts persisted on the seam; failed reviews reduce withheld pay / wages. |
| Repeatable | Verified | Coaching and warning caps bound repeats (`MAX_COACHING_EVENTS`, `MAX_WARNINGS`). |

## Trace

- Public tool/action: `coach_worker`, `warn_worker`, `set_autonomy_policy`, `verify_task`, `get_worker_performance`.
- Registration/availability: labor domain.
- Handler: worker-performance and delegation handlers.
- Engine mutation: `workerSeams.performanceScore`, counts, `lastScoredTaskId`, `haulReview`.
- Scheduler/Night caller: labour Night `advanceWorkerPerformanceNight` / `rollWorkerReliabilityNight`.
- Persisted state/invariants: `WorkerSeamState`.
- Observation/alert: performance report and conduct profile.
- Ledger/NAV: withholding affects `wagesPayableCents`.
- Source symbol: `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`.
- Evidence class: source-verified.

## Verdict

Partially functional. The scores are real and separated, but the lexicographic dedupe makes "exactly once" untrue.
