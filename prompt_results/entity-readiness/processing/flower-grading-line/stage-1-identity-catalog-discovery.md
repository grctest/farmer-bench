# Stage 1 — Identity, catalog and discovery — flower grading line

**Stage verdict:** PASS (FG-03) (source-verified)

The intended line exists as `POSTHARVEST_LINES.flower_grading`, not as the prompt's `PROCESSING_LINES.flower_grading_line`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Line profile | `engine/postharvest.ts#POSTHARVEST_LINES:82-92` | source-verified | PASS — 350,000¢/300kg/florist_a. |
| Build tool | `tools/registry/crop-animal-expansion.ts:68-93` | source-verified | PASS — build_postharvest_line. |
| Id drift | `engine/value-added-processing.ts#PROCESSING_LINES:44-185` | source-verified | FAIL — FG-03: no flower_grading_line key. |
| Grade ladder | `engine/flower-quality.ts#flowerHarvestGrade:53-65` | source-verified | PASS — a/b/c/cull exists. |

## Complete trace

1. Public tools: `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`.
2. Registration: one entry each in `cropAnimalExpansionToolEntries`; no placeholder.
3. Availability: no domain prerequisite; reachable once a grading line is installed.
4. Engine: profile is priced/NAV-bearing with a 300 kg/day capacity.
5. Persistence: line record on `extendedSystems.postharvest.lines` plus a structure.
6. Observation: status publishes profiles and remaining capacity.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: FG-03. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
