# Stage 1 — Identity, catalog and discovery (`flower_grading_line`)

Verdict: **not functional** (FGR-01, FGR-02). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Named profile | `PROCESSING_LINES` has cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers — **no** `flower_grading_line` | `engine/value-added-processing.ts:44–185` |
| Build path | `buildProcessingLine` rejects unknown kinds (`UNKNOWN_PRODUCT`) and only accepts `ProcessingLineId` keys | `value-added-processing.ts#buildProcessingLine:502–508`; `tools/registry/value-added-processing.ts:30–37` |
| Nearest row | `POSTHARVEST_LINES.flower_grading` exists but is kg-based, capacity 300 kg/day, fixed grade `florist_a` | `engine/postharvest.ts:81–91` |
| Stages | No grade/cool/pack/bouquet stage field in either profile table | `value-added-processing.ts:44–185`; `postharvest.ts:36–92` |
| Tool exposure | `build_processing_line` description lists bouquet/wreath/dried-flower, not the named line | `tools/registry/value-added-processing.ts:22–39` |
| Florist grades | `florist_a/b/c/cull` **do** exist in the canonical haircut table | `engine/grade-discounts.ts:61–64` |

## Complete trace

- **Public tool/action**: `build_processing_line { kind | lineKind }` and `build_postharvest_line { lineKind | kind }`.
- **Registration/availability**: entries at orders 144.2 and 141; provider-visible; no placeholder or shadow entry for `flower_grading_line`.
- **Handler → engine**: `isProcessingLineId('flower_grading_line')` is false, so the handler returns `UNKNOWN_PRODUCT` before any state change; `isPostharvestLineId('flower_grading')` is true but mints a different id.
- **Scheduler/Night**: no line to advance.
- **Persisted state/invariants**: no line row can be created; no NAV structure.
- **Observation/alert**: `get_value_added_status` publishes the eight real profiles only.
- **Ledger/NAV settlement**: none for the named entity.
- **Exact fix**: add a `flower_grading_line` row to `engine/value-added-processing.ts#PROCESSING_LINES` (id, capital, `capacityBunchesPerDay`, `stages: ['grade','cool','pack']`, per-batch cost, output `processed_bouquet`) and accept the id in `#buildProcessingLine`; alternatively rename/extend `POSTHARVEST_LINES.flower_grading` with the bunch and stage fields.
- **Positive regression**: `build_processing_line kind=flower_grading_line` returns OK with one NAV structure and a status row showing grade/cool/pack capacity.
- **Negative regression**: the same call with an unknown id returns `UNKNOWN_PRODUCT` and posts nothing.
