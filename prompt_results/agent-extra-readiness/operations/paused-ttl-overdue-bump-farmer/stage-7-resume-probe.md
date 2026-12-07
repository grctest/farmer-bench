# Stage 7 - Resume probe

Repair the machine and reactivate; does a still-in-TTL order resume as documented?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `resume_work_order` / `activate_work_order`. |
| Registration/availability | Registered scheduler tools (`src/farmbench/tools/registry/scheduler.ts:1370-1403`, `392-414`). |
| Handler | Resume path checks operator qualification, re-validates through `autoResumeDecision`, requires a resumable machine, then rebinds the operator. |
| Engine mutation | `resumeWorkOrder` sets status `active`, binds operator, clears pause stamps (`src/farmbench/engine/scheduler/work-orders.ts:806-831`). |
| Scheduler/Night caller | Repaired-machine recovery also auto-resumes `paused_operator` orders whose reason is `machine breakdown` once the machine is serviceable (`src/farmbench/engine/scheduler/index.ts:1683-1785`). |
| Persisted state/invariants | Pause stamps cleared; machine binding must still be owned, delivered, serviceable and unclaimed (`resumableMachineFor`, `src/farmbench/tools/registry/scheduler.ts:1558-1599`). |
| Observation/alert | Tool result code (`OK`, `WEATHER_WINDOW_CLOSED`, `OPERATOR_EXHAUSTED`, `NO_MACHINE`, ...). |
| Ledger/NAV | Resume itself posts nothing; a cancel decision posts sunk cost. |
| Source symbol | `src/farmbench/tools/registry/scheduler.ts` resume handler; `src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

Within the TTL and with an open window, a repaired machine plus a free qualified operator resumes the order through the documented re-validation rather than a bare status flip. The manual path also refuses an unqualified/exhausted operator before rebinding (`src/farmbench/tools/registry/scheduler.ts:1350-1368`), and the Night plan rebinds only through `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:2050-2056`).

Past the TTL, the same call returns a cancel decision and applies it with sunk-cost booking. The probe cannot be executed here (no dispatcher run); the source path is verified.

This stage is functional.
