# Stage 1 — Identity and line profile

## Question

Is the `cheese` line a published, bounded, state-driven processing profile that
`get_value_added_status` exposes from state?

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Published `cheese` profile | `src/farmbench/engine/value-added-processing.ts:61` `PROCESSING_LINES.cheese` | source-verified | label `Farmhouse cheese`; `capitalCents` 9,000,000; `capacityKgPerDay` 120; `labourMinutesPerKg` 18; `energyCentsPerKg` 420; `yieldRatio` 0.11; `shelfLifeDays` 60; `grade` `artisan`; `inputProductId` `milk`; `salePriceCentsPerKg` 8,500 |
| Bounded line records | `value-added-processing.ts:293` `MAX_PROCESSING_LINES = 6`; `buildProcessingLine` check; `invariants-extra.ts:1030` `assertValueAddedState` | source-verified | builder refuses the 7th line with `RECORD_CAP_EXCEEDED`; the invariant throws if `lines.length > 6` |
| Bounded batch records | `value-added-processing.ts:296` `MAX_PROCESSING_BATCHES = 24` | source-verified | builder of batches refuses the 25th live batch with `RECORD_CAP_EXCEEDED`; invariant throws above 24 |
| Line id shape | `buildProcessingLine` | source-verified | `VAL-<kind>-<yearIndex>-<day>-<seq>` with a monotone `lineHighWater` (no reuse after decommission) |
| Status exposes profile from state | `tools/registry/value-added-processing.ts:193` `get_value_added_status` | source-verified | returns `profiles: PROCESSING_LINES` plus state-derived `lines` (id, kind, label, capacityKgPerDay, usedTodayKg, remainingKg, resaleValueCents), `batches`, `finishedLots` |
| Observation projection | `engine/observe-alerts.ts:2619` `valueAddedObservation`; `engine/observe.ts:6534` | source-verified | publishes lines (capacity/used/remaining, yield, shelf life, price, input ids, capital, labour, energy) and batches (age, daysToExpiry, shelfLifeDays, sourceGrade, output quantities/values) |
| Postharvest lines distinct | `src/farmbench/engine/postharvest.ts:47` `POSTHARVEST_LINES` | source-verified | wash/pack, hydro/forced-air cooler, grader/sizer, flower grading; **no cheese postharvest line** (cheese is a value-added line, not a postharvest one) |
| Duplicate registration / placeholder | `tools/registry.ts` `TOOL_BY_NAME` build, `valueAddedToolEntries` | source-verified | `build_processing_line` (order 144.2), `process_value_added_batch` (145.2), `get_value_added_status` (146.2), `dispose_expired_finished_good` (146.3), `decommission_processing_line` (146.5) each occur once; no `placeholder: true` |
| Domain / phase | tool definitions | source-verified | build/process/dispose/decommission: `domain: field_work|markets|operations`, `phase: 'M/A/E'`; status: `phase: '*'`, `readOnly: true` |
| Availability predicate | `tools/registry.ts:1093` `availableToolsForState` | source-verified | no `available` predicate and no `prerequisite` on the five tools; they are phase-gated only (`isToolAvailableInPhase`) |

## Trace

- **Public tool**: `get_value_added_status` (read-only, every phase), `build_processing_line`,
  `process_value_added_batch`.
- **Schema**: generated from `fallbackInputSchema` + `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:1392`); admits `kind`/`lineKind`, `lineId`/`line_id`,
  `lotId`/`lot_id`, `packaged`. `build_processing_line` has **no required-args entry** in
  `REQUIRED_TOOL_ARGS` (finding F-05).
- **Handler**: `valueAddedToolEntries` invoke wrappers.
- **Engine**: `PROCESSING_LINES` is a module constant (no catalog loader), and state carries only
  the owned `ProcessingLineState` rows and `ProcessingBatchState` rows.
- **Persisted state**: `state.extendedSystems.valueAdded.{lines, batches, batchSequence, lineHighWater, processedDayKey, processedTodayKgByLine}`.
- **Invariant**: `assertValueAddedState` is registered in `assertStateInvariants`
  (`invariants.ts:168`), so every full tick validates bounds, ids, days and per-line kg.
- **Observation**: `get_value_added_status` and `buildObservation().valueAdded`.

## Status

- **Outcome: fully functional (source-verified)** for the identity/profile gate.
- Evidence class: `source-verified` only. No fixed-seed probe was executed.
- Caveat: `get_value_added_status` publishes the *static* profile table (`profiles`) beside the
  *state-derived* owned lines; a caller reading only `profiles` must not assume the line is owned.

