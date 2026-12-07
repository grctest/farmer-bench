# Stage 6 - System wiring

Does `createSchedulerSystem` wire these gates into the live scheduling pass?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Tick system factory. |
| Registration/availability | `createSchedulerSystem` at `src/farmbench/engine/scheduler/index.ts:2079`; registered first among farm systems in `createStandardSystems` (`src/farmbench/engine/systems.ts:171-185`). |
| Handler | The system derives capacity once, runs Night automations/carry-over, then `runScheduler`. |
| Engine mutation | Yes - work-order dispatch, progress, pause, resume, fuel/wear posting. |
| Scheduler/Night caller | The tick pipeline calls the system each phase; the four-phase clock supplies `completedClock`. |
| Persisted state/invariants | `runScheduler` ends with `assertStateInvariants` (`src/farmbench/engine/scheduler/index.ts:1460`). |
| Observation/alert | Effects streamed into notices. |
| Ledger/NAV | Fuel and wear posted by the system; sunk costs on cancels. |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`. |
| Evidence class | source-verified. |

## Trace

The factory is the real entry point, and it calls `operatorQualifiedForOperation` in all binding paths described above. Capacity is derived once per tick so dispatch, reserve hold and `get_action_capacity` agree. The system is part of the standard system set, not a test-only helper.

This stage is functional.
