# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## SUP-02 - Medium - A supplier hold does not block input procurement

- **Where:** `src/farmbench/tools/registry/finance-credit.ts:276-328`
  (hold read only in `request_credit`); `src/farmbench/engine/input-market.ts`
  (`placeInputOrder` has no hold check).
- **What:** a returned payment records `supplier_hold[:<supplierId>]`, and the
  supplier-credit product is refused, but `order_input` still sells inputs for
  cash. The documented recovery ("a supplier hold blocks procurement ... cleared
  only by the documented action") is not enforced on the procurement path.
- **Fix:** read `supplierHoldOnRecord` in `placeInputOrder` (or in the
  `order_input` tool handler) and return `SUPPLIER_HOLD` with
  `enablingTool: clear_supplier_hold`; leave cash-only orders unaffected only if
  that is an explicit, documented policy.
- **Positive regression:** with a hold on supplier X, `order_input` from X
  returns `SUPPLIER_HOLD` naming `clear_supplier_hold`, no cash or delivery.
- **Negative regression:** after a paid reinstatement clears the hold, the same
  order succeeds and credits standing once.

## Resolved since the prior audit

- **SUP-01** - `inputMarketQuote` now applies the same
  `inputAvailability(orderStock, capUnits, supplierScore/100)` and persisted
  stock cap as `placeInputOrder` (`src/farmbench/tools/registry/market-input-quote.ts:139-157`;
  `src/farmbench/engine/input-market.ts:675-693`). The quote no longer advertises
  an unattainable 100% of the category cap.

## Notes (not findings)

- `supplyShockPriceMultiplier` is floored at 1 by design: a shock raises but
  never discounts a price (`src/farmbench/engine/supply-shocks.ts:112-123`).
- Substitute recovery is a provisional 50% quantity recovery on the same
  product, not a real alternate SKU; it cannot exceed the requested quantity
  (`src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`).
