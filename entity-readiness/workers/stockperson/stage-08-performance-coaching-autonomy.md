# Stage 8 — Performance, coaching and autonomy

**Verdict:** Partially functional. Performance tiers, coaching, warnings and foreman autonomy policy are live and persist; performance feeds chore grading and `workerSkillFactor`, but failed critical reviews remain unrecoverable and the agent cannot see a worker's specialty.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` registered once | `registry/labor-performance.ts:19-147` | source-verified |
| Reachable | Pass | Coach needs completed task; autonomy needs an employed foreman | `worker-performance.ts:132-160,191-214` | source-verified |
| Executed | Pass | Night pass folds each finished task once by `lastScoredTaskId` | `worker-performance.ts:232-293`; `labor-system.ts:593` | source-verified |
| Effective | Partial | Score feeds `workerSkillFactor` and `gradeTaskWork`; review-floor auto-verify works, but failed review cannot be reopened | `workforce.ts:650-661`; `task-assignments.ts:831-842`; `delegation.ts:258-280`; SP-03 | source-verified |
| Observable + recoverable | Fail | Readout advertises `verify_task` for failed tasks that `verifyTask` rejects | `labor-performance.ts:123-142`; `delegation.ts:203-210` | source-verified |
| Settled + durable | Pass | Score, coaching/warning/rework counts and review policy persist on seam | `worker-performance.ts:150-155,216-220,278-290` | source-verified |
| Repeatable + economical | Partial | Coaching capped at 4, warnings at 6; no stockperson profitability evidence | `worker-performance.ts:32-35` | source-verified |

## Full trace

**Public tool / action + exact schema.** `coach_worker`, `warn_worker` (`workerId|worker_id`), `set_autonomy_policy` (`workerId`, `reviewThreshold`, `autoVerify`), `get_worker_performance` (`workerId`) at `registry/labor-performance.ts:19-147`; closed fallback keys include `workerId`, `reviewThreshold|review_threshold`, `autoVerify|auto_verify`.

**Registration / availability predicate.** `laborPerformanceToolEntries` at `registry.ts:172`, once; no `available` predicate. `set_autonomy_policy` rejection offers `promote_worker` or `hire_worker` enabling hints (`registry/labor-performance.ts:94-102`).

**Handler.** `registry/labor-performance.ts:29-45,57-64,75-106,118-144` → `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `workerPerformanceReport` + `failedReviewWithholdingCents`.

**Engine mutation.** `workerPerformanceTier` bands strong>=0.85/steady>=0.65/watch>=0.45/poor (`worker-performance.ts:41-49`). `coachWorker` requires `tasksCompleted>=1`, cap 4, +0.05 (`:132-160`); `warnWorker` cap 6, -0.10 (`:163-188`); `setAutonomyPolicy` requires role `foreman`, threshold in [0,1], stores `reviewThreshold`/`autoVerify` (`:191-229`). `advanceWorkerPerformanceNight` folds `verified|done|failed|refused` once, EWMA 0.2, using `reviewState`/`workQuality` (`:232-293`). `taskReviewScore` uses `delegationQuality` and `performanceScore` (`:85-99`).

**Scheduler/Night caller.** `advanceWorkerPerformanceNight` in `runNightDomainPasses` (`labor-system.ts:593`) and `advanceDelegationNight` (`delegation.ts:258-280`) consults `reviewThreshold`/`autoVerify` for critical auto-verification.

**Persisted state + invariants.** `WorkerSeamState` fields `performanceScore`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount`, `lastScoredTaskId`, `reviewThreshold`, `autoVerify` in `state/foundation-seams.ts`; `assertDelegationState` (`invariants-extra.ts:483`) validates bounded task state.

**Observation / alert.** `get_worker_performance` data (score, tier, moraleBand, resignationRisk, counts, `delegationQuality`, `failedReviewTaskIds`, `reviewWithheldCents`) (`worker-performance.ts:296-331`; `registry/labor-performance.ts:129-142`); readiness view embeds the report (`observe-views.ts:1927`).

**Ledger / NAV settlement.** Coaching/warnings have no direct cash benefit (`registry/labor-performance.ts:28`). Performance affects pay through `workerSkillFactor` → chore `skillFactor` → `gradeTaskWork` → withheld critical pay, and through harvest settlement (`crop-completion.ts:1147`); herd-condition NAV remains via `zone-observability.ts:304`.

**Exact source symbols.** `worker-performance.ts#workerPerformanceTier:41`, `#coachWorker:132`, `#warnWorker:163`, `#setAutonomyPolicy:191`, `#advanceWorkerPerformanceNight:232`, `#taskReviewScore:85`, `#delegationQuality:61`, `#workerPerformanceReport:296`; `registry/labor-performance.ts#laborPerformanceToolEntries:19`; `delegation.ts#advanceDelegationNight:237`, `#verifyTask:191`; `labor.ts#settleWorkerPay:125`.

**Evidence class.** **source-verified**; no runtime probe of score trajectories.

## Findings

`SP-03` (High): failed critical review unrecoverable; `SP-05` (Medium): specialty not observable. See [findings-and-fixes.md](findings-and-fixes.md).
