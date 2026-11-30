# Stage 8 — Performance, coaching and autonomy

Scope: verify performance/coaching/autonomy persist for livestock hands, late/no-show statuses affect performance, and review is recoverable. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tier | `workerPerformanceTier`, `performanceScore` (`worker-performance.ts`) | source-verified | rolling score → tier |
| Coaching/warnings | `coachWorker`, `warnWorker` (`worker-performance.ts`) | source-verified | bounded persisted changes |
| Review feed | `taskReviewScore` consumed by `verifyTask` (`delegation.ts:309`) | source-verified | performance affects review |
| Autonomy policy | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified | foreman-only grant |
| Status effects | `noShowProbFor`, `resignedDay` feed seams/night advance | source-verified | late/no-show degrade standing |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` |
| Registration / availability | laborPerformance registry |
| Handler | dispatcher → handler → persisted worker seam |
| Engine mutation | score/threshold persisted |
| Scheduler/Night caller | `advanceWorkerPerformanceNight` |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | tier/score/delegation quality published |
| Ledger/NAV settlement | failed review withholds pay |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: coaching raises a livestock hand's `taskReviewScore`.
- Negative: `set_autonomy_policy` on a livestock hand returns `FOREMAN_NOT_AUTHORISED`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
