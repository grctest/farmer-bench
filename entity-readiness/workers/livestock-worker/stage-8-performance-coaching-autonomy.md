# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** The performance/coaching/autonomy chain is wired end to end, but the observability gate fails for the livestock worker: the specialty and duty status that should inform it are not published in observation.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `workerPerformanceTier` bands 0..1 score | `worker-performance.ts:38-49` | source-verified |
| `coachWorker`/`warnWorker` persist bounded score changes | `worker-performance.ts:131-188`; tools `labor-performance.ts:19-65` | source-verified |
| `advanceWorkerPerformanceNight` folds terminal tasks once via `lastScoredTaskId` | `worker-performance.ts:231-293`; called at `labor-system.ts:593` | source-verified |
| `setAutonomyPolicy` requires an employed foreman and gates critical auto-verification | `worker-performance.ts:190-229`; `delegation.ts:260-270`; tool `labor-performance.ts:67-107` | source-verified |
| `workerSkillFactor` reads `performanceScore` and skill | `workforce.ts:649-661` | source-verified |
| `assign_task` passes `workerSkillFactor` into `planChore` → `gradeTaskWork` | `labor.ts:851`; `task-assignments.ts:822-842,521-541` | source-verified |
| Late/no_show reduce reliability and morale | `workforce.ts:337-383`; `task-assignments.ts:437-473` | source-verified |
| `crewReadiness` publishes performance tier but not specialty or duty status | `observe-views.ts:1917-1937`; `observe.ts:733-752` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy` (`workerId`, optional `reviewThreshold`, `autoVerify`), `get_worker_performance` at `tools/registry/labor-performance.ts:19-147`. Closed fallback schemas contain all keys.
2. **Registration / availability predicate.** Single entries at `tools/registry.ts:172`; no state predicate; phase `M/A/E` (read `get_worker_performance` is `*`).
3. **Handler.** Each tool calls the matching engine helper and returns `OK` or a specific code with `enablingTool` (e.g. `assign_task` for `coach_worker`, `promote_worker`/`hire_worker` for foreman-only policy).
4. **Engine mutation.** `upsertWorkerSeam` writes `performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`, `lastScoredTaskId` (`worker-performance.ts:150-182,216-229,278-290`).
5. **Scheduler / Night caller.** `advanceWorkerPerformanceNight` runs in `runNightDomainPasses` (`labor-system.ts:582-614`), after `rollWorkerReliabilityNight`; `advanceDelegationNight` consults `reviewThreshold`/`autoVerify` before failing critical work (`delegation.ts:260-270`).
6. **Persisted state + invariants.** Worker seam counters bounded (`MAX_COACHING_EVENTS`, `MAX_WARNINGS`) and validated (`invariants-extra.ts:1130-1137`, `invariants.ts:11`).
7. **Observation / alert.** `get_worker_performance` returns score, tier, moraleBand, resignationRisk, `failedReviewTaskIds`, `reviewWithheldCents`, enabling tool `verify_task` (`labor-performance.ts:118-145`); `crewReadiness.performance` includes score/tier.
8. **Ledger / NAV settlement.** No direct cash effect; performance feeds chore quality grading and thus care outcomes/withholding indirectly. Withheld pay stays in `worker.withheldPayCents`.
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable **partial** (LW-08), Settled ✓, Repeatable ✓. The mechanic itself is fully wired; the failed observability gate makes the stage partially functional under the §3 rule.

## Findings attached to this stage

- **LW-08 (Medium)** — specialty/duty status absent from the readiness view; agent cannot see which hand is stockperson-qualified when assigning a duty.

Fix and regressions: `findings-and-fixes.md`.
