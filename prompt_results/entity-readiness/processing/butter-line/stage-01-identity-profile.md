# Stage 1 - Identity and line profile

The `butter` line exists once in `PROCESSING_LINES` with the published profile, is bounded by the six-line cap, and `get_value_added_status` publishes the profile table from state.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | `butter`: capital 4,500,000, capacity 180, yield 0.045, shelf 45, price 9,500, input `milk` | `src/farmbench/engine/value-added-processing.ts:69-81` | source-verified |
| Exposed | one `build_processing_line` entry; kind validated by `isProcessingLineId` | `tools/registry/value-added-processing.ts:74-94`; `value-added-processing.ts:374-376` | source-verified |
| Exposed | `get_value_added_status` single read-only `*` tool returning `profiles` | `tools/registry/value-added-processing.ts:151-207` | source-verified |
| Reachable | no prerequisite; phase `M/A/E` | `tools/registry.ts:747-771` | source-verified |
| Bounded | `MAX_PROCESSING_LINES = 6` | `value-added-processing.ts:288`, `:555-557` | source-verified |
| Invariant | cap and known kind | `state/invariants-extra.ts:846-868` | source-verified |

## Trace

- Public tools: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good` (`tools/registry/value-added-processing.ts:73-229`).
- Handler: `buildProcessingLine` looks up `PROCESSING_LINES[kind]` (`value-added-processing.ts:547-548`).
- Persisted state: `extendedSystems.valueAdded.lines`.
- Observation: status returns lines/batches/profiles (`tools/registry/value-added-processing.ts:164-167`).
- Invariants: `invariants-extra.ts:849-868`.

## Premise drift

`POSTHARVEST_LINES` (`postharvest.ts:45-101`) does not contain `butter`; it is a separate line family. See F-BUTTER-05.

## Stage verdict

Fully functional.
