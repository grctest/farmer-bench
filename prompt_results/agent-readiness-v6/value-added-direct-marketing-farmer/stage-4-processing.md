# Stage 4 - Processing

Goal: `process_harvest_lot` and `process_value_added_batch` consume source lots, respect yield ratio, integer kg, labour/energy, per-line/day capacity, bounded batches, positive `processed_*` lots, chain-audit evidence and rejection rollback.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | both actions registered; `process_value_added_batch` has no quantity prefill in the wizard by design | committed-artifact |
| Reachable | pass | needs a line, an accepted raw lot and remaining daily capacity | committed-artifact |
| Executed | pass | `processValueAddedBatch` (887) consumes through `consumeInventoryQuantity` and charges `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` | source-verified (symbol) |
| Effective | pass | output mass never exceeds the line yield ratio; flower bunches stay whole; continuous mass may be fractional; graded output priced from the register | committed-artifact |
| Observable / recoverable | pass | rejection before any mutation when no capacity; raw remainder can be processed later | committed-artifact |
| Settled / durable | pass | active-batch cap plus monotonic `VAL-BATCH` sequence give uniqueness; labour and energy post with the batch | committed-artifact |

## Trace

- Tools: `process_harvest_lot`, `process_value_added_batch`.
- Owner symbols: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (887); `src/farmbench/engine/postharvest.ts#processHarvestLot`.
- Night caller: none for the mutation (synchronous); Night only ages the output.
- Invariants: `assertValueAddedState`.
- Ledger/NAV: raw inventory down, finished inventory up, labour/energy expense.

## Findings

None confirmed.
