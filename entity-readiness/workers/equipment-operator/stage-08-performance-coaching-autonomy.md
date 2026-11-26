# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Fully functional.** Performance accrues from finished tasks, coaching/warning are bounded and persisted, and foreman self-review obeys a state-derived review floor.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `workerPerformanceTier` maps score to bands | `src/farmbench/engine/worker-performance.ts#workerPerformanceTier:41-49` | source-verified | Observable pass |
| `coachWorker` / `warnWorker` persist bounded feedback | `worker-performance.ts#coachWorker:132-160`, `#warnWorker:163-188` | source-verified | Executed pass |
| `advanceWorkerPerformanceNight` scores finished tasks once | `worker-performance.ts#advanceWorkerPerformanceNight:232-293`; `labor-system.ts#runNightDomainPasses:593` | source-verified | Effective pass |
| Performance feeds `workerSkillFactor` / `taskReviewScore` | `workforce.ts#workerSkillFactor:650-661`; `worker-performance.ts#taskReviewScore:85-99` | source-verified | Effective pass |
| `setAutonomyPolicy` gates foreman self-review | `worker-performance.ts#setAutonomyPolicy:191-229`; `delegation.ts#advanceDelegationNight:258-270` | source-verified | Effective pass |
| Failed review recoverable via `verify_task` | `labor.ts#settleWorkerPay:156-165`; `tools/registry/labor-performance.ts:94-102` | source-verified | Recoverable pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy` (`reviewThreshold`, `autoVerify`, `workerId`), `get_worker_performance` (read-only), `verify_task`. Schemas are generated (`input-schema-fallbacks.json` includes `autoVerify`, `reviewThreshold` for `set_autonomy_policy`).

**Registration / availability predicate.** `laborPerformanceToolEntries` spread once into `TOOL_REGISTRY` (`registry.ts:172`); `set_autonomy_policy` engine-side requires an employed worker with `role === 'foreman'` (`worker-performance.ts:201-208`), and rejection returns `promote_worker`/`hire_worker` as enabling tool (`tools/registry/labor-performance.ts:94-102`).

**Handler.** `tools/registry/labor-performance.ts#coach_worker:29-45`, `#warn_worker:57-64`, `#set_autonomy_policy:75-106`, `#get_worker_performance:118-144`. All call the engine helpers with state and the named worker id.

**Engine mutation.** `upsertWorkerSeam` writes `performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`, `lastScoredTaskId`; night scoring uses EWMA 0.2 with `workQuality` grading (`worker-performance.ts:256-290`). `coachWorker` requires `tasksCompleted >= 1`, so a freshly hired operator cannot be coached without real work (`worker-performance.ts:143-145`).

**Scheduler / Night caller.** `advanceWorkerPerformanceNight` runs Night (`labor-system.ts:593`); `advanceDelegationNight` consults `reviewThreshold`/`autoVerify` before auto-verifying critical work (`delegation.ts:260-270`); `delegationQuality` feeds conduct (`lat.md/machinery-labor.md:53`).

**Persisted state + invariants.** `workerSeams.performanceScore/reviewThreshold/autoVerify/counts`, bounded by `assertWorkerSeams` (`invariants-foundation.ts:416-436`).

**Observation / alert.** `get_worker_performance` reports score, tier, morale band, resignation risk, failed-review task ids and withheld pay (`tools/registry/labor-performance.ts:129-142`); `readiness.crew[].performance` mirrors it (`observe-views.ts:1927`).

**Ledger / NAV settlement.** No direct posting for coaching/warning; withheld pay is priced from failed task hours and released only after `verify_task` (`labor.ts#failedReviewWithholdingCents:170-188`), so performance cannot mint cash.

**Exact source symbols.** `worker-performance.ts#workerPerformanceTier:41`, `#coachWorker:132`, `#warnWorker:163`, `#setAutonomyPolicy:191`, `#advanceWorkerPerformanceNight:232`, `#taskReviewScore:85`; `delegation.ts#advanceDelegationNight:237`; `tools/registry/labor-performance.ts#laborPerformanceToolEntries:19`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

None new. See `findings-and-fixes.md`.
