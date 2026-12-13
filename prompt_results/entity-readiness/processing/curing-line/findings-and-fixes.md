# Findings and fixes - curing line

Fresh ids for this run. All findings are source-verified; none is a runtime result.

## CU-01 - High - Labour cost divides a per-minute rate by 60

- **Where:** `value-added-processing.ts#processValueAddedBatch` (`:847-852`), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`); same pattern `postharvest.ts:527-531`.
- **What:** 22 min/kg is charged as 9.17c/kg instead of 550c/kg - 60x understated; `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` divides by 60 because it is per hour.
- **Impact:** costs understated for every line; curing drops from +904.65c to +1,445.49c per kg of meat.
- **Fix:** remove `/ 60` in both labour expressions (or rename the constant to per-hour).
- **Regression scenarios:** positive - 1 kg meat on curing charges 550c labour; negative - a caller `labourCents` cannot lower it.

## CU-02 - High - Direct-channel settlement capped at book value

- **Where:** `market-channels.ts:1130-1160`, `market-sale-paths.ts:666-690`, versus `markets.ts:171-262`.
- **What:** `sell_direct` passes `valueCents`, so payable = `min(book, quote)`; `sell_product` pays the 3,000c/kg register.
- **Impact:** the direct premium cannot produce a margin; outlets disagree.
- **Fix:** omit `valueCents` for finished goods (as the flower-grade branch does), or add `bookValueIsCostBasisOnly`.
- **Regression scenarios:** positive - book 1,743.5c/kg with a 2,850c/kg quote settles 2,850c/kg; negative - caller price still ignored.

## CU-03 - Medium - `cured` grade missing from `GRADE_DISCOUNTS`

- **Where:** `grade-discounts.ts:26-74`, default `:84`; `market-sale-paths.ts:380-405`.
- **What:** the processing grade is not a table entry, so `sell_direct` applies the 5% unknown-grade haircut.
- **Impact:** silent 5% loss; inconsistent with `sell_product`.
- **Fix:** add the processing grades at 0 (or map them to `A`).
- **Regression scenarios:** positive - zero-premium curing settles at the full quote; negative - `cull` still 0.65.

## CU-04 - Medium - Raw meat quality is not propagated

- **Where:** `value-added-processing.ts:735-782`, `:890-910`, `:936-960`.
- **What:** the carcass/meat grade is discarded; the finished lot is always `cured` at a flat register.
- **Impact:** quality has no consequence for production or price.
- **Fix:** derive a bounded finished grade from persisted source grade; never a caller label.
- **Regression scenarios:** positive - prime carcass yields a higher finished grade priced above `select`; negative - a caller `grade` is echoed as ignored.

## CU-05 - Medium - No idempotency guard on `process_value_added_batch`

- **Where:** `value-added-processing.ts:884-889`; tool `tools/registry/value-added-processing.ts:108-166`.
- **What:** an identical retried call consumes another slice and posts another cost with a new batch id.
- **Impact:** double consumption on retry.
- **Fix:** optional `clientBatchId` with a once-keyed ledger entry, or a last-batch key returning `ALREADY_APPLIED`.
- **Regression scenarios:** positive - same client id twice yields one batch; negative - distinct ids yield two.

## CU-06 - Medium - `sell_product` sells the first matching lot, no lot selector

- **Where:** `markets.ts:179-180`, gate `:228-239`.
- **What:** a spoiled first lot blocks a fresh one; no `lotId` argument.
- **Impact:** fresh inventory can be stranded.
- **Fix:** accept `lotId` or pick the first lot passing the gate.
- **Regression scenarios:** positive - fresh lot sells with an expired one present; negative - only expired lots still refuse.

## CU-07 - Medium - Oversized direct sale throws instead of rejecting

- **Where:** `market-channels.ts:601-607`, `markets.ts:1009-1011`.
- **What:** quantity above the first lot's quantity throws `RangeError` -> dispatcher `HARNESS_ERROR`.
- **Impact:** caller mistake misclassified as a harness fault.
- **Fix:** check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY`.
- **Regression scenarios:** positive - oversized request returns `INSUFFICIENT_INVENTORY`; negative - valid quantity settles.

## CU-08 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored.
- **Impact:** ignored-argument policy violation.
- **Fix:** resolve `product`/`productId` as a `crop` alias, or narrow the schema.
- **Regression scenarios:** positive - `product_id` resolves the same lot; negative - caller price still ignored.

## CU-09 - Low - `sourceHerdId` missing on collect lots; lineage helper unused

- **Where:** `registry-livestock.ts:2055-2065`, `food-safety.ts#lotSourceHerdIds` (`:104-131`), `value-added-processing.ts:759-782`.
- **What:** the withdrawal probe reads `sourceHerdId` only, so it falls back to species-wide and the persisted tick is the max over all herds.
- **Impact:** conservative, not a bypass; clean herds can be blocked by unrelated treatments.
- **Fix:** use `lotSourceHerdIds(source, state.inventory)`.
- **Regression scenarios:** positive - treated herd's meat blocked; negative - clean herd's meat not blocked by another herd.

## CU-10 - Low - Status readout gaps

- **Where:** `tools/registry/value-added-processing.ts:232-290`; `observe-alerts.ts:2188-2203`.
- **What:** healthy lots have no `enablingTool`; finished-lot rows omit `sourceLotId`.
- **Impact:** minor agent friction.
- **Fix:** add sale/process hints and `sourceLotId`.
- **Regression scenarios:** positive - fresh lot reports a sale tool and source; negative - spoiled lot still reports disposal.

## CU-11 - Low - `assertValueAddedState` is shallow

- **Where:** `invariants-extra.ts:941-993`.
- **What:** no batch-to-line/lot references, kind consistency or capacity checks.
- **Impact:** malformed persisted batches can pass.
- **Fix:** add reference and capacity assertions.
- **Regression scenarios:** positive - batch naming a missing line throws; negative - well-formed batch passes.

## CU-12 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structure at `value-added-processing.ts:684-697`.
- **What:** the line's structure is sellable; the sale removes NAV and pays cash, but `extendedSystems.valueAdded.lines` persists, so processing continues at full capacity with no capital and a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** have `structureInUse` refuse structures that back a value-added/post-harvest line (or remove the line atomically on sale).
- **Regression scenarios:** positive - an unrelated barn still sells; negative - a live curing-line structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CU-01, CU-02 |
| Medium | 6 | CU-03, CU-04, CU-05, CU-06, CU-07, CU-12 |
| Low | 4 | CU-08, CU-09, CU-10, CU-11 |
