# Stage 4 — Processing

**Verdict:** Fully functional. Batch processing consumes real source lots, applies yield ratios and integer kg, charges labor/energy, respects per-line/day capacity, and produces positive graded `processed_*` lots with chain-audit evidence.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Batch processing | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:578`; `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:44` | source-verified | pass |
| Harvest-lot processing | `src/farmbench/engine/postharvest.ts#processHarvestLot:397`; `#buildPostharvestLine:320` | source-verified | pass |
| Source draw / trim loss | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | pass |
| Prices / grades | `value-added-processing.ts#finishedGoodPriceCentsPerKg:195`; `src/farmbench/engine/grade-discounts.ts` | source-verified | pass |
| Duplicate guard | `processValueAddedBatch` one batch per source lineage (tightened in `d65e9624`) | source-verified | pass (recent change) |

## Complete trace

- **Exposed:** two processing tools with schemas admitting raw input aliases, kg/lb conversion and line ids; no shadow registration.
- **Reachable:** requires a live source lot, installed line, remaining daily capacity and cash for labor/energy.
- **Executed:** handler → engine mutation draws source quantity via `consumeInventoryQuantity`, validates kg/lb, bounds batches, creates positive graded output lot with provenance/withdrawal stamps.
- **Effective:** output value uses engine price, not caller price; `recordChainAudit` evidence persists; rejection rolls back without zeroing or duplicating inventory.
- **Observable/recoverable:** capacity alerts (`postharvestAlerts`) name the next tool; duplicate/zero-quantity rejections are specific and non-destructive.
- **Settled/durable:** transformation ledger postings balance; bounded lot/batch ids; persisted through Night.
- **Repeatable/economical:** a second batch cycle works (duplicate guard prevents re-processing the same lineage); profitability unverified.
- No open finding in this stage.
