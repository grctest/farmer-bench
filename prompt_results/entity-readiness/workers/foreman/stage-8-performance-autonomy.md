# Stage 8: Performance, coaching and autonomy

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tier | `workerPerformanceTier` (`worker-performance.ts:41`), `performanceScore` (`:52`) | source-verified | strong/steady/watch/poor from rolling score |
| Coaching/warnings | `coachWorker` (`:132`), `warnWorker` (`:163`) | source-verified | bounded events persist score changes |
| Review score | `taskReviewScore` (`:85`) | source-verified | consumed by `verifyTask` floor check (`delegation.ts:309`) |
| Autonomy sole grant | `setAutonomyPolicy` (`:191-229`) | source-verified | caller cannot set `autoVerify` without the tool |
| Failed review recovery | `verifyTask` owner branch (`delegation.ts:268-282`) | source-verified | reassign/re-verify; not destructive (except FOR-01 foreman limitation) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` registered once. |
| Reachable | Employed foreman required; policy thresholds validated 0..1. |
| Executed | Dispatcher → handler → persisted worker seam; review gate reads same seam. |
| Effective | Coaching changes score and therefore `taskReviewScore`/review authority. |
| Observable/recoverable | `get_worker_performance` publishes tier/score/delegation quality; failed review recoverable by owner. |
| Settled/durable | Seams persist through Night (`advanceWorkerPerformanceNight`, `:232`). |
| Repeatable/economical | Deterministic scoring; no run executed. |

## Stage-specific trace

`setAutonomyPolicy` is the only writer of `reviewThreshold`/`autoVerify` on a foreman seam (`worker-performance.ts:191-229`), and it validates both the foreman role and the 0..1 threshold. `coachWorker`/`warnWorker` move the rolling score with bounded event caps (`MAX_COACHING_EVENTS = 4`, `MAX_WARNINGS = 6`, `:32-33`). A failed review is recoverable via re-assignment and owner re-verification, not destructive.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: coaching a foreman from score 0.85 to 0.95 raises `taskReviewScore` for review.
- Negative: a caller-supplied `autoVerify` argument at task assignment cannot grant review authority.
- Probe status: **not run**.
