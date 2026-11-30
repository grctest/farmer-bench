# Stage 8 — Performance, coaching and autonomy

Scope: verify performance/coaching/autonomy persist and gate review, and that a failed review is recoverable. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tier | `workerPerformanceTier`, `performanceScore` (`worker-performance.ts`) | source-verified | rolling score → tier |
| Coaching/warnings | `coachWorker`, `warnWorker` (`worker-performance.ts`) | source-verified | bounded events persist score |
| Review score | `taskReviewScore` (`worker-performance.ts`) | source-verified | consumed by `verifyTask` floor check (`delegation.ts:309`) |
| Autonomy sole grant | `setAutonomyPolicy` (`:191-229`) | source-verified | caller cannot set autoVerify without the tool |
| Failed review recovery | `verifyTask` owner branch (`delegation.ts:268-282`) | source-verified | recoverable, not destructive |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` |
| Registration / availability | laborPerformance registry |
| Handler | inline handlers → persisted worker seams |
| Engine mutation | score/threshold/autoVerify written to seam |
| Scheduler/Night caller | `advanceWorkerPerformanceNight` in Night pass |
| Persisted state / invariants | seams survive ticks |
| Observation / alert | tier/score/delegation quality published |
| Ledger/NAV settlement | failed review withholds pay; owner release path |
| Evidence class | source-verified (no runtime probe) |

## Findings

No stage-specific finding. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: coaching a foreman raises `taskReviewScore` for review.
- Negative: caller-supplied `autoVerify` at task assignment cannot grant review authority.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
