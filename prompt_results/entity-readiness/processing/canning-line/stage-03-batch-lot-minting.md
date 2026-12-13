# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies 0.9 yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with intake-laundering and idempotency gaps.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_value_added_batch` (`tools/registry/value-added-processing.ts:108-166`) | source-verified | PASS |
| Owned line required | `value-added-processing.ts:731-733` -> `UNKNOWN_ID` | source-verified | PASS |
| Real positive raw lot | `:735-737` | source-verified | PASS |
| Produce inputs accepted | `rawInputProductId` (`:247-256`), alias check (`:749-758`) | source-verified | PASS |
| Inventory consumed | `consumeInventoryQuantity` (`:879-883`); remainder reported (`:935`, `:1004-1012`) | source-verified | PASS |
| 0.9 yield | `outputKg = floor(consumedKg * 0.9 * 1000)/1000` (`:839`) | source-verified | PASS |
| `processed_*` output | `processed_canning` (`:945`) | source-verified | PASS |
| `VAL-LOT`/`VAL-BATCH` ids | `:889`, `:892`, sequence high-water persisted (`:971`) | source-verified | PASS |
| Integer kilograms | fractional kg to 3 decimals (`:839`) | source-verified | DESIGN DIFFERENCE - documented continuous-mass contract (`lat.md/crop-operations.md:100`) |
| Caller cannot set quantity | no quantity argument; consumed = min(source kg, capacity) (`:799`) | source-verified | PASS |
| Caller cannot set price | echoed `ignoredArgs` (`tools/registry/value-added-processing.ts:149-161`) | source-verified | PASS |
| Daily capacity per line | `:783-798` -> `CAPACITY_EXCEEDED` | source-verified | PASS |
| Batch cap | `:800-802` | source-verified | PASS |
| Cash gate | `:854-860` | source-verified | PASS |
| Provenance | `:865-867` -> `NO_PROVENANCE` | source-verified | PASS |
| Costs capitalised, no register margin | `:876-877`, `:915-934` | source-verified | PASS |
| Chain audit | `:938-993` | source-verified | PASS |
| Source lot lifecycle honoured | no check of `gradedSpoiled`, `gradedShelfLifeDays` or `gradedLotSaleGate` on the source (`:735-758`) | source-verified | FAIL - CN-03 |
| Duplicate call guarded | none (`:884-889`) | source-verified | FAIL - CN-06 |

## Arithmetic check (source-derived)

100 kg potato -> 90 kg canned. Labour as shipped = 100 x 14 x 25 / 60 = 583.3c (2,333.3c short of the named rate). Energy = 31,000c. Input = 2,645.5c. Output book (named labour) = 68,645.5c, i.e. 762.7c/kg - below the 1,140c grade-adjusted quote, so `sell_direct` returns exactly book value (CN-02).

## Trace

`process_value_added_batch` -> `processValueAddedBatch` -> line/source/input/withdrawal/capacity/cap/unit-math/cash/provenance gates -> consume -> sequence -> batch -> ledger -> finished lot -> chain audit. Because the source gate is incomplete, a `-GRADED` produce lot that has already passed its dated shelf life (and been written down and stamped `gradedSpoiled`) can still be canned into a fresh 365-day finished good.

## Findings

- CN-03 (High): expired/spoiled graded lots are accepted as raw input.
- CN-06 (Medium): no idempotency guard.
- CN-05 (Medium): raw-lot quality not propagated.
