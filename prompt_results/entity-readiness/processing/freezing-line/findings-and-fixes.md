# Findings and fixes - freezing line

Fresh ids for this run. All findings are source-verified; none is a runtime result.

## FZ-01 - High - Labour cost divides a per-minute rate by 60

- **Where:** `value-added-processing.ts#processValueAddedBatch` (`:847-852`), `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`); same pattern `postharvest.ts:527-531`.
- **What:** 6 min/kg is charged as 2.5c/kg instead of 150c/kg - 60x understated. `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` shows only per-hour rates divide by 60.
- **Impact:** costs understated for every line; freezing drops from +798.55c to +946.05c per kg of produce.
- **Fix:** remove `/ 60` in both labour expressions (or rename the constant to per-hour).
- **Regression scenarios:** positive - 1 kg produce on freezing charges 150c labour; negative - a caller `labourCents` cannot lower it.

## FZ-02 - High - Direct-channel settlement capped at book value

- **Where:** `market-channels.ts:1130-1160`, `market-sale-paths.ts:666-690`, versus `markets.ts:171-262`.
- **What:** `sell_direct` passes `valueCents`, so payable = `min(book, quote)`; `sell_product` pays the 1,500c/kg register. With freezing's book far below the register, the direct premium is always swallowed.
- **Impact:** zero margin at the premium outlet; outlets disagree.
- **Fix:** omit `valueCents` for finished goods (as the flower-grade branch does), or add `bookValueIsCostBasisOnly`.
- **Regression scenarios:** positive - book 676.76c/kg with a 1,425c/kg quote settles 1,425c/kg; negative - caller price still ignored.

## FZ-03 - High - Expired/spoiled graded postharvest lots are accepted as raw input

- **Where:** `value-added-processing.ts:735-758`; graded lifecycle `postharvest.ts:590-593`, `:676-742`; gate `value-added-processing.ts#gradedLotSaleGate` (`:444-470`).
- **What:** a `-GRADED` lot past its 7-day dated life is written down and stamped `gradedSpoiled` with sale blocked, yet the freezing line accepts it and mints a fresh 180-day `processed_freezing` lot.
- **Impact:** expiry laundering across the postharvest/value-added boundary.
- **Fix:** refuse graded lots that are spoiled or past `gradedAt + gradedShelfLifeDays` with `EXPIRED_PRODUCT` (or reuse `gradedLotSaleGate`).
- **Regression scenarios:** positive - fresh graded lot processes; negative - spoiled graded lot refused non-destructively.

## FZ-04 - Medium - `frozen` grade missing from `GRADE_DISCOUNTS`

- **Where:** `grade-discounts.ts:26-74`, default `:84`; `market-sale-paths.ts:380-405`.
- **What:** the processing grade is not a table entry, so `sell_direct` applies the 5% unknown-grade haircut.
- **Impact:** silent 5% loss; inconsistent with `sell_product`.
- **Fix:** add the processing grades at 0 (or map them to `A`).
- **Regression scenarios:** positive - zero-premium freezing settles at the full quote; negative - `cull` still 0.65.

## FZ-05 - Medium - Raw-lot quality is not propagated

- **Where:** `value-added-processing.ts:735-782`, `:890-910`, `:936-960`.
- **What:** graded quality (storage loss, bruise, chilling, grade) is discarded; output is always `frozen` at a flat register.
- **Impact:** quality has no consequence.
- **Fix:** derive a bounded finished grade from persisted source quality (reuse `postharvestProduceGrade`); never a caller label.
- **Regression scenarios:** positive - a bruised graded lot yields a lower finished grade priced below `frozen`; negative - a caller `grade` is echoed as ignored.

## FZ-06 - Medium - No idempotency guard on `process_value_added_batch`

- **Where:** `value-added-processing.ts:884-889`; tool `tools/registry/value-added-processing.ts:108-166`.
- **What:** an identical retried call consumes another slice and posts another cost with a new batch id.
- **Impact:** double consumption on retry.
- **Fix:** optional `clientBatchId` with a once-keyed ledger entry, or a last-batch key returning `ALREADY_APPLIED`.
- **Regression scenarios:** positive - same client id twice yields one batch; negative - distinct ids yield two.

## FZ-07 - Medium - `sell_product` sells the first matching lot, no lot selector

- **Where:** `markets.ts:179-180`, gate `:228-239`.
- **What:** a spoiled first lot blocks a fresh one; no `lotId` argument.
- **Impact:** fresh inventory can be stranded.
- **Fix:** accept `lotId` or pick the first lot passing the gate.
- **Regression scenarios:** positive - fresh lot sells with an expired one present; negative - only expired lots still refuse.

## FZ-08 - Medium - Oversized direct sale throws instead of rejecting

- **Where:** `market-channels.ts:601-607`, `markets.ts:1009-1011`.
- **What:** quantity above the first lot's quantity throws `RangeError` -> dispatcher `HARNESS_ERROR`.
- **Impact:** caller mistake misclassified as a harness fault.
- **Fix:** check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY`.
- **Regression scenarios:** positive - oversized request returns `INSUFFICIENT_INVENTORY`; negative - valid quantity settles.

## FZ-09 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored.
- **Impact:** ignored-argument policy violation.
- **Fix:** resolve `product`/`productId` as a `crop` alias, or narrow the schema.
- **Regression scenarios:** positive - `product_id` resolves the same lot; negative - caller price still ignored.

## FZ-10 - Low - `assertValueAddedState` is shallow

- **Where:** `invariants-extra.ts:941-993`.
- **What:** no batch-to-line/lot references, kind consistency or capacity checks.
- **Impact:** malformed persisted batches can pass.
- **Fix:** add reference and capacity assertions.
- **Regression scenarios:** positive - batch naming a missing line throws; negative - well-formed batch passes.

## FZ-11 - Low - Status readout gaps

- **Where:** `tools/registry/value-added-processing.ts:232-290`; `observe-alerts.ts:2188-2203`.
- **What:** healthy lots have no `enablingTool`; finished-lot rows omit `sourceLotId`.
- **Impact:** minor agent friction.
- **Fix:** add sale/process hints and `sourceLotId`.
- **Regression scenarios:** positive - fresh lot reports a sale tool and source; negative - spoiled lot still reports disposal.

## FZ-12 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structure at `value-added-processing.ts:684-697`.
- **What:** the line's structure is sellable; the sale removes NAV and pays cash, but `extendedSystems.valueAdded.lines` persists, so processing continues at full capacity with no capital and a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** have `structureInUse` refuse structures that back a value-added/post-harvest line (or remove the line atomically on sale).
- **Regression scenarios:** positive - an unrelated barn still sells; negative - a live freezing-line structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | FZ-01, FZ-02, FZ-03 |
| Medium | 6 | FZ-04, FZ-05, FZ-06, FZ-07, FZ-08, FZ-12 |
| Low | 3 | FZ-09, FZ-10, FZ-11 |
