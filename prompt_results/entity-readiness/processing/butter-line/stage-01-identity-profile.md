# Stage 1 - Identity and line profile

**Prompt claim.** The line is `butter` (Butter, 4,500,000c capital, 180 kg/day, 0.045 yield, 45-day shelf life, 9,500c/kg). Verify `PROCESSING_LINES`/`POSTHARVEST_LINES` load `butter`, `MAX_PROCESSING_LINES = 6` bounds records, and `get_value_added_status` exposes the profile from state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `butter` is a published processing line | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:70-82`) | source-verified | PASS - capital 4,500,000, capacity 180, labour 9, energy 260, yield 0.045, shelf life 45, register 9,500, input `milk` |
| Closed line vocabulary | `#isProcessingLineId` (`:473-475`) | source-verified | PASS |
| `POSTHARVEST_LINES` loads `butter` | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`postharvest.ts:45-102`) | source-verified | NOT APPLICABLE - butter is a value-added line; post-harvest ids are wash_pack, hydro_cooler, forced_air_cooler, grader_sizer, flower_grading |
| Six-line cap | `#MAX_PROCESSING_LINES` (`:289`), enforced `:660-662` | source-verified | PASS |
| Batch cap 24 | `#MAX_PROCESSING_BATCHES` (`:292`), enforced `:800-802` | source-verified | PASS |
| Exactly one registry entry per tool | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (`:85-316`) | source-verified | PASS - four entries, no shadow registration in `src/` |
| Provider-visible, not placeholder | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#PLACEHOLDER_TOOL_NAMES` (`registry.ts:1031-1035`) | source-verified | PASS |
| Correct phase/domain | `field_work` M/A/E for build/process/status; `markets` M/A/E for dispose | source-verified | PASS |
| Status exposes the profile | `get_value_added_status` returns `profiles: PROCESSING_LINES` plus per-line state (`tools/registry/value-added-processing.ts:200-295`) | source-verified | PASS |
| Status reveals price from the register | `salePriceCentsPerKg = finishedGoodPriceCentsPerKg(lot.productId)` (`:235-236`) | source-verified | PASS |

## Trace

`PROCESSING_LINES.butter` is a compile-time `const` with all nine fields; `finishedGoodPriceCentsPerKg('processed_butter')` returns 9,500 through the `processed_` prefix slice (`value-added-processing.ts:207-215`). `get_value_added_status` is phase `*`, read-only, and takes no arguments; it derives capacity, used kilograms, batch age, shelf-life remaining and expected revenue from the persisted seam and the clock. No entry declares an `available(state)` predicate, so `availableToolsForState` filters only by phase.

## Findings

- BL-03 (grade `artisan` missing from the discount table; stage 5).
- BL-10 (status readout gaps; stage 7).
