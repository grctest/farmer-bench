# Stage 3 - Batch processing and lot minting

`processHarvestLot` draws a raw lot, applies trim loss, a grade premium and mints a `-GRADED` lot. Caller price/grade are never accepted.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Exposed | `process_harvest_lot` | `src/farmbench/tools/registry/crop-animal-expansion.ts:102-131` | Pass |
| Executed | `processHarvestLot` | `src/farmbench/engine/postharvest.ts:433-666` | Pass |
| Capacity | daily kg per line | `postharvest.ts:490-526` | Pass |
| Re-work guard | `ALREADY_GRADED` | `postharvest.ts:455-468` | Pass |
| Grade | `postharvestProduceGrade` | `postharvest.ts:106-125,577-595` | Pass |
| Ids | `<lot>-GRADED[-…]` | `postharvest.ts:564-572` | Pass |

## Trace

- Capacity is tracked per line per day key and pruned to the retained window (`postharvest.ts:490-507`).
- Trim loss `trimLossPct` reduces kept units; the value premium is `valuePremiumPct` over the kept value (`postharvest.ts:538-560`).
- The graded lot keeps `sourceLotId`, dated shelf life and `gradedSpoiled: false` (`postharvest.ts:590-595`).
- A lot already worked cannot be run again, preventing compounding (`postharvest.ts:455-468`).

## Verdict

Fully functional for batch processing. Quantity is unit-converted (bunches are integer-floored elsewhere); the kept quantity can be fractional for kg lots.
