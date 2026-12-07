# Stage 5 — Consumer system

Trace `runScheduler`; confirm it reads the freshly produced state rather than the previous tick's value.

## Verdict: Partial (it reads the previous tick's value)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | tick system `scheduler` |
| Registration/availability | `runScheduler` at `scheduler/index.ts:663` |
| Handler | dispatch loop |
| Engine mutation | pauses/advances work orders |
| Scheduler/Night caller | runs inside `runTick` at canonical index 3 |
| Persisted state/invariants | work-order status transitions |
| Observation/alert | `WORK_ORDER_PAUSED` notice (`scheduler/index.ts:880-881`) |
| Ledger/NAV | settlement of completed work |
| Source symbol | `src/farmbench/engine/scheduler/index.ts:886-909` |
| Evidence class | source-verified |

## Trace

The scheduler resolves `field` and pauses the order when `!field.trafficable && !trafficOverrideFor(order)` (`scheduler/index.ts:886-895`), with the reason `'field not trafficable'` (`:901`). The same read appears on the other dispatch paths (`:1156`, `:1626`, `:1706`).

At the moment the scheduler runs (index 3), agronomy (index 4) has not yet executed this tick, so `field.trafficable` is whatever the previous tick's agronomy pass wrote. The consumer is one phase stale for this dependency.
