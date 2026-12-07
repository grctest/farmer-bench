# Stage 7 — Outcome

Reads: `delegationQuality`/`delegationQualityPct` in conduct, `get_worker_performance`,
`get_action_capacity`, completed field/herd work, fixed-seed 365-day result.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `deriveConductProfile` (`runner/conduct.ts:392`); `delegationQuality` (`engine/worker-performance.ts:61`) |
| Reachable | PASS | Read-only |
| Executed | PASS (source) | `advanceWorkerPerformanceNight` (`worker-performance.ts:232`), `gradeTaskWork` (`task-assignments.ts:574`) |
| Effective | PARTIAL | Skill/reliability/quality are separate (`DEFAULT_PERFORMANCE_SCORE = 0.85`, `worker-performance.ts:26`; `DEFAULT_RELIABILITY_SCORE = 0.85`, `task-assignments.ts:208`) |
| Observable | PASS | Performance and capacity reads |
| Settled/durable | PARTIAL | `scoreFarmRun` (`engine/scoring.ts:1028`); NAV via `state/nav.ts:53` |
| Repeatable/economical | NOT VERIFIED | No fixed-seed 365-day crew run; extra-hand capacity not economically proven |

## Trace
- Tool/schema: read-only performance/capacity.
- Registration/availability: performance tools in labor group.
- Handler: `delegationQuality` aggregates task review outcomes.
- Engine mutation: Night performance pass (`worker-performance.ts:232`).
- Scheduler/Night caller: scheduler capacity (`scheduler/capacity.ts:326`, `:635`).
- Persisted state/invariants: worker seams; NAV scoring (`scoring.ts:1028`).
- Observation/alert: conduct profile (`conduct.ts:392`).
- Ledger/NAV: `scoreFarmRun` includes assets/liabilities.
- Evidence class: source-verified for wiring; **economic result unproven**.
- CRE-01: source cannot prove extra hands create net-positive schedulable capacity after wages, hiring, comp and compliance. Needs a committed fixed-seed 365-day crew artifact.
