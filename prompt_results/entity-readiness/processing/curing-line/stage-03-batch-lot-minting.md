# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies 0.72 yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with an idempotency gap.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_value_added_batch` (`tools/registry/value-added-processing.ts:108-166`) | source-verified | PASS |
| Owned line required | `value-added-processing.ts:731-733` | source-verified | PASS |
| Real positive raw lot | `:735-737` | source-verified | PASS |
| Meat inputs accepted | `:247-256`, `:749-758` | source-verified | PASS |
| Inventory consumed | `consumeInventoryQuantity` (`:879-883`), remainder reported (`:935`, `:1004-1012`) | source-verified | PASS |
| 0.72 yield | `outputKg = floor(consumedKg * 0.72 * 1000)/1000` (`:839`) | source-verified | PASS |
| `processed_*` output | `processed_curing` (`:945`) | source-verified | PASS |
| `VAL-LOT`/`VAL-BATCH` ids | `:889`, `:892`, high-water persisted (`:971`) | source-verified | PASS |
| Integer kilograms | fractional kg to 3 decimals (`:839`) | source-verified | DESIGN DIFFERENCE - documented continuous-mass contract (`lat.md/crop-operations.md:100`) |
| Caller cannot set quantity | no quantity argument (`:799`) | source-verified | PASS |
| Caller cannot set price | echoed `ignoredArgs` (`tools/registry/value-added-processing.ts:149-161`) | source-verified | PASS |
| Daily capacity | `:783-798` -> `CAPACITY_EXCEEDED` | source-verified | PASS |
| Batch cap | `:800-802` | source-verified | PASS |
| Cash gate | `:854-860` | source-verified | PASS |
| Provenance | `:865-867` -> `NO_PROVENANCE` | source-verified | PASS |
| Withdrawal probe on the consumed lot | `matchingWithdrawalActive` (`:768-777`); inherited tick persisted (`:778-782`, `:896-899`) | source-verified | PASS - exact-herd when lineage exists, species-wide otherwise |
| Costs capitalised | `:876-877`, `:915-934` | source-verified | PASS |
| Chain audit | `:938-993` | source-verified | PASS |
| Duplicate call guarded | none (`:884-889`) | source-verified | FAIL - CU-05 |

## Arithmetic check (source-derived)

10 kg pork -> 7.2 kg cured. Labour as shipped = 10 x 22 x 25 / 60 = 91.7c (5,500c short of the named rate). Energy = 5,400c. Input = 1,653.5c. Output book (named labour) = 12,553.5c = 1,743.5c/kg, below the 2,850c grade-adjusted quote, so `sell_direct` returns exactly book (CU-02).

## Trace

`process_value_added_batch` -> `processValueAddedBatch` -> line/source/input/withdrawal/capacity/cap/unit-math/cash/provenance -> consume -> sequence -> batch -> ledger -> finished lot -> chain audit. The withdrawal probe is the strongest of the six value-added lines because meat inputs carry actual residue risk; the inherited withdrawal tick survives on the batch even after the source lot is consumed.

## Findings

- CU-05 (Medium): no idempotency guard.
- CU-04 (Medium): raw-lot quality not propagated.
- CU-09 (Low): `sourceHerdId` absent on collect lots; `lotSourceHerdIds` unused.
