# Findings and fixes — value-added goods

Verdict **READY-WITH-GAPS**: finished goods sell at an engine price with spoilage refusal, but lot selection and price provenance are weak.

## F1 [Medium] An expired lot blocks a fresh lot of the same product

- **Where:** `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`:183-188`, `:228-240`).
- **Why:** the lot is the first match by product and positive quantity; the spoilage gate then refuses the whole sale even if a later lot is fresh and sufficient.
- **Fix:** accept an optional `lotId`, skip expired/insufficient lots, or aggregate across lots.
- **Evidence:** source-verified.

## F2 [Medium] Finished-good prices are engine constants, not catalog/provisional data

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`
  (`salePriceCentsPerKg`); `#finishedGoodPriceCentsPerKg`.
- **Why:** no `PROVISIONAL_REGISTER` row or calibration band, so the price has no provenance trail and cannot be edited as data, unlike fish or grain prices.
- **Fix:** move line economics to a catalog domain or provisional register with a calibration band.
- **Evidence:** source-verified.

## F3 [Low] Caller price is ignored, not rejected

- **Where:** `markets.ts:932-937`.
- **Why:** the sale returns `OK` with `ignoredArgs`, so an agent may believe its price applied.
- **Fix:** refuse with `INVALID_SALE` naming the field.
- **Evidence:** source-verified.

## F4 [Low] Expiry refusal names no disposal outlet

- **Where:** `markets.ts:228-240`.
- **Why:** an expired finished good has no in-tool disposal path and the result gives no redirect.
- **Fix:** add `enablingTool`/disposal info to the refusal.
- **Evidence:** source-verified.

## F5 [Low] No quality multiplier for non-flower finished goods

- **Where:** `value-added-processing.ts:206-214`; `markets.ts:198-203`.
- **Why:** cheese/butter/canned prices are flat register values; only flower goods take a grade haircut.
- **Fix:** apply a bounded grade multiplier for other lines.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `PROCESSING_LINES` is the live table for yields, cost, capacity, shelf life and prices.
- **source-verified** `finishedGoodPriceCentsPerKg` is called by the live `sell_product` path and sets the settled price.
- **source-verified** `sell_product` is registered, consumes a real lot and posts cash; standing is updated.
- **source-verified** `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` for spoiled or out-of-date batches before any cash.
- **source-verified** Caller price and grade arguments never reach settlement.
