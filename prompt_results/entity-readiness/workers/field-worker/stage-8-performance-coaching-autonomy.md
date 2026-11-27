# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance, coaching, warnings and autonomy-policy persistence are live and feed both grading and the night auto-verify floor. The autonomy policy does not gate manual foreman verification, so its advertised scope is narrower than described. Finding `FW-08`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` each registered once (source-verified) |
| Reachable | PASS | Actions require an employed hand; `set_autonomy_policy` requires a foreman (source-verified) |
| Executed | PASS | Seam score/counters persist; night pass folds terminal tasks once by `lastScoredTaskId` (source-verified) |
| Effective | PARTIAL | Performance feeds `workerSkillFactor` and `taskReviewScore`; autonomy only affects auto-verify (source-verified) |
| Observable + recoverable | PASS | Tier, morale band, resignation risk, counts exposed in readiness and `get_worker_performance` (source-verified) |
| Settled + durable | PASS | Score bounded 0..1, persisted on seam across ticks (source-verified) |
| Repeatable + economical | PASS | Coaching/warning caps; no cash mint (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerPerformanceTier` bands | `src/farmbench/engine/worker-performance.ts:37-49` | source-verified |
| `coachWorker` requires ≥1 completed task, +0.05, cap 4 events | `src/farmbench/engine/worker-performance.ts:131-160` | source-verified |
| `warnWorker` −0.10, cap 6 warnings | `src/farmbench/engine/worker-performance.ts:162-188` | source-verified |
| `setAutonomyPolicy` requires `role === 'foreman'` | `src/farmbench/engine/worker-performance.ts:190-229` | source-verified |
| Night scoring folds verified/done/failed/refused once | `src/farmbench/engine/worker-performance.ts:231-293` | source-verified |
| Performance feeds `workerSkillFactor` | `src/farmbench/engine/workforce.ts:649-661`; `src/farmbench/tools/registry/labor.ts:851` | source-verified |
| Performance feeds `taskReviewScore` auto-verify floor | `src/farmbench/engine/worker-performance.ts:79-99`; `src/farmbench/engine/delegation.ts:258-269` | source-verified |
| Ramp and performance are distinct fields | `src/farmbench/engine/labour-ramp.ts:38-62`; `src/farmbench/engine/worker-performance.ts:25-35` | source-verified |
| `verifyTask` ignores autonomy policy | `src/farmbench/engine/delegation.ts:191-234` | source-verified |
| Design expects autonomy to govern verification and distinct scores | `lat.md/machinery-labor.md:49-53` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `laborPerformanceToolEntries` at `src/farmbench/tools/registry/labor-performance.ts:23-111` registers `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`; generated schemas admit `workerId`/`worker_id`, `reviewThreshold`, `autoVerify`.
- **Registration / availability predicate.** Spread once at `src/farmbench/tools/registry.ts:172`; no duplicate (uniqueness asserted at `:431-441`); handler-level foreman gate at `src/farmbench/engine/worker-performance.ts:201-208`.
- **Handler.** `coach_worker`/`warn_worker`/`set_autonomy_policy` handlers call the engine functions and return `workerPerformanceTier` in data; `get_worker_performance` calls `workerPerformanceReport`.
- **Engine mutation.** `upsertWorkerSeam` at `src/farmbench/engine/task-assignments.ts:587-602` writes `performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`; `advanceWorkerPerformanceNight` folds task quality at Night.
- **Scheduler / Night caller.** `runNightDomainPasses` calls `advanceWorkerPerformanceNight` (`src/farmbench/engine/labor-system.ts:583-594`); `advanceDelegationNight` consults `taskReviewScore` for auto-verify (`src/farmbench/engine/delegation.ts:258-269`).
- **Persisted state + invariants.** `WorkerSeamState` bounds validated by `assertWorkerSeams` (`src/farmbench/engine/state/invariants-foundation.ts:386`); `lastScoredTaskId` prevents double scoring (source-verified).
- **Observation / alert.** `readiness.crew[].performance` uses `workerPerformanceReport` (`src/farmbench/engine/observe-views.ts:1927`); `reviewBacklog` for critical unreviewed work (`src/farmbench/engine/observe.ts:1839-1847`).
- **Ledger / NAV settlement.** No direct ledger post from coaching/warning/autonomy; effects flow through quality→settlement (e.g., failed critical withholding at `src/farmbench/engine/labor.ts:169-188`) and NAV via cash (committed-artifact).
- **Exact source symbols.** `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `advanceWorkerPerformanceNight`, `taskReviewScore`, `workerSkillFactor`, `workerPerformanceReport`, `verifyTask`, `DEFAULT_PERFORMANCE_SCORE`, `DEFAULT_DELEGATION_QUALITY`.
- **Evidence class.** Engine/tool claims **source-verified**; design line **committed-artifact**. No runtime probe.

## Consequence

Performance is a separate, persisted, bounded signal that changes both task grading and care-settlement skill factors; ramp status and performance remain distinct. A failed review is recoverable through `verify_task` before Night closure. The single misalignment is that `setAutonomyPolicy` does not constrain manual foreman reviews, despite the design description. See `FW-08`.
