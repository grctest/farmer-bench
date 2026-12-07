# Stage 1 - Identity and line profile

The `canning` line exists once in `PROCESSING_LINES` with the published profile, is bounded by the six-line cap, and `get_value_added_status` publishes the profile from state.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | `canning`: capital 3,200,000, capacity 240, yield 0.9, shelf 365, price 1,200, input `produce` | `src/farmbench/engine/value-added-processing.ts:82-104` | source-verified |
| Exposed | one `build_processing_line` entry | `tools/registry/value-added-processing.ts:74-94` | source-verified |
| Exposed | status tool returns `profiles` | `tools/registry/value-added-processing.ts:151-207` | source-verified |
| Reachable | no prerequisite; phase `M/A/E` | `tools/registry.ts:747-771` | source-verified |
| Bounded | `MAX_PROCESSING_LINES = 6` | `value-added-processing.ts:288`, `:555-557` | source-verified |
| Invariant | cap and known kind | `state/invariants-extra.ts:846-868` | source-verified |

## Trace

- Public tools: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`.
- Handler: `buildProcessingLine` validates kind (`value-added-processing.ts:547-548`).
- Persisted state: `extendedSystems.valueAdded.lines`.
- Observation: status returns lines/batches/profiles.

## Premise drift

`POSTHARVEST_LINES` (`postharvest.ts:45-101`) does not contain `canning`; the two are separate line families. F-CANNING-12.

## Stage verdict

Fully functional.
