# Findings and fixes - butter line

Fresh ids for this run. All findings are source-verified; none is a runtime result.

## BL-01 - High - Labour cost divides a per-minute rate by 60

- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`value-added-processing.ts:847-852`), rate `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`).
- **What:** `(consumedKg * 9 * 25) / 60` charges 3.75c/kg instead of 225c/kg - 60x understated. Sibling `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` correctly divides by 60, showing `/60` belongs to per-hour rates only. Same defect in `postharvest.ts:527-531`.
- **Impact:** cost understated, book value and profit overstated for every line; butter flips from -150.09c/kg to +71.16c/kg of milk.
- **Fix:** remove `/ 60` (or rename the constant to `..._CENTS_PER_HOUR` if that was intended) in both files.
- **Regression scenarios:** positive - 1 kg milk on butter charges 225c labour; negative - a caller `labourCents` argument cannot lower it.

## BL-02 - High - Direct-channel settlement capped at book value

- **Where:** `market-channels.ts#sell_direct` `settledPricing` (`market-channels.ts:1130-1160`), `market-sale-paths.ts#settledLotPriceCents` (`:666-690`), versus `markets.ts#sellFinishedGoodLot` (`:171-262`).
- **What:** `sell_direct` passes `valueCents`, so payable = `min(book per unit, grade-adjusted quote)`; `sell_product` pays the 9,500c/kg register. The direct channel can never exceed cost.
- **Impact:** the advertised direct premium is unreachable; the two outlets disagree.
- **Fix:** omit `valueCents` for finished goods at the `settledLotPriceCents` call (as the flower-grade branch does), or add a `bookValueIsCostBasisOnly` input.
- **Regression scenarios:** positive - book 7,918.8c/kg with an 8,075c/kg quote settles 8,075c/kg; negative - a caller price is still ignored.

## BL-03 - Medium - `artisan` grade missing from `GRADE_DISCOUNTS`

- **Where:** `grade-discounts.ts:26-74`, default `:84`; consumed at `market-sale-paths.ts:380-405`; grade source `finishedGoodSaleGrade` (`market-channels.ts:148-160`).
- **What:** the processing grade is not a table entry, so `sell_direct` applies a 5% unknown-grade haircut to every butter lot.
- **Impact:** silent 5% price loss and inconsistency with `sell_product` (grade-blind for non-flower goods).
- **Fix:** add the processing grades at 0 (or map them to `A`).
- **Regression scenarios:** positive - zero-premium butter settles at the full quote; negative - `cull` still 0.65.

## BL-04 - Medium - Raw milk quality is not propagated

- **Where:** `value-added-processing.ts:735-782`, `:890-910`, `:936-960`; quality persisted at `registry-livestock.ts:2028-2065`.
- **What:** grade, fat, protein, SCC and net multiplier are discarded; the finished lot always gets `artisan`, and the register is flat.
- **Impact:** quality has no consequence for production or price.
- **Fix:** derive a bounded finished grade from persisted milk-quality bands; keep caller grades ignored.
- **Regression scenarios:** positive - high-SCC milk yields a lower grade priced below `artisan`; negative - a caller `grade` is echoed as ignored.

## BL-05 - Medium - No idempotency guard on `process_value_added_batch`

- **Where:** `value-added-processing.ts:884-889`; tool `tools/registry/value-added-processing.ts:108-166`.
- **What:** an identical retried call consumes another slice and posts another cost with a new batch id.
- **Impact:** double consumption on retry; the "duplicate batch" failure mode has no rejection.
- **Fix:** optional `clientBatchId` persisted with a once-keyed ledger entry, or a last-batch key guard returning `ALREADY_APPLIED`.
- **Regression scenarios:** positive - same client id twice yields one batch; negative - distinct ids yield two batches.

## BL-06 - Medium - `sell_product` sells the first matching lot, no lot selector

- **Where:** `markets.ts:179-180`, gate `:228-239`.
- **What:** a spoiled first lot returns `EXPIRED_PRODUCT` even when a fresh lot exists; no `lotId` argument exists.
- **Impact:** fresh inventory can be stranded behind an expired lot.
- **Fix:** accept `lotId`, or pick the first lot that passes the gate and report blocked ids with the disposal tool.
- **Regression scenarios:** positive - fresh lot sells with an expired one present; negative - only expired lots still refuse.

## BL-07 - Medium - Oversized direct sale throws instead of rejecting

- **Where:** `market-channels.ts:601-607` (no quantity filter for finished goods), `markets.ts:1009-1011` (`RangeError`).
- **What:** quantity above the first lot's quantity reaches `sellSpotLot` and throws; the dispatcher reports `HARNESS_ERROR`.
- **Impact:** a caller mistake is misclassified as a harness fault.
- **Fix:** check `lot.quantity >= quantity` and return `INSUFFICIENT_INVENTORY` with available quantity.
- **Regression scenarios:** positive - 8 kg against a 5 kg lot returns `INSUFFICIENT_INVENTORY`; negative - 5 kg settles.

## BL-08 - Low - `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId`

- **Where:** `market-channels.ts:474-476`; schema keys from `input-schema-fallbacks.ts:1216-1275`.
- **What:** `product_id` is silently ignored (not echoed).
- **Impact:** ignored-argument policy violation; confusing failures for agents using the product alias.
- **Fix:** add `product`/`productId` to the `stringArgAny` resolution or narrow the schema.
- **Regression scenarios:** positive - `product_id` resolves the same lot as `crop`; negative - caller price still ignored.

## BL-09 - Low - `sourceHerdId` missing on collect lots; lineage helper unused

- **Where:** `registry-livestock.ts:2055-2065` (writes `origin`), `food-safety.ts#lotSourceHerdIds` (`:104-131`), `value-added-processing.ts:759-782`.
- **What:** the withdrawal probe reads `sourceHerdId` only, so it falls back to species-wide and the persisted tick is the max over all herds.
- **Impact:** conservative, not a bypass; clean herds can be blocked by unrelated treatments.
- **Fix:** use `lotSourceHerdIds(source, state.inventory)`.
- **Regression scenarios:** positive - treated herd's milk blocked; negative - clean herd's milk not blocked by another herd.

## BL-10 - Low - Status readout gaps

- **Where:** `tools/registry/value-added-processing.ts:232-290`; `observe-alerts.ts:2188-2203`.
- **What:** healthy lots have no `enablingTool`, finished-lot rows omit `sourceLotId`, and the observation section is counts only.
- **Impact:** minor agent friction against the "next enabling tool" requirement.
- **Fix:** add `sell_direct`/`sell_product` and `process_value_added_batch` hints and `sourceLotId`.
- **Regression scenarios:** positive - fresh butter lot reports a sale tool and source; negative - spoiled lot still reports disposal.

## BL-11 - Low - `assertValueAddedState` is shallow

- **Where:** `invariants-extra.ts:941-993`.
- **What:** does not check batch-to-line/lot references, kind consistency, or processed-kg capacity.
- **Impact:** malformed persisted batches can pass.
- **Fix:** add reference and capacity assertions.
- **Regression scenarios:** positive - batch naming a missing line throws; negative - well-formed batch passes.

## BL-12 - Medium - `sell_structure` can decapitalise an owned line while leaving the line record

- **Where:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` `sell_structure` (`structures.ts:176-215`), `#structureInUse` (`:56-130`); line structure at `value-added-processing.ts:684-697`.
- **What:** the line's structure is sellable; the sale removes NAV and pays cash, but `extendedSystems.valueAdded.lines` persists, so processing continues at full capacity with no capital and a rebuild is refused `ALREADY_INSTALLED`.
- **Impact:** state inconsistency and an economic exploit.
- **Fix:** have `structureInUse` refuse structures that back a value-added/post-harvest line (or remove the line atomically on sale).
- **Regression scenarios:** positive - an unrelated barn still sells; negative - a live butter-line structure is refused and posts nothing.

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | BL-01, BL-02 |
| Medium | 6 | BL-03, BL-04, BL-05, BL-06, BL-07, BL-12 |
| Low | 4 | BL-08, BL-09, BL-10, BL-11 |
