# Stage 9 — Harvest execution, bunch units and quality grading

**Stage question:** Does a real cut mint an integer bunch lot with a florist grade, debit nutrient export, and roll back on rejection?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Flower harvest completion handler | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, called from `src/farmbench/engine/crop-completion-harvest.ts` (~407) | source-verified | confirmed |
| Lot is bunch-denominated | `harvestToInventory({ unit: FLOWER_SALE_UNIT, harvestedQuantity: bunches, ... })` | source-verified | confirmed |
| Unique lot id per order | `id: \`FL-${order.id}\`` | source-verified | confirmed |
| Florist grade persisted on the lot | `grade: quality.grade` from `evaluateFlowerQuality` → `FLOWER_GRADES` | source-verified | confirmed |
| Grade ladder a/b/c/cull | `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` | source-verified | confirmed |
| No bushel/test-weight logic | `moisturePct: null`, `testWeight: null`; unit bunch | source-verified | confirmed |
| Nutrient export debited per cut | `settleCropNutrientsAtHarvest` in the handler | source-verified | confirmed |
| No grain moisture discount | flower overlay returns null moisture; grade discounts are florist grade-based | source-verified | confirmed |
| Rejected cut rolls back | gate throws before lot mint; cooling gate queues without minting | source-verified | confirmed |
| Caller cannot claim grade a | grade comes from `evaluateFlowerQuality`, not args | source-verified | confirmed |
| Harvest summary reconciles per cut | `upsertHarvestSummary` with `unit`, `quantity`, revenue/cost | source-verified | confirmed |
| Cut labour posted | `postFlowerCutLabour` or ledger fallback | source-verified | confirmed |

## Trace

`harvest_field` → gate → `applyFlowerHarvestCompletion` → `harvestQualityOverlay` → `evaluateFlowerQuality` → cooling gate → `harvestToInventory` (bunch lot) → nutrient settlement → labour → inventory append → stand reset/clear → harvest summary. Rejections (window closed, cycle exhausted, no cooler, no overlay) happen before any lot or cash move.

## Gaps

- None Critical. Grade is a quality proxy without stem-length; noted in stage 8.
