# Stage 1 — Orientation

Reads that must disclose pool depth, candidate skill/reliability/wage asks, crew slots, fatigue, morale, payroll due state and enabling tools before hiring.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_hire_market` (`src/farmbench/tools/registry/labor.ts:856`), `get_action_capacity` (`scheduler.ts:192`), `get_upcoming_obligations` (`finance.ts:947`), `get_worker_performance` (`labor-performance.ts:111`), `get_observation` |
| Reachable | Pass | all read-only; `get_hire_market` seeded by run and crop-year week |
| Executed | Pass | pool from `hireMarketPoolSize`/`hireMarketCandidate` (`labour-management.ts:619`, `:717`) |
| Effective | Pass | same helpers the hire tool uses |
| Observable | Pass | candidates expose skill, reliability, wage ask (`labor.ts:872`) |
| Settled | n/a | read-only |
| Repeatable | Pass | deterministic seeded weekly pool |

## Per-stage trace

- **Tool / schema:** the five reads above; `set_worker_schedule` (`labor.ts:919`).
- **Registration / availability:** labor, scheduler, finance, labor-performance registries.
- **Handler:** `workerPerformanceReport`, hire-market reads, obligations reads.
- **Engine mutation:** none (reads).
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** reads labour, worker seams, finance obligations.
- **Observation / alert:** `noticeEnablingTool` maps `WORKER_INJURY`/`WORKER_QUIT` to `hire_worker` (`observe-alerts.ts:3355-3356`).
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/labour-management.ts#hireMarketPoolSize]]`, `[[src/farmbench/engine/labour-management.ts#hireMarketCandidate]]`, `[[src/farmbench/engine/worker-performance.ts#workerPerformanceReport]]`.
- **Evidence class:** source-verified.

## Notes

Payroll due state is observable through `get_upcoming_obligations` and the payroll notices (`Unpaid payroll ... pay_payroll`, `labor-system.ts:1068`), so the stage's requirement of no hidden status tool is met.

**Stage verdict: Fully functional.**
