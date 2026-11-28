# Stage 7 — Observation and alerts

Verifies capacity, batch age, shelf life and enabling tools are disclosed.

| Claim | Evidence | Class |
|---|---|---|
| Status tool exposes line state | `tools/registry/crop-animal-expansion.ts#get_postharvest_status:129-181` returns `lines`, `processedKg`, `profiles`, `capacityRemainingKgByLine`, `gradedLots` with `gradeAgeDays`/`shelfLifeDays`/`spoiled` and `enablingTool: 'sell_direct'` | source-verified |
| Capacity alert | `engine/observe-alerts.ts:1468-1469`: "no remaining capacity today … call process_harvest_lot tomorrow" | source-verified |
| Spoilage/value-added alert | `engine/observe-alerts.ts:1429`; `engine/observe-views.ts:508` enables `process_value_added_batch` | source-verified |
| Sale-block enabling tool | `tools/registry/market-channels.ts:650` returns `enablingTool: 'process_harvest_lot'`/`'get_food_safety_status'` | source-verified |

**Trace:** `buildObservation` → `observe-alerts`/`observe-views` → `get_postharvest_status` → enabling tool (`process_harvest_lot` → `sell_direct`). Rejections are specific and non-destructive.
**Verdict:** PASS.
