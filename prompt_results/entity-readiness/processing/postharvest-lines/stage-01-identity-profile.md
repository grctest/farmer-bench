# Stage 1 - Identity and line profile

**Prompt claim.** The postharvest lines are `wash_pack`, `hydro_cooler`, `forced_air_cooler` and `grader_sizer`, with per-line capital and throughput in `POSTHARVEST_LINES`. Verify `POSTHARVEST_LINES` loads each id, `MAX_POSTHARVEST_LINES = 8` bounds the record set (not `MAX_PROCESSING_LINES = 6`), `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a processing window rather than a shelf life, and that `get_postharvest_status` exposes the line state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Four named ids are published | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`postharvest.ts:45-102`): wash_pack, hydro_cooler, forced_air_cooler, grader_sizer (plus flower_grading) | source-verified | PASS |
| Per-line capital and throughput | 1,200,000/4,000; 900,000/6,000; 700,000/5,000; 500,000/8,000 (`:45-89`) | source-verified | PASS |
| Eight-line cap, not six | `#MAX_POSTHARVEST_LINES = 8` (`:160`), enforced by `buildPostharvestLine` (`:367-369`) | source-verified | PASS |
| Value-added cap is separate | `value-added-processing.ts#MAX_PROCESSING_LINES = 6` (`:289`) | source-verified | PASS - distinct seams |
| Processing window is 7 days | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`) used only by `pruneProcessedDays` (`:294-330`) for the capacity ledger | source-verified | PASS - not a shelf life |
| Graded shelf life is separate | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:185`), stamped `:590-593` | source-verified | PASS - a second, distinct 7-day concept |
| Status tool exposed | `get_postharvest_status` (`tools/registry/crop-animal-expansion.ts:136-200`), phase `*`, read-only | source-verified | PASS - reports lines, profiles, processed kg, remaining capacity, graded lots with age/shelf life/spoiled/enabling tool |
| Build tool exposed once | `build_postharvest_line` (`crop-animal-expansion.ts:70-103`) | source-verified | PASS |
| Process tool exposed once | `process_harvest_lot` (`crop-animal-expansion.ts:104-134`) | source-verified | PASS |
| Closed line vocabulary | `#isPostharvestLineId` (`:332-334`) | source-verified | PASS |

## Trace

`POSTHARVEST_LINES` is the closed profile table for the post-harvest seam; `isPostharvestLineId` gates the build kind at `crop-animal-expansion.ts:80-82`. `availableToolsForState` applies only phase (M/A/E for build/process; `*` for status) - no `available(state)` predicate is declared. The capacity ledger key is `year:day` (`postharvest.ts:437`) and is pruned by the 7-day window and the three-key cap.

## Findings

- PH-08 (Low): the prompt's stage text names value-added symbols for this seam (see stage 3).
