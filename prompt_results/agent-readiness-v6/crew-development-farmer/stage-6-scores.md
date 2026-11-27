# Stage 6 — Scores (crew-development)

**Stage verdict:** Partially functional.

**Scope:** `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `verify_task`; rolling work quality, attendance reliability and review discipline kept separate, with `advanceWorkerPerformanceNight`, `rollWorkerReliabilityNight`, `advanceDelegationNight`, failed-review withholding and conduct reporting.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`workerId`, `autonomyPolicy`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handlers. |
| Handler | `src/farmbench/tools/registry/labor-performance.ts`, `src/farmbench/tools/registry/delegation.ts` | source-verified | Coach/warn/verify handlers. |
| Engine mutation | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `#coachWorker`, `#warnWorker`, `#setAutonomyPolicy`, `src/farmbench/engine/task-assignments.ts#gradeTaskWork`, `#rollWorkerReliabilityNight` | source-verified | Three separate scores. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/delegation.ts#advanceDelegationNight` | source-verified | Night rolls; failed reviews withheld. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Worker seams bounded. |
| Observation | `src/farmbench/runner/conduct.ts#deriveConductProfile`, `CrewReadinessObservation` (308–325) | source-verified | Conduct profile; no specialty/reliability in readiness view. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Withheld pay posts. |

## Positive path

`advanceWorkerPerformanceNight`, `rollWorkerReliabilityNight` and `advanceDelegationNight` update work quality, reliability and review discipline separately; `verify_task` grades once and `advanceDelegationNight` withholds pay on critical unreviewed work, with `deriveConductProfile` reporting conduct.

## Negative / guard path

`CrewReadinessObservation` omits `specialty` and `reliabilityScore`, so reliability is only available through `get_worker_performance`/task reads; `get_worker_performance` reports performance and farm-wide delegation quality, not per-worker reliability in the readiness view (CD-04).

## Findings

- CD-04 (Low): scores absent from observation — [findings-and-fixes.md](findings-and-fixes.md).
