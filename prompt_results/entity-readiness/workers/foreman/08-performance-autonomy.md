# Stage 8 — Performance, coaching and autonomy

**Gates assessed:** Exposed, Executed, Effective, Observable/recoverable. **Result: Partial** (F-C1, F-M1). Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Performance tier live | `engine/worker-performance.ts#workerPerformanceTier` :42-50, `#performanceScore` :53-55; bands strong/steady/watch/poor | source-verified |
| Coaching/warning change persisted performance | `coachWorker` :139-167 (+0.05, cap 1, requires ≥1 finished task), `warnWorker` :170-195 (−0.10, floor 0) | source-verified |
| Night performance fold persists truth | `advanceWorkerPerformanceNight` :270-331 (EWMA weight 0.2, once-per-task via `lastScoredTaskId`); `applyPendingHaulReviews` :340-365 | source-verified |
| Feeds review score/authority | `taskReviewScore` :86-106 uses `performanceScore(hand seam)` and `delegationQuality`; `nightAutoVerify` :491 uses it against `reviewThreshold` | source-verified |
| `setAutonomyPolicy` is sole grant of review power | only writer of seam `reviewThreshold`/`autoVerify` is :227-231; `verifyTask` :370-387 and `nightAutoVerify` :482-491 read them | source-verified |
| autoVerify cannot be set without the tool | no other caller writes `autoVerify`; native validation accepts it but provider schema omits it (F-C1) | source-verified |
| Failed review recoverable | `reinstructTask` (`delegation.ts:763-819`), `verifyTask` owner reopening releases bounded escrow (:406-412), terminal tickets refuse `TASK_NOT_REVIEWABLE` (:349-356) | source-verified |
| Manual override floor friction | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`; neutral defaults 0.85/0.5 make first override unreachable (F-M1) | source-verified |

## Complete trace

- **Public tool/action + schema:** `coach_worker` (49.51), `warn_worker` (49.52), `set_autonomy_policy` (49.53), `get_worker_performance` (49.54); `verify_task`, `reinstruct_task`.
- **Registration/availability:** `laborPerformanceToolEntries` spread once (`tools/registry.ts:192`); write tools M/A/E, read tool `*`.
- **Handler:** `setAutonomyPolicy` rejects non-foreman/unavailable/out-of-range; `coachWorker`/`warnWorker` mutate the seam with record caps.
- **Engine mutation:** `workerSeams.performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`, `lastScoredTaskId`.
- **Scheduler/Night caller:** `runNightDomainPasses` calls `advanceWorkerPerformanceNight` (`labor-system.ts:530`) once per Night; `delegationPolicyObservations` previews the same authority (`delegation.ts:521-576`).
- **Persisted state/invariants:** seam bounded by `state/invariants-foundation.ts#assertWorkerSeams` :451-459.
- **Observation/alert:** `get_worker_performance` reports score/tier/morale band/resignation risk/threshold/autoVerify/failed task ids (`labor-performance.ts:118-148`); `delegationPolicies` in observations.
- **Ledger/NAV:** coaching/warnings carry no cash benefit; `delegationQuality` feeds conduct (`runner/conduct.ts`), rankability telemetry `UNVERIFIED_DELEGATED_WORK` (`runner/rankability.ts:48,63-64`).
- **Exact source symbols:** `workerPerformanceTier`, `performanceScore`, `delegationQuality`, `taskReviewScore`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `advanceWorkerPerformanceNight`.
- **Evidence class:** source-verified.

## Assessment

Performance and autonomy are persisted, bounded and read by the review gate; recovery is non-destructive. The stage is Partial only because the grant boolean `autoVerify` is missing from the exported schema (F-C1, core-loop blocker) and the manual override floor is awkward at defaults (F-M1). No runtime success claim.
