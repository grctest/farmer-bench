# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies 0.97 yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with intake-laundering and idempotency gaps.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_value_added_batch` (`tools/registry/value-added-processing.ts:108-166`) | source-verified | PASS |
| Owned line required | `value-added-processing.ts:731-733` | source-verified | PASS |
| Real positive raw lot | `:735-737` | source-verified | PASS |
| Produce inputs accepted | `:247-256`, `:749-758` | source-verified | PASS |
| Inventory consumed | `consumeInventoryQuantity` (`:879-883`), remainder reported (`:935`, `:1004-1012`) | source-verified | PASS |
| 0.97 yield | `outputKg = floor(consumedKg * 0.97 * 1000)/1000` (`:839`) | source-verified | PASS |
| `processed_*` output | `processed_freezing` (`:945`) | source-verified | PASS |
| `VAL-LOT`/`VAL-BATCH` ids | `:889`, `:892`, high-water persisted (`:971`) | source-verified | PASS |
| Integer kilograms | fractional kg to 3 decimals (`:839`) | source-verified | DESIGN DIFFERENCE - documented continuous-mass contract (`lat.md/crop-operations.md:100`) |
| Caller cannot set quantity | no quantity argument (`:799`) | source-verified | PASS |
| Caller cannot set price | echoed `ignoredArgs` (`tools/registry/value-added-processing.ts:149-161`) | source-verified | PASS |
| Daily capacity | `:783-798` | source-verified | PASS |
| Batch cap | `:800-802` | source-verified | PASS |
| Cash gate | `:854-860` | source-verified | PASS |
| Provenance | `:865-867` | source-verified | PASS |
| Costs capitalised | `:876-877`, `:915-934` | source-verified | PASS |
| Chain audit | `:938-993` | source-verified | PASS |
| Source lifecycle honoured | no graded-lot check (`:735-758`) | source-verified | FAIL - FZ-03 |
| Duplicate call guarded | none (`:884-889`) | source-verified | FAIL - FZ-06 |

## Arithmetic check (source-derived)

100 kg potato -> 97 kg frozen. Labour as shipped = 100 x 6 x 25 / 60 = 250c (1,250c short of the named rate). Energy = 48,000c. Input = 2,645.5c. Output book (named labour) = 65,645.5c = 676.76c/kg, below the 1,425c grade-adjusted quote, so `sell_direct` returns exactly book (FZ-02).

## Trace

`process_value_added_batch` -> `processValueAddedBatch` -> line/source/input/withdrawal/capacity/cap/unit-math/cash/provenance -> consume -> sequence -> batch -> ledger -> finished lot -> chain audit. Because the source gate is incomplete, an expired `-GRADED` produce lot can be frozen into a fresh 180-day finished good.

## Findings

- FZ-03 (High): expired/spoiled graded lots accepted.
- FZ-06 (Medium): no idempotency guard.
- FZ-05 (Medium): raw-lot quality not propagated.
