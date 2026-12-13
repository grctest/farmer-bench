# Stage 4 - Traceability

**Verdict: Partially effective. Lineage walks processed lots; the finished-good gate reads only one herd id; alternate outlets skip the withdrawal probe.**

Lot identity is persisted, `traceabilityComplete` requires a resolvable origin, and the finished-good gate refuses a processed lot with no batch/source lot. The weakness is the *herd matching* used by the withdrawal probe: `lotSourceHerdIds` walks `sourceHerdId` / `origin.herdId` / `processedFromLotId` up to 8 hops, but `finishedGoodSaleGate` and `gradedLotSaleGate` read only `lot.sourceHerdId` (one field) rather than the walked lineage.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `process_value_added_batch`, `get_value_added_status`, `file_log_entry` | `src/farmbench/tools/registry/value-added-processing.ts`, `records.ts:24` | source-verified |
| Reachable | an owned processing line and a raw lot | `UNKNOWN_ID`, `INVALID_QUANTITY`, `UNKNOWN_PRODUCT`, capacity checks (`value-added-processing.ts:718-800`) | source-verified |
| Executed | `processValueAddedBatch` | `value-added-processing.ts:718`; wrapper records a chain audit at `:938` | source-verified |
| Effective | source-lot identity | output lot `processedFromLotId: source.id` (`:948`), batch `sourceLotId` (`:885`) | source-verified |
| Effective | inherited withdrawal | `sourceWithdrawalUntilTick` (`:513`), stamped on the batch (`:896-898`), re-read at sale (`:563`) | source-verified |
| Effective | processing-time withdrawal probe | `matchingWithdrawalActive(..., sourceHerdIds)` (`:558-570`) where `sourceHerdIds` = `[source.sourceHerdId]` only (`:552-557`) | source-verified |
| Effective | sale-time finished-good gate | `finishedGoodSaleGate` (`:533-568`): spoilage, expiry, traceability, inherited tick, `matchingWithdrawalActive` with `[lot? ... sourceLot.sourceHerdId]` | source-verified |
| Observable | `get_value_added_status` | registry entry in `value-added-processing.ts` tools | source-verified (entry exists) |
| Settled | processing cost capitalised, raw lot consumed | `postLedgerEntry` inventory debit / cash credit (`:916-934`), `consumeInventoryQuantity` (`:870`) | source-verified |
| Repeatable | second batch on a new raw lot works; a graded lot cannot be re-graded | `ALREADY_GRADED` (`postharvest.ts:458-475`) | source-verified |
| Runtime | full season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Traceability requires stable id/product and a real origin | `traceabilityComplete` (`food-safety.ts:388-411`) | source-verified |
| A cosmetic object origin cannot satisfy the gate | typed `origin.herdId` check (`:396-409`) | source-verified |
| Lineage walk is bounded and cycle-safe | `seen` set + 8-hop loop (`:109-129`) | source-verified |
| The walk does not follow `sourceLotId` (post-harvest graded chain) | only `processedFromLotId` is followed (`:117-128`) | source-verified |
| Finished-good gate refuses a batch with no source lot | `batch?.sourceLotId === undefined` → `TRACEABILITY_INCOMPLETE` (`value-added-processing.ts:549`) | source-verified |
| Sale-time withdrawal reads the inherited tick even with empty lineage | `(batch.sourceWithdrawalUntilTick ?? 0) > clock.ticks` (`:563`) | source-verified |
| Donation of a raw lot passes no per-lot withdrawal truth | `lotConsumptionBlock` called without `withdrawalActive` (`community.ts:1449-1452`) | source-verified |

## Gaps

- **FS-02 (Medium):** alternate consumption outlets (food-bank donation at `community.ts:1449`, neighbour sale via `sharedOutletLotBlock` at `community.ts:424-436`) call the shared lot gate without `withdrawalActive`, so `lotConsumptionBlock` prices withdrawal as false (`food-safety.ts:882-904`: `options?.withdrawalActive ?? false`). A dairy cow inside a 96-tick withdrawal can have its milk donated while the cash outlet would refuse it. The doc claim that a held/unsound lot cannot be laundered through a gift holds for *hold/grade* state, not for treatment withdrawal.
- **FS-01 (High, = H-37-1):** `matchingWithdrawalActive` (`food-safety.ts:77-102`) returns false when a raw product id has no `PRODUCT_RESIDUE_SPECIES` mapping and no lineage is passed, and for `processed_*` with no lineage. Callers that omit lineage: `livestockResidueTest` aggregate (`livestock-sale-gate.ts:197-201`), `get_food_safety_status` (`w3-read-tools.ts:466-472`), `sell_product`/`sell_spot` aggregate (`markets.ts:1021`, `registry-livestock-sales.ts:787`). The per-lot probe then covers only lots with lineage.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
