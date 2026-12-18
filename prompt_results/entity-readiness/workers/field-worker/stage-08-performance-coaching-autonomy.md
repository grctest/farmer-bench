# Stage 8 — Performance, coaching and autonomy

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `workerPerformanceTier` persists field-worker performance | Bands strong ≥0.85, steady ≥0.65, watch ≥0.45, poor otherwise; score on `workerSeams.performanceScore` | `worker-performance.ts#workerPerformanceTier:42–50`, `#performanceScore:53–55` | source-verified |
| `coachWorker`/`warnWorker` persist feedback | +0.05 / −0.10 bounded score changes, coaching/warning caps, seam writes, non-mutating refusals for unknown/capped workers | `worker-performance.ts#coachWorker:139–167`, `#warnWorker:170–195` | source-verified |
| Performance feeds `workerSkillFactor`/`taskReviewScore` | `workerSkillFactor` reads seam `performanceScore`; `taskReviewScore = min(delegationQuality(prior tasks), performanceScore(seam))` | `workforce.ts:1198`; `worker-performance.ts#taskReviewScore:86–106` | source-verified |
| `setAutonomyPolicy` governs foreman review | Requires employed foreman, available, `reviewThreshold ∈ [0,1]`, `autoVerify`; `verifyTask` refuses `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` without it | `worker-performance.ts#setAutonomyPolicy:198–240`; `delegation.ts:370–387` | source-verified |
| Ramp status and performance distinct | Ramp derived from hire stamps/skill (`labour-ramp.ts`), performance from task quality (`worker-performance.ts`), reliability from attendance (`task-assignments.ts`), delegation quality from reviews — four separate numbers | `labour-ramp.ts:55–78`; `worker-performance.ts:62–78`; `task-assignments.ts#reliabilityScoreFor` | source-verified |
| Failed review recoverable | Owner may reopen a failed critical ticket; foreman override needs `taskReviewScore ≥ 0.9` | `delegation.ts#verifyTask:333–346` | source-verified |

## Complete trace

- **Public tool / schema:** `laborPerformanceToolEntries` registers `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` with `workerId`, `reviewThreshold`, `autoVerify`.
- **Registration / availability:** single entries; `delegationQuality` surfaced to conduct profile as `delegationQualityPct`.
- **Handler / execution:** feedback actions mutate only the seam; `advanceWorkerPerformanceNight` folds verified/done/failed/refused lifecycle tasks once, using persisted `workQuality` from `gradeTaskWork`.
- **Engine mutation:** `workerSeams.performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`; `taskAssignments.reviewState/reviewSource`.
- **Scheduler / Night caller:** `advanceWorkerPerformanceNight` called from `runNightDomainPasses` (`labor-system.ts:530`); `advanceDelegationNight` consults `autoVerify` for critical auto-verification.
- **Persisted state / invariants:** seam state and task review state; `assertWithholdingReconciled` ties pay holds to failed tasks.
- **Observation / alert:** `CrewReadinessObservation.performance.score/tier`, `reviewThreshold`, `autoVerify`, `taskReviewScore`; `get_worker_performance` publishes `delegationQuality`.
- **Ledger / NAV:** no direct cash movement from feedback; performance changes settlement through `workerSkillFactor` on harvest.
- **Evidence class:** source-verified.

## Notes / findings

None. The three numbers (attendance reliability, rolling work quality, review discipline) are deliberately not collapsed.
