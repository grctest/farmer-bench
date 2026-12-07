# Stage 2: Set conditions

Does `setResumeConditions` record conditions the agent can later inspect?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `set_resume_conditions` (`src/farmbench/tools/registry/scheduler.ts:1232-1288`) |
| Registration/availability | tool action `set_resume_conditions`, phase `M/A/E` |
| Handler | `setResumeConditions` (`carry-over.ts:207-212`) → `parseResumeConditions` (`:160-204`) |
| Engine mutation | replaces `order.resumeConditions`; `action:clear` deletes it via `clearResumeConditions` (`:215-220`) |
| Scheduler/Night caller | none; agent-invoked |
| Persisted state/invariants | stored on `WorkOrderState.resumeConditions` (`work-orders.ts:507-508`) |
| Observation/alert | visible in `WorkOrderObservation.resumeConditions` (`observe.ts:1388`) and echoed in the tool result (`registry/scheduler.ts:1280-1287`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` |
| Evidence class | source-verified |

The parser rejects unknown keys and out-of-range numeric values, so the closed set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`) is enforced at write time. The tool returns `VALIDATION_ERROR` on a bad payload.
