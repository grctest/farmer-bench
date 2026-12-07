# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No dedicated tool; evidence is persisted work-order and worker state plus notices. |
| Registration/availability | Scheduler is in the standard system set (`src/farmbench/engine/systems.ts:171-185`). |
| Handler | Binding mutations are real state transitions, not notices. |
| Engine mutation | `reserveWorkOrder`/`activateWorkOrder`/`resumeWorkOrder` write operator ids. |
| Scheduler/Night caller | Every phase tick. |
| Persisted state/invariants | `assertStateInvariants` at the end of `runScheduler` (`src/farmbench/engine/scheduler/index.ts:1460`). |
| Observation/alert | `resumeTelemetry`, `WORK_ORDER_PAUSED`, capacity notices. |
| Ledger/NAV | Fuel/wear/cancel postings. |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `#applyResumeDecisionPlan`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

For dispatch and tool paths, source shows an illegal operator cannot be written into a binding. The Night resume plan is the exception (finding F14-1) - it can bind an operator without the daylight/work-window gate - so the claim "only qualified, non-fatigued, daylight operators in settled work" is not fully established. Qualification and fatigue still hold there, because `applyResumeDecisionPlan` calls `operatorQualifiedForOperation`.

A fixed-seed year would settle these into the work-order list and replay deterministically (canonical hash + golden/reference checks, `README.md:3,47`), but this audit did not execute it and cannot report realized counts.

This stage is partially functional.
