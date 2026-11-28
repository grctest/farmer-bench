# Stage 1 — Identity, catalog and discovery

Verifies the intended line id, construction cost and tool exposure against current source.

| Claim | Evidence | Class |
|---|---|---|
| Line exists as `flower_grading` | `engine/postharvest.ts#POSTHARVEST_LINES:81-91` (350k¢, 300kg/day, 15% premium, `florist_a`) | source-verified |
| Built once as NAV-bearing structure | `build_postharvestLine` (`:320-394`) via `tools/registry/crop-animal-expansion.ts#build_postharvest_line:68-93` | source-verified |
| Stages grade→cool→pack reachable | grade via `process_harvest_lot`, cool via `hold_flowers` (`storage.ts:1034`), pack/bouquet via `process_value_added_batch` | source-verified |
| Prompt's `flower_grading_line` id absent | `PROCESSING_LINES` has `bouquet`/`wreath`/`dried_flowers` only (`value-added-processing.ts:141-185`) — FG-03 | source-verified |

**Trace:** `POSTHARVEST_LINES.flower_grading` → `build_postharvest_line` → `buildPostharvestLine` → structures + `extendedSystems.postharvest.lines` → `get_postharvest_status`.
**Verdict:** PASS with FG-03 (doc/id drift; capability present).
