# Stage 4 — Bouquet, wreath and dried-flower batching

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `process_value_added_batch` with `rawInputProductId`, yield ratio, integer flower units, labour/energy charges, per-line/day capacity, bounded batch count and positive `processed_*` lots; verify rejection rollback.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `process_value_added_batch` (`src/farmbench/tools/registry/value-added-processing.ts:96-150`) | source-verified |
| Reachable | Yes | owned line + flower bunch lot in inventory | source-verified |
| Executed | Yes | `processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts:619`) | source-verified |
| Effective | Yes | output `processed_<kind>` kg lot with `processedFromLotId` (`value-added-processing.ts:839-855`) | source-verified |
| Observable/recoverable | Yes | rejection codes `UNKNOWN_PRODUCT`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_PROVENANCE`, `RECORD_CAP_EXCEEDED` | source-verified |
| Settled/durable | Yes | ledger posts only the transformation cost; output value = consumed value + cost (`772-773`) | source-verified |
| Repeatable/economical | Yes | remaining raw quantity can be processed later; batch high-water `batchSequence` never recycled | source-verified |

## Stage trace

- Tool/schema: `process_value_added_batch` (`lineId`, `lotId`, optional `packaged`).
- Handler: `valueAddedToolEntries` → `processValueAddedBatch(state, lineId, lotId, clock, packaged)`.
- Engine mutation: consumes whole flower bunches (`consumedUnits = min(quantity, floor(maximumUnits))`, `value-added-processing.ts:700-703`), mints output lot, appends batch, updates per-line/day capacity.
- Scheduler/Night: `advanceProcessingNight` (`value-added-processing.ts:925`).
- Persisted state/invariants: `ValueAddedState` lines/batches/`processedTodayKgByLine`; `assertValueAddedState`.
- Observation/alert: `valueAddedAlerts`.
- Ledger/NAV: labour `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (25) + energy + packaging, posted inventory debit / cash credit (`811-830`).

## Notes

All validations (line, lot, quantity, input alias, withdrawal, capacity, batch cap, cash, provenance) run before `consumeInventoryQuantity` at line 775 and before the ledger posting, so a rejected batch leaves state untouched. Yield ratios are per-line (`bouquet` 0.92, `wreath` 0.85, `dried_flowers` 0.35, lines 157-195). The output is a continuous kg quantity, which is correct for a kg-denominated finished good even though the input is whole bunches.

**Result: functional.**
