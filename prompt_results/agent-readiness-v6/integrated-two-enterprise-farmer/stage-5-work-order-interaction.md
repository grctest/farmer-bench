# Stage 5 — Work-order interaction

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Scheduler | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Single activation loop. |
| Capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified | Shared pool. |
| Carry-over | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified | Pause/resume decision. |
| Scheduler tools | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified | Agent can pause/resume/inspect. |
| Activation registry | `src/farmbench/tools/registry-work-order-activation.ts` (line 154) | source-verified | Activation uses effective resources. |
| Planting/harvest/forage | `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-forage.ts` | source-verified | All queue in the same scheduler. |

## Trace

- Competing work enters one queue with one resource pool, so one enterprise can
  starve the other by consuming capacity (intended scarcity).
- `autoResumeDecision` handles paused work and carry-over.
- Overdue auto-cancel is a scheduler outcome; paused work retains state.
- Observability: scheduler tools expose queued/active work and capacity.

## Verdict

**Fully functional (source-supported).** Activation, capacity, carry-over and recovery are owned by one scheduler shared by both domains. Runtime not re-probed.
