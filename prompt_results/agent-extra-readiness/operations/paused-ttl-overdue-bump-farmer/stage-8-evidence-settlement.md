# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show the TTL and bump bounds in settled work-order state, or are they advisory?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No dedicated tool; evidence is the persisted work-order state and notices read through observation. |
| Registration/availability | Night block is part of `createSchedulerSystem`, which is registered in `createStandardSystems` before labor and finance (`src/farmbench/engine/systems.ts:171-185`). |
| Handler | TTL cancel, bump, and resume plan mutate real `FarmState.workOrders` (`src/farmbench/engine/scheduler/index.ts:2134-2323`). |
| Engine mutation | `overdueBumps`, `priority`, `status`, `pausedDay` are persisted; `applyResumeCancel` posts to the ledger. |
| Scheduler/Night caller | Runs on every Night tick, not on a notice-only path. |
| Persisted state/invariants | `assertStateInvariants` runs at the end of `runScheduler` (`src/farmbench/engine/scheduler/index.ts:1460`). |
| Observation/alert | `carryoverObservation` + `STALE_PAUSED_ORDER` / `OVERDUE_ORDER` notices. |
| Ledger/NAV | Sunk-cost posting only on the `applyResumeCancel` path; the Night TTL cancel posts nothing. |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/observe.ts#carryoverObservation`. |
| Evidence class | source-verified; committed-artifact baseline exists (`docs/reference/scripted-year-baseline.json`) but was not re-run. |

## Trace

The bounds are not advisory: they change persisted order state on every Night pass and priority feeds dispatch ordering. A fixed-seed year would settle these into the order list, and replay determinism is guarded by the canonical hash and the golden/reference checks described in `README.md:3,47`. This audit did **not** execute that year (runtime not re-probed), so the exact realized counts cannot be reported.

The settlement is incomplete on one path (finding F13-1): a TTL cancel releases the machine and operator but books no sunk cost, so the economic ledger does not reflect the abandoned work the way the resume-cancel path does.

This stage is partially functional.
