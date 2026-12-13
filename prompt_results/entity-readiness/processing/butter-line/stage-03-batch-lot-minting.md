# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies 0.045 yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with an idempotency gap.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_value_added_batch` (`tools/registry/value-added-processing.ts:108-166`) | source-verified | PASS |
| Owned line required | `value-added-processing.ts:731-733` -> `UNKNOWN_ID` | source-verified | PASS |
| Real positive raw lot | `:735-737` -> `UNKNOWN_ID` / `INVALID_QUANTITY` | source-verified | PASS |
| Accepts `milk` | `rawInputProductId` and aliases (`:247-256`, `:749-758`) | source-verified | PASS |
| Consumes inventory | `consumeInventoryQuantity` (`:879-883`); remainder reported (`:935`, `:1004-1012`) | source-verified | PASS |
| 0.045 yield | `outputKg = floor(consumedKg * 0.045 * 1000)/1000` (`:839`) | source-verified | PASS |
| `processed_*` output | `productId: processed_butter` (`:945`) | source-verified | PASS |
| `VAL-LOT`/`VAL-BATCH` ids | `:889`, `:892`; sequence high-water persisted (`:884-888`, `:971`) | source-verified | PASS |
| Integer kilograms | kg with up to 3 decimals (`:839`) | source-verified | DESIGN DIFFERENCE - continuous mass is fractional by contract (`lat.md/crop-operations.md:100`) |
| Caller cannot set quantity | no quantity argument; consumed = min(source kg, capacity) (`:799`) | source-verified | PASS |
| Caller cannot set price | price-like args echoed in `ignoredArgs` (`tools/registry/value-added-processing.ts:149-161`) | source-verified | PASS |
| Per-line daily capacity | `processedDayKey`/`processedTodayKgByLine`, `CAPACITY_EXCEEDED` (`:783-798`) | source-verified | PASS |
| Batch cap 24 | `:800-802` | source-verified | PASS |
| Cash gate | `:854-860` | source-verified | PASS |
| Provenance required | `:865-867` -> `NO_PROVENANCE` | source-verified | PASS |
| Costs capitalised, no register margin | ledger inventory debit / cash credit (`:915-934`); output value = consumed + costs (`:876-877`) | source-verified | PASS |
| Chain audit | `recordChainAudit` (`:938-993`) | source-verified | PASS |
| Duplicate call guarded | none | source-verified | FAIL - BL-05 |

## Arithmetic check (source-derived)

10 kg milk -> 0.45 kg butter. Labour as shipped = 10 x 9 x 25 / 60 = 37.5c (should be 2,250c at 25c/min). Energy = 2,600c. Input = 925.94c. Output book = 3,563.44c, i.e. 7,918.8c/kg - below the 9,500c register, so the direct-channel book cap binds immediately (BL-02).

## Trace

`process_value_added_batch` -> `processValueAddedBatch` -> line/source/input/withdrawal/capacity/cap/unit-math/cash/provenance gates -> consume -> sequence -> batch record -> ledger -> finished lot (`processedFromLotId`) -> chain audit. The finished lot satisfies `traceabilityComplete` through `processedFromLotId` (`food-safety.ts:388-411`).

## Findings

- BL-05 (no idempotency guard).
- BL-04 (source quality not propagated).
