# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specific refusals | `CONTRACTOR_UNAVAILABLE`, `ENABLING_TOOL_REQUIRED`, `TILLAGE_SYSTEM`-style refusal with enabling tool (`hire-contractor.ts:264-300`, `:814`, `:1009`) | source-verified |
| Readable capacity | `crewPoolStatus` publishes per-service quotes and the split verdict (`src/farmbench/engine/workforce.ts`) | source-verified |
| Non-destructive | refusals return the original state | source-verified |

## Trace

- Tool: `get_action_capacity`/labour status
- Observation: `crewPoolStatus`
- Class: source-verified

## Assessment

Pass.
