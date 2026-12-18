# Stage 8 — Performance, coaching and autonomy

**Gate:** `workerPerformanceTier`, `coachWorker`, `warnWorker` persist driver performance; performance feeds `workerSkillFactor` or `taskReviewScore`; `setAutonomyPolicy` governs review of delegated hauls; late deliveries affect performance; a failed review is recoverable.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Tiers/coach/warn persist | `worker-performance.ts:42-50,139-195` writes `performanceScore`, `coachingCount`, `warningCount` to the worker seam | source-verified |
| Performance feeds skill/settlement | `workerSkillFactor` reads `performanceScore` (`workforce.ts:1197-1208`); `taskReviewScore` reads it (`worker-performance.ts:86-106`) | source-verified |
| Autonomy policy governs haul review | `setAutonomyPolicy` (foreman only, `workerAvailable` check) sets `reviewThreshold`/`autoVerify` (`worker-performance.ts:197-240`); `verifyTask` haul branch requires `autoVerify` (`delegation.ts:299-306`) | source-verified |
| Night performance fold | `advanceWorkerPerformanceNight` (`worker-performance.ts:269-331`) scores verified/done/failed/refused tasks once by `lastScoredTaskId` | source-verified |
| Haul review folded into score | `applyPendingHaulReviews` (`worker-performance.ts:333-365`) scores `haulReview` once by `lastScoredHaulId` | source-verified |
| Failed review recoverable | `verifyTask` fails a critical task, `settleWorkerPay` withholds pay, `verify_task` releases (`labor.ts:399-441`, `delegation.ts:333-369`) | source-verified |
| Late delivery affects performance only via manager review | no state-derived lateness term in `applyPendingHaulReviews`; outcome is caller `ok`/`bad` (`delegation.ts:307-316`) → **LOG-07** | source-verified |
| Three separate scores | `reliabilityScoreFor` (attendance), `performanceScore` (quality), `delegationQuality` (review discipline) kept distinct (`worker-performance.ts:62-78`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `verify_task`.
- **Registration/availability:** `laborPerformanceToolEntries` orders 49.51–49.54 (`tools/registry/labor-performance.ts`); `delegationToolEntries` for `verify_task`.
- **Handler:** `coachWorker`/`warnWorker` bounded by `MAX_COACHING_EVENTS`/`MAX_WARNINGS`; `setAutonomyPolicy` validates foreman authority and availability.
- **Engine mutation:** `workerSeams[].performanceScore/reviewThreshold/autoVerify/lastScoredHaulId`; task `reviewState`.
- **Scheduler/Night caller:** `runNightDomainPasses` calls `advanceWorkerPerformanceNight` (`labor-system.ts:530`); `advanceDelegationNight` consults `autoVerify`.
- **Persisted state & invariants:** seam bounds in `invariants-foundation.ts:481-489`; `assertDelegationState` for task lifecycle.
- **Observation/alert:** `readiness.performance`, `delegationPolicies`, `reviewBacklog`; `workerPerformanceReport` includes tier/morale/resignation.
- **Ledger/NAV settlement:** withheld pay escrowed and released via same authority; no direct ledger effect from coaching.
- **Exact symbols:** `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `taskReviewScore`, `advanceWorkerPerformanceNight`, `applyPendingHaulReviews`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** Performance/autonomy persistence and review recovery are real. **LOG-07 (Low)** remains: late delivery only moves performance through a manager's subjective `verify_task` outcome, not from persisted delivery timing.
