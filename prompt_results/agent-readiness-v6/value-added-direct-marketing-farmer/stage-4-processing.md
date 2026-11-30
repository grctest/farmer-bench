# Stage 4 — Processing

**Verdict:** Fully functional. Batch processing consumes real source lots, applies yield ratios and integer kg, charges labor/energy, respects per-line/day capacity, and produces positive graded `processed_*` lots with chain-audit evidence.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Batch processing | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`; `registry/value-added-processing.ts#valueAddedToolEntries` | source-verified | pass |
| Harvest-lot processing | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified | pass |
| Source draw / trim loss | `engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | pass |
| Prices / grades | `value-added-processing.ts#finishedGoodPriceCentsPerKg`; `engine/grade-discounts.ts` | source-verified | pass |
| Duplicate guard | `processValueAddedBatch` `DUPLICATE_BATCH` at `:602-605` | source-verified | pass (recent fix) |

## Complete trace

- **Exposed:** two processing tools with schemas admitting raw input aliases, kg/lb conversion and line ids; no shadow.
- **Reachable:** requires live source lot, installed line, remaining daily capacity and cash for labor/energy.
- **Executed:** source quantity drawn via `consumeInventoryQuantity`; kg/lb validated; batches bounded; positive graded output with provenance/withdrawal stamps.
- **Effective:** output value uses engine price, not caller price; chain-audit evidence persists; rejection rolls back without zeroing/duplicating inventory.
- **Observable/recoverable:** capacity alerts name next tool; duplicate/zero-quantity rejections specific and non-destructive.
- **Settled/durable / repeatable:** transformation postings balance; bounded lot/batch ids; second cycle works. Profitability unverified.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
