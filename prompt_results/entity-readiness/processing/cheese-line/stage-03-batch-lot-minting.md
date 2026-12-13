# Stage 3 - Batch processing and lot minting

**Prompt claim.** Verify `processValueAddedBatch` draws a real raw lot, applies 0.11 yield, mints a `processed_*` lot with `VAL-LOT-...`/`VAL-BATCH-...` ids and integer kilograms, and that a caller cannot set the quantity or the price.

**Stage verdict: Present, with an idempotency gap.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `process_value_added_batch` at `src/farmbench/tools/registry/value-added-processing.ts:108-166` | source-verified | PASS |
| Line must be owned | `processValueAddedBatch` resolves `lineId` in `valueAdded.lines`, else `UNKNOWN_ID` (`value-added-processing.ts:731-733`) | source-verified | PASS |
| Raw lot must exist and be positive | `:735-737` (`UNKNOWN_ID`, `INVALID_QUANTITY`) | source-verified | PASS |
| Accepted input family | `rawInputProductId` maps `milk` -> `milk`; aliases checked at `:749-758` (`UNKNOWN_PRODUCT`) | source-verified | PASS |
| Real lot is consumed | `consumeInventoryQuantity(state.inventory, lotId, consumedUnits)` (`:879-883`); remainder stays in inventory (`:935`) | source-verified | PASS |
| Yield applied | `outputKg = floor(consumedKg * 0.11 * 1000)/1000` (`:839`) | source-verified | PASS - 0.11 exactly |
| Minted product id | `productId: 'processed_' + line.kind` (`:945`) | source-verified | PASS |
| Batch/lot ids | `VAL-BATCH-<sequence>` (`:892`), `VAL-LOT-<lineId>-<year>-<day>-<sequence>` (`:889`); sequence from `nextSequenceAfter` with a persisted high-water mark (`:884-888`, `:971`) | source-verified | PASS |
| Integer kilograms | output quantity is `kg`, floored to 3 decimals (`:839`) - fractional millesimal kg, not integer | source-verified | DESIGN DIFFERENCE - continuous mass units are deliberately fractional (`lat.md/crop-operations.md:100`); not a defect, but the prompt's "integer kilograms" is not the implemented contract |
| Caller cannot set quantity | the tool has no quantity argument; consumed amount is `min(sourceKg, remainingCapacity)` (`:799`) | source-verified | PASS |
| Caller cannot set price | price-like args are echoed in `ignoredArgs` (`tools/registry/value-added-processing.ts:149-154`, `:161`); output value is `consumedValue + weanedPremium + totalCost` (`:876-877`) | source-verified | PASS |
| Capacity is per line per day | `processedDayKey` + `processedTodayKgByLine`, `CAPACITY_EXCEEDED` at `:788-798` | source-verified | PASS |
| Batch cap | `MAX_PROCESSING_BATCHES` at `:800-802` | source-verified | PASS |
| Cash gate for labour+energy | `:854-860` (`INSUFFICIENT_FUNDS`) | source-verified | PASS |
| Provenance required | `NO_PROVENANCE` when source value is not positive (`:865-867`) | source-verified | PASS |
| Transformation costs capitalised | one ledger entry: inventory debit / cash credit for labour+energy (+packaging) (`:915-934`) | source-verified | PASS |
| No unposted register margin | output value excludes the register sale price (`:861-877` comment and math) | source-verified | PASS |
| Chain audit recorded | `recordChainAudit` with `VALUE_ADDED_CHAIN` / `VALUE_ADDED_PRODUCTION_DUTY_ID` (`:938-993`) | source-verified | PASS |
| Withdrawal probe | `matchingWithdrawalActive` on the source product and inherited tick (`:768-782`, `:896-899`) | source-verified | PASS (conservative; see CL-08) |
| Duplicate call guarded | no once-key, no client id, no last-batch key | source-verified | FAIL - CL-05 |

## Arithmetic check (source-derived)

For 120 kg of milk: output = 120 x 0.11 = 13.2 kg. Labour = 120 x 18 x 25 / 60 = 900c (as shipped). Energy = 120 x 420 = 50,400c. Input value = 120 x 92.594 = 11,111.3c. Output book value = 62,411.3c, i.e. 4,728.1c/kg of finished cheese, far below the 8,500c/kg register - which is why the direct-channel book-value cap (CL-02) does not bind for cheese at low channel premiums, but the register still does not cover cost at the stated per-minute labour rate (see stage 9).

## Trace

`process_value_added_batch` -> `processValueAddedBatch` -> source lookup -> input-family gate -> withdrawal probe -> capacity -> batch cap -> unit/consumed-kg math -> cash gate -> provenance -> `consumeInventoryQuantity` -> sequence/id allocation -> batch record -> optional ledger posting -> new processed lot (`processedFromLotId`) -> chain audit. The output lot is `unit: 'kg'` and carries `processedFromLotId`, which satisfies `traceabilityComplete` at sale (`food-safety.ts:388-411`).

## Findings

- CL-05 (no duplicate/idempotency guard).
- CL-04 (source grade/quality not propagated; the finished lot always gets `profile.grade`).
