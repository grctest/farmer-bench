# Stage 01 — Identity and line profile — postharvest lines

**Stage verdict:** Fully functional (source-verified)

Four priced, bounded line profiles load from state; `get_postharvest_status` publishes the profiles and line records.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Four line profiles | `engine/postharvest.ts#POSTHARVEST_LINES:37-93` | source-verified | PASS — wash_pack/hydro_cooler/forced_air_cooler/grader_sizer present. |
| Eight-line cap | `engine/postharvest.ts#MAX_POSTHARVEST_LINES:129` | source-verified | PASS — distinct from MAX_PROCESSING_LINES=6. |
| Window vs shelf life | `engine/postharvest.ts:137,155` | source-verified | PASS — 7-day age window vs 7-day graded life. |
| Status profile | `tools/registry/crop-animal-expansion.ts:129-186` | source-verified | PASS — profiles + capacity + graded age. |

## Complete trace

1. Public tool: `get_postharvest_status` (phase `*`, read-only) and `build_postharvest_line`.
2. Registration: one entry each in `cropAnimalExpansionToolEntries` (orders 141/143).
3. Availability: no domain prerequisite; reachable once a line is installed.
4. Engine: profiles are the authority for capacity, cost and grade; status derives remaining capacity from `processedKg`.
5. Persistence: line records on `extendedSystems.postharvest.lines` plus NAV-bearing structures.
6. Observation: graded lots list id, age, shelf life, spoiled flag and `enablingTool: 'sell_direct'`.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity and line profile**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
