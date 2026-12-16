# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specific codes | `SPRAY_REQUIRED_CERTIFICATION` path yields a specific refusal; label taxonomy `BLOCKING_LABEL_REASONS` (`src/farmbench/tools/work-order-label-checks.ts`) | source-verified |
| Observable cert state | worker status publishes certifications (`src/farmbench/tools/registry/labor.ts:700-752`) | source-verified |

## Trace

- Tool: `get_worker_performance`, `get_field_status`
- Observation: cert and label readouts
- Symbols: `BLOCKING_LABEL_REASONS`
- Class: source-verified

## Assessment

Pass.
