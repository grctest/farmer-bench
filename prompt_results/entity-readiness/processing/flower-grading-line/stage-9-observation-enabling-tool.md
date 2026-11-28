# Stage 9 — Observation and enabling tool

Verifies status readouts disclose the line, grade counts, shelf life and next tool.

| Claim | Evidence | Class |
|---|---|---|
| Status exposes line/batches | `tools/registry/crop-animal-expansion.ts#get_postharvest_status:129-181` (lines, capacity, graded lots with `gradeAgeDays`, `shelfLifeDays`, `spoiled`, `enablingTool: sell_direct`) | source-verified |
| Value-added status | `tools/registry/value-added-processing.ts#get_value_added_status:91-131` reports `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, `enablingTool: process_value_added_batch` | source-verified |
| Alerts | `engine/observe-alerts.ts:1429,1468` disclose spoilage and capacity with enabling tools | source-verified |
| Sale gate detects graded lot | `finishedGoodSaleGate`/`gradedLotSaleGate` require persisted lineage and shelf life (`value-added-processing.ts:332-451`); outlets return enabling tools | source-verified |
| Downstream gating | sales of raw cut bunches are ordinary crop sales; graded/packed output is required for the register price | source-verified |

**Trace:** `buildObservation` → status tools → enabling tool (`process_harvest_lot` / `hold_flowers` / `sell_direct`).
**Verdict:** PASS.
