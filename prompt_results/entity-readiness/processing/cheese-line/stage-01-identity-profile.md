# Stage 1 - Identity and line profile

**Prompt claim.** The line is `cheese` (Cheese, 9,000,000c capital, 120 kg/day, 0.11 yield, 60-day shelf life, 8,500c/kg). Verify `PROCESSING_LINES`/`POSTHARVEST_LINES` load `cheese`, `MAX_PROCESSING_LINES = 6` bounds records, and `get_value_added_status` exposes the profile from state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `cheese` is a published processing line | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:56-69`) | source-verified | PASS - one entry, all nine profile fields present |
| Line id is a closed vocabulary | `src/farmbench/engine/value-added-processing.ts#isProcessingLineId` (`:473-475`) uses `Object.hasOwn` | source-verified | PASS |
| `POSTHARVEST_LINES` loads `cheese` | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`postharvest.ts:45-102`) | source-verified | NOT APPLICABLE - cheese is a value-added line, not a post-harvest line; the five post-harvest ids are wash_pack, hydro_cooler, forced_air_cooler, grader_sizer, flower_grading |
| Record cap is 6 | `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_LINES` (`:289`) | source-verified | PASS - build checks `lines.length >= 6` at `:660-662` |
| Batch cap is 24 | `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` (`:292`) | source-verified | PASS - enforced at `:800-802` and by `assertValueAddedState` |
| Exactly one registry entry per tool | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (`:85-316`) | source-verified | PASS - four entries: build 144.2, process 145.2, status 146.2, dispose 146.3; no second declaration anywhere in `src/` |
| Provider-visible, not a placeholder | `src/farmbench/tools/registry.ts#providerVisibleTools` / `#PLACEHOLDER_TOOL_NAMES` (`registry.ts:1031-1035`) | source-verified | PASS - none of the four names is a placeholder |
| Correct phase/domain | entries declare `field_work` (build/process/status) and `markets` (dispose), phases `M/A/E` and `*` | source-verified | PASS |
| Status exposes the profile | `get_value_added_status` returns `profiles: PROCESSING_LINES`, `lines`, `batches`, `finishedLots` (`tools/registry/value-added-processing.ts:170-295`) | source-verified | PASS - profile is the published table plus per-line owned state (capacity, usedTodayKg, resaleValueCents, resaleSettlement) |

## Trace

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) spreads `valueAddedToolEntries` into one sorted catalog. The `cheese` profile is a `const` object with `inputProductId: 'milk'` and `inputAliases: ['milk']`; `finishedGoodPriceCentsPerKg('processed_cheese')` slices the `processed_` prefix and returns `PROCESSING_LINES.cheese.salePriceCentsPerKg` (8,500) at `value-added-processing.ts:207-215`. The status handler at `tools/registry/value-added-processing.ts:177-293` reads the persisted `extendedSystems.valueAdded` seam and reports each line's capacity, used kilograms for the current day key, structure resale value and auction settlement, plus batch age and shelf-life remaining. It does not read a caller argument at all.

There is no `available(state)` predicate on any of the four entries, so `availableToolsForState` does not hide them; phase is the only gate (`isToolAvailableInPhase`).

## Findings

- CL-03 (grade `artisan` is not in `GRADE_DISCOUNTS`; see stage 5).
- CL-10 (status readout lacks an enabling tool for unspoiled lots; see stage 7).
