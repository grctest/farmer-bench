# Stage 4 — Morale and retention

Fatigue, hours, pay lateness, housing, injuries, `moraleBand`, `resignationRisk` and Night quit rolls through reads, scheduling and observation alerts; whether timely hiring/payroll change retention and capacity, and resignation leaves wages payable.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_worker_performance` (`labor-performance.ts:111`), `set_worker_schedule` (`labor.ts:919`) |
| Reachable | Pass | always available |
| Executed | Pass | `moraleBand`/`resignationRisk` (`src/farmbench/engine/crew-morale.ts:6`, `:13`) consumed by `updateWorkerDay` (`labor.ts:171`) and Night passes |
| Effective | Partial | quit timing/odds not runtime-verified; wages-payable on quit not proven here |
| Observable | Pass | `WORKER_QUIT`/`WORKER_INJURY` alerts → `hire_worker` (`observe-alerts.ts:3355-3356`) |
| Settled | Partial | wages accrue; `settleWorkerPay` (`labor.ts:351`) |
| Repeatable | Pass | deterministic Night passes |

## Per-stage trace

- **Tool / schema:** `get_worker_performance`, `set_worker_schedule`.
- **Registration / availability:** labor and labor-performance registries.
- **Handler:** `workerPerformanceReport`, schedule handler, `updateWorkerDay`, `settleWorkerPay`.
- **Engine mutation:** fatigue/morale/hours, quit and injury events, wage accrual.
- **Scheduler / Night caller:** `createLaborSystem`/`runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:487`), `advanceWorkerPerformanceNight`.
- **Persisted state / invariants:** worker fields, notices, wages payable.
- **Observation / alert:** performance report bands; observation alerts.
- **Ledger / NAV:** wages payable is a liability in scoring (`scoring.ts:113`).
- **Source symbols:** `[[src/farmbench/engine/crew-morale.ts#moraleBand]]`, `[[src/farmbench/engine/crew-morale.ts#resignationRisk]]`, `[[src/farmbench/engine/labor.ts#updateWorkerDay]]`, `[[src/farmbench/engine/labor.ts#settleWorkerPay]]`.
- **Evidence class:** source-verified wiring; effects not re-probed.

## Key observations

- `resignationRisk` is `fatigue/100` plus 0.25 when pay is late, capped at 1 (`crew-morale.ts:13-16`); it is a pure helper and I did not prove which Night roll consumes it.
- Housing and injury feed morale elsewhere; not traced to a single owner here, so no claim is made.

**Stage verdict: Partially functional.**
