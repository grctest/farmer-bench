# Stage 1 — Orientation — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

Use `get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity` and `get_upcoming_obligations` to discover pool depth, candidate skill/reliability/wage asks, crew slots, fatigue, morale, payroll due state and enabling tools before hiring.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | hire market in `laborToolEntries` `registry/labor.ts`; performance in `laborPerformanceToolEntries`; obligations in `financeToolEntries` | Exposed | source-verified |
| Provider schema / fallback / aliases | `seasonPhase`/`season_phase` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `externalLaborAllowed` gating `registry.ts:504` | Enforced | source-verified |
| Handler | `labor.ts:507-533` reads `hireMarketPoolSize`/`hireMarketCandidate` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | Night labour pass `labor-system.ts:993` | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants` | Guarded | source-verified |
| Observation | `buildObservation` readiness crew, `rampDaysRemaining` `observe.ts:326` | Partial | source-verified |
| Ledger / NAV / scoring | obligations payable wall | Partial | source-verified |

## Positive path

`get_hire_market` returns `seasonPhase`, `isPeak`, pool size and per-candidate skill/reliability/wage; `get_worker_performance` returns score, moraleBand and resignationRisk; `get_action_capacity` reports the same slots as `capacityResourcesForState`.

## Negative / guard path

`observe.ts` readiness crew has no `payAccruedCents` or `payrollOverdueDays`; `get_worker_performance` needs an explicit `workerId`. The agent cannot see accrued pay or lateness without the obligations tool, so retention risk is hidden at orientation.

## Exact citations

- `src/farmbench/tools/registry/labor.ts` (`:507`, `:523`, `:526`, `:532`)
- `src/farmbench/engine/labour-management.ts#hireMarketPoolSize` (`:575`)
- `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`)
- `src/farmbench/engine/observe.ts` (`:326`)
- `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (`:118`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-05 | Medium | No pay-accrual/lateness field in readiness observation; performance read needs explicit `workerId`. |
