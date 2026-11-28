# Stage 8: Performance, coaching and autonomy

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tier | `workerPerformanceTier`/`performanceScore` (`worker-performance.ts:41,52`) | source-verified | persisted rolling score |
| Coaching/warnings | `coachWorker` (`:132`), `warnWorker` (`:163`) | source-verified | bounded changes, caps 4/6 (`:32-33`) |
| Skill/price feed | `workerSkillFactor` (`workforce.ts:1114`), `taskReviewScore` (`worker-performance.ts:85`) | source-verified | performance/seam values consumed |
| Autonomy policy | `setAutonomyPolicy` (`:191-229`) | source-verified | foreman-only review grant; operator cannot self-verify |
| Failed review recovery | `verifyTask` (`delegation.ts:221-324`) | source-verified | reassign/re-verify, non-destructive |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` registered once. |
| Reachable | Employed operator for performance tools; foreman for policy. |
| Executed | Dispatcher → handler → persisted seam; review gate reads same seam. |
| Effective | Coaching changes persisted performance; review authority stays with owner/authorized foreman. |
| Observable/recoverable | `get_worker_performance` publishes tier/score/delegation quality; failed review recoverable. |
| Settled/durable | Seams persist through Night (`advanceWorkerPerformanceNight`, `:232`). |
| Repeatable/economical | Deterministic scoring; no run executed. |

## Stage-specific trace

`setAutonomyPolicy` grants review authority only to an employed foreman and validates `reviewThreshold ∈ [0,1]` (`worker-performance.ts:196-218`); an operator cannot call it to self-verify. `coachWorker`/`warnWorker` move the rolling score, which feeds `taskReviewScore` used by `verifyTask` (`delegation.ts:309`). A failed review is recoverable by reassignment and owner re-verification.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: coaching an operator raises `taskReviewScore` for reviewed work.
- Negative: `set_autonomy_policy` on an operator returns `FOREMAN_NOT_AUTHORISED`.
- Probe status: **not run**.
