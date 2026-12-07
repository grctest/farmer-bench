# Stage 4 - Shelf life and spoilage

`advanceProcessingNight` is called from the Night pass, ages finished batches, and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` once past shelf life.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Executed | Night caller | `advanceProcessingNight(next, clock)` | `src/farmbench/engine/labor-system.ts:500` | Pass |
| Executed | expiry test | `now >= produced + shelfLifeDays` | `value-added-processing.ts:931-938` | Pass |
| Effective | haircut | `valueCents * (1 - 0.6)` | `value-added-processing.ts:946-986` | Pass |
| Settled | ledger | losses debit / inventory credit | `value-added-processing.ts:954-973` | Pass |
| Durable | once-only | `!batch.spoiled` guard | `value-added-processing.ts:933-938` | Pass |

## Trace

- `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:294`).
- Expired batches are filtered by `producedYearIndex*365 + producedDay + shelfLifeDays` (`value-added-processing.ts:931-938`).
- The write-down is cash-neutral (losses/inventory) and marks `spoiled: true` on the batch (`value-added-processing.ts:942-998`).
- Batches whose output lot is gone are pruned by `activeProcessingBatches` before ageing (`value-added-processing.ts:524-534,932`).

## Verdict

Fully functional. An old curing lot loses 60% of book value exactly once, with a matching ledger entry.
