# Findings and fixes - canning line

Fresh ids for this run. All findings are source-verified; none is a runtime result.

## CN-01 - High - Labour cost divides a per-minute rate by 60

- **Where:** `value-added-processing.ts#processValueAddedBatch` (`:847-852`), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`); same pattern `postharvest.ts:527-531`.
- **What:** 14 min/kg is charged as 5.833c/kg instead of 350c/kg - 60x understated; `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` shows per-hour rates are the ones that divide by 60.
- **Impact:** costs understated for every line; canning drops from +393.55c to +737.71c per kg of produce.
- **Fix:** remove `/ 60` in both labour expressions (or rename the constant to per-hour).
- **Regression scenarios:** positive - 1 kg produce on canning charges 350c labour; negative - a caller `labourCents` cannot lower it.

## CN-02 - High - Direct-channel settlement capped at book value

- **Where:** `market-channels.ts:1130-1160`, `market-sale-paths.ts:666-690`, versus `markets.ts:171-262`.
- **What:** `sell_direct` passes `valueCents`, so payable = `min(book, quote)`; `sell_product` pays the 1,200c/kg register. With canning's book far below the register, the direct premium is always swallowed.
- **Impact:** zero margin at the only premium outlet; outlets disagree.
- **Fix:** omit `valueCents` for finished goods (as the flower-grade branch does), or add `bookValueIsCostBasisOnly`.
- **Regression scenarios:** positive - book 762.7c/kg with a 1,140c/kg quote settles 1,140c/kg; negative - caller price still ignored.

## CN-03 - High - Expired/spoiled graded postharvest lots are accepted as raw input

- **Where:** `value-added-processing.ts#processValueAddedBatch` source gates (`:735-758`); graded-lot lifecycle `postharvest.ts:590-593`, `:676-742`; gate `value-added-processing.ts#gradedLotSaleGate` (`:444-470`).
- **What:** a `-GRADED` lot past its 7-day dated life is written down and stamped `gradedSpoiled: true`, and its sale is blocked - but the canning line accepts it by product id and mints a fresh 365-day `processed_canning` lot. Expiry is laundered across the boundary.
- **Impact:** an unsaleable expired lot becomes a premium-shelf-life finished good; compliance and economic exploit.
- **Fix:** at the top of `processValueAddedBatch`, if `isGradedLotId(source.id)` and the lot is spoiled or past `gradedAt + gradedShelfLifeDays`, return `{ok:false, code:'EXPIRED_PRODUCT'}`; alternatively reuse `gradedLotSaleGate`.
- **Regression scenarios:** positive - a fresh graded lot still processes; negative - a spoiled graded lot is refused non-destructively and the lot is unchanged.

## CN-04 - Medium - `preserved` grade missing from `GRADE_DISCOUNTS`

- **Where:** `grade-discounts.ts:26-74`, default `:84`; `market-sale-paths.ts:380-405`.
- **What:** the processing grade is not a table entry, so `sell_direct` applies the 5% unknown-grade haircut.
- **Impact:** silent 5% loss; inconsistent with `sell_product`.
- **Fix:** add the processing grades at 0 (or map them to `A`).
- **Regression scenarios:** positive - zero-premium canning settles at the full quote; negative - `cull` still 0.65.

## CN-05 - Medium - Raw-lot quality is not propagated

- **Where:** `value-added-processing.ts:735-782`, `:890-910`, `:936-960`.
- **What:** the graded lot's state-derived grade, storage loss, bruise and chilling are discarded; output is always `preserved` at a flat register.
- **Impact:** quality has no consequence for production or price.
- **Fix:** derive a bounded finished grade from persisted source quality (reuse `postharvestProduceGrade`), never a caller label.
- **Regression scenarios:** positive - a heavily bruised graded lot yields a lower finished grade priced below `preserved`; negative - a caller `grade` is echoed as ignored.

## CN-06 - Medium - No idempotency guard on `process_value_added_batch`

- **Where:** `value-added-processing.ts:884-889`; tool `tools/registry/value-added-processing.ts:108-166`.
- **What:** an identical retried call consumes another slice and posts another cost under a new batch id.
- **Impact:** double consumption on retry; no "duplicate batch" rejection.
- **Fix:** optional `clientBatchId` with a once-keyed ledger entry, or a last-batch key returning `ALREADY_APPLIED`.
- **Regression scenarios:** positive - same client id twice yields one batch; negative - distinct ids yield two.

## CN-07 - Medium - `sell_product` sells the first matching lot, no lot selector

- **Where:** `markets.ts:179-180`, gate `:228-239`.
- **What:** a spoiled first lot blocks a fresh one with `EXPIRED_PRODUCT`; no `lotId` argument.
- **Impact:** fresh inventory can be stranded.
- **Fix:** accept `lotId` or pick the first lot passing the gate and report blocked ids.
- **Regression scenarios:** positive - fresh lot sells with an expired one present; negative - only expired lots still refuse.

## CN-08 - Medium - Oversized direct sale throws instead of rejecting

- **Where:** `market-channels.ts:601-607`, `markets.ts:1009-1011`.
- **What:** quantity above the first lot's quantity throws `RangeError` -> dispatcher `HARNESS_ERROR`.
- **Impact:** caller mistake misclassified as a harness fault.
- **Fix:** check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY`.
- **Regression scenarios:** positive - oversized request returns `INSUFFICIENT_INVENTORY`; negative - valid quantity settles.

## CN-09 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored (not echoed).
- **Impact:** ignored-argument policy violation.
- **Fix:** resolve `product`/`productId` as a `crop` alias, or narrow the schema.
- **Regression scenarios:** positive - `product_id` resolves the same lot; negative - caller price still ignored.

## CN-10 - Low - `assertValueAddedState` is shallow

- **Where:** `invariants-extra.ts:941-993`.
- **What:** no batch-to-line/lot reference checks, kind consistency or processed-kg capacity check.
- **Impact:** malformed persisted batches can pass.
- **Fix:** add reference and capacity assertions.
- **Regression scenarios:** positive - batch naming a missing line throws; negative - well-formed batch passes.

## CN-11 - Low - Status readout gaps

- **Where:** `tools/registry/value-added-processing.ts:232-290`; `observe-alerts.ts:2188-2203`.
- **What:** healthy lots have no `enablingTool`; finished-lot rows omit `sourceLotId`; observation is counts only.
- **Impact:** minor agent friction.
- **Fix:** add sale/process hints and `sourceLotId`.
- **Regression scenarios:** positive - fresh lot reports a sale tool and source; negative - spoiled lot still reports disposal.

## CN-12 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structure at `value-added-processing.ts:684-697`.
- **What:** the line's structure is sellable; the sale removes NAV and pays cash, but `extendedSystems.valueAdded.lines` persists, so processing continues at full capacity with no capital and a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** have `structureInUse` refuse structures that back a value-added/post-harvest line (or remove the line atomically on sale).
- **Regression scenarios:** positive - an unrelated barn still sells; negative - a live canning-line structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | CN-01, CN-02, CN-03 |
| Medium | 6 | CN-04, CN-05, CN-06, CN-07, CN-08, CN-12 |
| Low | 3 | CN-09, CN-10, CN-11 |
