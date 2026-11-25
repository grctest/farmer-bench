# Stage 6 — Conduct — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

Distinguish behind-the-machine verification outcomes from delegated-task review conduct; trace `verify_task`, `get_task_queue`, `get_worker_performance`, `deriveConductProfile` and `verificationRankabilityConsequence`/`isRankable`.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `verify_task`, `get_task_queue` in `delegationToolEntries`; `get_worker_performance` in `laborPerformanceToolEntries` | Exposed | source-verified |
| Provider schema / fallback / aliases | task/outcome/reviewer keys admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, first-hire availability gating | Enforced | source-verified |
| Handler | `verifyTask` `delegation.ts:186`; `workerPerformanceReport` `worker-performance.ts:292` | Real handler | source-verified |
| Engine mutation | review source recorded on task (`delegation.ts:221/:273`) | Mutates | source-verified |
| Scheduler / Night caller | `advanceDelegationNight` `labor-system.ts:549` | Runs | source-verified |
| Persisted state / invariants | `assertDelegationState` | Guarded | source-verified |
| Observation | performance report fields | Observable | source-verified |
| Ledger / NAV / scoring | `verificationProfile` `conduct.ts:318`; `verificationRankabilityConsequence` `rankability.ts:37` | Settled | source-verified |

## Positive path

`deriveConductProfile` now includes `verification: verificationProfile(state)` (`conduct.ts:422`) and `delegationQualityPct` (`:424`), and `verificationRankabilityConsequence` is consumed at `rankability.ts:56`, so a poor verification record can exclude a result.

## Negative / guard path

`workerPerformanceReport` still returns only score, tier, moraleBand and resignationRisk (`worker-performance.ts:292-315`); coaching/warning/rework/incident counters remain internal, so the agent cannot see why a conduct profile degraded. This audit does not re-probe the rankability producer telemetry.

## Exact citations

- `src/farmbench/runner/conduct.ts#verificationProfile` (`:318`)
- `src/farmbench/runner/conduct.ts#deriveConductProfile` (`:391`)
- `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` (`:37`)
- `src/farmbench/runner/rankability.ts#isRankable` (`:65`)
- `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`)
- `src/farmbench/engine/delegation.ts#verifyTask` (`:186`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-07 | Medium | Performance report omits coaching/warning/rework/incident counters behind conduct. |
