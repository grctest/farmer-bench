# Stage 03 — Batch processing and lot minting — Freezing line

**Stage verdict:** Fully functional (source-verified)

`processValueAddedBatch` draws a real valued raw lot, applies 0.97 yield to integer kg and mints `VAL-LOT-*`/`VAL-BATCH-*`; caller price/grade keys are ignored. The new `packaged` option is dead from the tool (VF4).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Yield applied to persisted kg | `engine/value-added-processing.ts#processValueAddedBatch:692` | source-verified | PASS — `Math.round(consumedKg * 0.97)`, minimum 1 kg. |
| Lot/batch ids | `engine/value-added-processing.ts#processValueAddedBatch:712-714` | source-verified | PASS — `VAL-LOT-freezing-…` and `VAL-BATCH-n`. |
| Caller price/grade ignored | `tools/registry/value-added-processing.ts:70-83` | source-verified | PASS — `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` in `ignoredArgs`. |
| Provenance, no minted margin | `engine/value-added-processing.ts#processValueAddedBatch:698-705,734-757` | source-verified | PASS — `NO_PROVENANCE` when source value invalid; output value = consumed value + posted cost. |
| Duplicate lineage | `engine/value-added-processing.ts#processValueAddedBatch:602-605` | source-verified | PASS — unconditional `DUPLICATE_BATCH` on the source id. |
| Daily capacity | `engine/value-added-processing.ts#processValueAddedBatch:646-661,794-801` | source-verified | PASS — `processedDayKey` ceiling 300 kg/day. |
| Packaged option unreachable | `engine/value-added-processing.ts:590,674-677,726-732 vs tools/registry/value-added-processing.ts:54-59` | source-verified | FAIL — VF4: only four args passed; `packaged` always false. |

## Complete trace

1. Public tool: `process_value_added_batch {lineId,lotId}` with aliases `line_id`/`lot_id`; `redirect: ['sell_direct']` for canning/freezing.
2. Handler gates in order: `UNKNOWN_ID`, `INVALID_QUANTITY`, `DUPLICATE_BATCH`, `UNKNOWN_PRODUCT`, `WITHDRAWAL_BLOCKED`, `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_PROVENANCE`.
3. Engine mutation: `consumeInventoryQuantity`; append valued finished lot with `processedFromLotId`; append batch with produced date/shelf life; debit `inventory` / credit `cash` for labour+energy; chain audit stamped.
4. Scheduler/Night: none for the batch itself; shelf-life pass is `advanceProcessingNight` from `labor-system.ts:691`.
5. Persistence/invariants: integer kg, source lineage, cash recomputed from ledger; `assertStateInvariants` covers lots and cash.
6. Observation: status shows finished lot, register price and grade; ledger capitalises only posted cost, not register margin.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: VF4. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **batch processing and lot minting**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
