# Stage 8 — Performance, coaching and autonomy

Scope: verify performance/coaching persist and feed review, operator cannot self-verify, and failed review is recoverable. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tier | `workerPerformanceTier`/`performanceScore` (`worker-performance.ts`) | source-verified | rolling score → tier |
| Coaching/warnings | `coachWorker`, `warnWorker` (`worker-performance.ts`) | source-verified | bounded changes |
| Skill/review feed | `workerSkillFactor` (`workforce.ts`), `taskReviewScore` (`worker-performance.ts`) | source-verified | seam values consumed |
| Autonomy policy | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified | foreman-only review grant |
| Failed review recovery | `verifyTask` (`delegation.ts:221-324`) | source-verified | reassign/re-verify, non-destructive |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` |
| Registration / availability | laborPerformance registry |
| Handler | dispatcher → handler → persisted seam |
| Engine mutation | review gate reads same seam |
| Scheduler/Night caller | `advanceWorkerPerformanceNight` in Night pass |
| Persisted state / invariants | seams survive ticks |
| Observation / alert | tier/score/delegation quality published |
| Ledger/NAV settlement | failed review withholds pay; owner release path |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: coaching an operator raises `taskReviewScore` for reviewed work.
- Negative: `set_autonomy_policy` on an operator returns `FOREMAN_NOT_AUTHORISED`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
