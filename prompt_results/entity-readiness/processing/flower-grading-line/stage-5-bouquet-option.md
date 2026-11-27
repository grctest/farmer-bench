# Stage 5 — Bouquet value-added option (`flower_grading_line`)

Verdict: **partially functional** — a wired bouquet line exists but is not the graded-line output. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Profile present | `PROCESSING_LINES.bouquet`: capital 1,800,000¢, 160 kg/day, 40 min/kg, 60¢/kg energy, yield 0.92, 10-day shelf life, 4,200¢/kg register | `engine/value-added-processing.ts:146–158` |
| Input aliases | `cut_flowers`, `sunflower_flowers` | `value-added-processing.ts:155–156`, `FLOWER_INPUT_IDS:217–220` |
| Reachable | `build_processing_line kind=bouquet` and `process_value_added_batch` are live | `tools/registry/value-added-processing.ts:22–86` |
| Output | `processed_bouquet` lot with `VAL-LOT-…` id, integer kg, inherited flower grade and storage quality | `value-added-processing.ts:707–773` |
| Grade-blind | No requirement that input bunches be graded/packed; a cull bunch can enter the bouquet line | `value-added-processing.ts:610–619` |
| No packaging row | Only labour and energy are costed; no separate packaging/consumable posting | `value-added-processing.ts:665–672`, `729–748` |
| Cap friction | Six-line cap vs eight published profiles | `MAX_PROCESSING_LINES = 6` at line 277 |

## Complete trace

- **Tool/schema**: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`.
- **Availability**: domain `field_work`, phase `M/A/E`; status read-only in `*`.
- **Execution**: consumes real flower units, posts labour (25¢/min) plus energy, mints a finished lot and batch, records chain audit.
- **Scheduler/Night**: `advanceProcessingNight` spoils the batch after 10 days; live caller `engine/labor-system.ts:691`.
- **Persisted state/invariants**: lines, batches, lots, ledger; cap guard precedes posting.
- **Observation**: status reports `flowerGrade`, vase-life and `enablingTool:'process_value_added_batch'`.
- **Ledger/NAV**: structure resale value = capital; no packaging cost.
- **Exact fix**: in `engine/value-added-processing.ts#processValueAddedBatch`, require `isFlowerGrade(source.grade) && source.grade !== 'cull'` for `kind === 'bouquet'`, add a `packagingCentsPerKg` profile field posted through the same `postLedgerEntry`, and rename/expose the output as the `flower_grading_line` bouquet stage.
- **Positive regression**: a graded `florist_a` bunch produces a bouquet with packaging cost posted and grade preserved.
- **Negative regression**: a cull bunch or a caller-supplied grade cannot mint a bouquet; rejection is `UNGRADED_INPUT` with no cash or lot change.
