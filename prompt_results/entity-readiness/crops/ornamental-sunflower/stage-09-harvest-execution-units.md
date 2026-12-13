# Stage 9 — Harvest execution, stem/bunch units and quality

**Stage question:** Does a real cut mint an integer bunch lot with a florist grade, debit nutrient removal and roll back on rejection?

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
| Flower handler shared | `src/farmbench/engine/crop-completion-harvest.ts` (~406) → `#applyFlowerHarvestCompletion` | source-verified | confirmed |
| Bunch unit and integer count | `harvestToInventory({ unit: FLOWER_SALE_UNIT, harvestedQuantity: bunches })` | source-verified | confirmed |
| Unique lot id | `FL-${order.id}` | source-verified | confirmed |
| Persisted florist grade | `grade: quality.grade` | source-verified | confirmed |
| No bushel/lb conversion in settlement | unit bunch; `moisturePct: null`, `testWeight: null` | source-verified | confirmed |
| Nutrient removal debited | `settleCropNutrientsAtHarvest` in the handler | source-verified | confirmed |
| Rejection rolls back | gate throws or cooling queues before mint | source-verified | confirmed |
| Caller cannot claim grade a | grade derived internally | source-verified | confirmed |
| Harvest summary per crop-year | `upsertHarvestSummary` | source-verified | confirmed |

## Trace

`harvest_field` → gate → overlay → grade → cooling gate → lot mint → nutrient settlement → labour → summary → stand reset/clear.
