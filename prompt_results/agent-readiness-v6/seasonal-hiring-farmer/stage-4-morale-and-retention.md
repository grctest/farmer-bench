# Stage 4 — Morale and retention — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

Follow fatigue, hours, pay lateness, housing, injuries, `moraleBand`, `resignationRisk` and Night quit rolls through `get_worker_performance`, `set_worker_schedule` and observation alerts.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | performance/schedule tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | schedule hours aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `workerPerformanceReport` `worker-performance.ts:292`; `updateWorkerDay` `labor.ts:82` | Real handler | source-verified |
| Engine mutation | Night quit roll `labor-system.ts:765` uses `resignationRisk(fatigue, payrollOverdueDays > 0)` | Mutates crew | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` `labor-system.ts:542`, `:993` | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants` | Guarded | source-verified |
| Observation | `noticeEnablingTool` now called `observe-views.ts:1853` | Observable | source-verified |
| Ledger / NAV / scoring | quit leaves accrued wages payable; `settleWorkerPay` `labor.ts:125` | Settled | source-verified |

## Positive path

`resignationRisk` now drives the Night quit probability (`labor-system.ts:765`), so fatigue and pay lateness raise turnover. `workerPerformanceReport` publishes `moraleBand` and `resignationRisk`, and alerts name enabling tools through `noticeEnablingTool`.

## Negative / guard path

`capacityResourcesForState` (`scheduler/capacity.ts:79`) is the binding capacity source, and `max(1, effectiveCrew - 1)` with a positive reserve can discard a whole hired slot, so a timely hire does not reliably add a schedulable slot. Retention cannot be proven to change capacity under source-only analysis.

## Exact citations

- `src/farmbench/engine/labor-system.ts` (`:542`, `:765`, `:993`)
- `src/farmbench/engine/crew-morale.ts#resignationRisk` (`:12`)
- `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`)
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:79`)
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (`:1463`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-04 | Medium | Capacity derivation can discard a hired slot (`max(1, effectiveCrew-1)`), weakening retention payoff. |
