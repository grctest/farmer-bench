# Stage 1 - Identity and line profile

The `cheese` line exists once in `PROCESSING_LINES` with the published profile, is bounded by the six-line cap, and `get_value_added_status` publishes the profile table from state.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | `cheese` entry with capital 9,000,000, capacity 120, yield 0.11, shelf 60, price 8,500, input `milk` | `src/farmbench/engine/value-added-processing.ts:56-68` (`PROCESSING_LINES`) | source-verified |
| Exposed | exactly one `build_processing_line` entry; kind validated by `isProcessingLineId` | `src/farmbench/tools/registry/value-added-processing.ts:74-94`; `value-added-processing.ts:374-376` | source-verified |
| Exposed | `get_value_added_status` is a single provider-visible, read-only, phase `*` tool that returns `profiles: PROCESSING_LINES` | `src/farmbench/tools/registry/value-added-processing.ts:151-207` | source-verified |
| Reachable | no prerequisite on `build_processing_line`/`process_value_added_batch`; always in phase `M/A/E` | `registry.ts` `availableToolsForState` 747-771; registry entries phase `M/A/E` | source-verified |
| Bounded | `MAX_PROCESSING_LINES = 6` enforced at build | `value-added-processing.ts:288`, `:555-557` | source-verified |
| Invariant | line count `<= MAX_PROCESSING_LINES`, kind is a known line | `src/farmbench/engine/state/invariants-extra.ts:846-868` (`assertValueAddedState`) | source-verified |

## Trace

- Public tools: `build_processing_line` (`kind`/`lineKind`), `process_value_added_batch` (`lineId`/`line_id`, `lotId`/`lot_id`, optional `packaged`), `get_value_added_status` (read-only), `dispose_expired_finished_good` (`lotId`/`lot_id`) - `registry/value-added-processing.ts:73-229`.
- Registration: four ordered entries (144.2, 145.2, 146.2, 146.3); none is a placeholder; `providerVisibleTools` includes them (`registry.ts:773-780`).
- Handler: `buildProcessingLine` looks up `PROCESSING_LINES[kind]` and returns `UNKNOWN_PRODUCT` for an unknown kind (`value-added-processing.ts:547-548`).
- Engine mutation: none in this stage beyond line creation (stage 2).
- Scheduler/Night: not applicable.
- Persisted state: `extendedSystems.valueAdded.lines` (`ValueAddedState`, `value-added-processing.ts:471-481`).
- Observation: `get_value_added_status` returns `lines`, `batches`, `profiles` and finished lots (`registry/value-added-processing.ts:161-206`).
- Ledger/NAV: capital postings in stage 2.
- Invariants: cap and kind validity (`invariants-extra.ts:849-868`).

## Premise drift (recorded, not a defect)

The prompt asks to verify that `PROCESSING_LINES`/`POSTHARVEST_LINES` load `cheese`. `POSTHARVEST_LINES` (`src/farmbench/engine/postharvest.ts:45-101`) contains only `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading`; it does not and should not contain `cheese`. The two tables are distinct line families that interact only through graded raw lots (stage 6). See finding F-CHEESE-05.

## Stage verdict

Fully functional for the identity/profile contract. The cross-family claim in the prompt is stale but the actual mechanism is correct.
