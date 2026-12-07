# Stage 1 - Tool exposure

Is `get_observation` registered, routed by the dispatcher, and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Tool registered | Pass | `tools/registry/observe.ts:315` | source-verified |
| `mode` argument parsed | Pass | `runner/dispatcher-transcript.ts:49-55` | source-verified |
| Delta path invoked by dispatcher | Pass | `dispatcher.ts:962-968` -> `observationWithSessionContext(...)` | source-verified |
| `observationDelta` live caller | Pass | `dispatcher-transcript.ts:97` (not test-only) | source-verified |
| Session baseline storage | Pass | `LAST_PROJECTED_OBSERVATION` (`dispatcher-transcript.ts:46,95-96`) | source-verified |

## Trace

- `get_observation` is a registered read-only tool.
- When the call carries `mode: 'delta'`, the dispatcher asks `observationWithSessionContext` for a delta; otherwise it gets the full projected view.
- The baseline is a per-session `WeakMap` holding the last projected observation, so the delta is computed against the previous call in the same session.
- The prompt's suspicion that this helper has no live caller is **stale** - the dispatcher path exists today. That is recorded as a verified non-defect, not a finding.
