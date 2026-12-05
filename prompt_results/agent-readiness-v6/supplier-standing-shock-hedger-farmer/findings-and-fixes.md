# 119 Findings and fixes (ranked)

All **source-verified**. SUP-01 is the prompt's still-open item, re-verified and
extended from quantity to price.

## SUP-01 (Medium, technical+economic; prompt still-open) — Quote ≠ order, quantity and price
`inputMarketQuote` advertises `supplierOrderFill({quantity: capUnits})` rationed
(`market-input-quote.ts:82`) — up to the full category cap — while `placeInputOrder`
fills `min(requested, inputAvailability(persistedStock, requested, score/100))`
(`input-market.ts:673`, neutral factor 0.9), then rationing. The quote price also omits
`reputationServiceFeeMultiplier` and the seeded strike (15%) / price-shock (20%, +25%)
draws applied at order (`:689,:762`).
**Fix:** extract one shared availability/price core (persisted stock, standing factor,
standing fee) used by both `inputMarketQuote` and `placeInputOrder`; quote `available`
for an explicit requested quantity (defaulting to the cap only as a labelled maximum:
publish both `capUnits` and standing-adjusted available), and publish strike/price-shock
exposure flags already present on the supplier policy.
**+ regression:** neutral standing, no shock → quote available == order fulfillable for
the same request. **− regression:** standing 0/persisted stock 0 → quote available 0
(and order `STOCK_OUT`), not the category cap.

## SUP-02 (Medium, technical) — Supplier hold does not block procurement; origin is a caller tool
`supplierHoldOnRecord` gates only `supplier_credit` in `request_credit`
(`finance-credit.ts:300`); `order_input`/`placeInputOrder` never read it. Holds are
placed only by the caller-invoked `record_returned_payment` tool — no payment event
in the order flow can bounce.
**Fix:** either (preferred, matches the prompt gate) refuse `order_input` for a held
supplier with `SUPPLIER_HOLD` + `enablingTool:'clear_supplier_hold'` in
`tools/registry/inputs.ts#order_input` before `placeInputOrder`, and publish hold
status in `get_input_market`; or relabel the mechanism credit-only in all tool
descriptions. Derive placement from an actual failed-payment seam if one is added.
**+ regression:** hold placed → `supplier_credit` denied **and** `order_input` refused;
after `clear_supplier_hold` (reinstate fee) both succeed. **− regression:** order for a
different, unheld supplier proceeds while supplier A is held.

## SUP-03 (Medium, economic) — Standing credited at placement; cancel nets positive on large orders
`withSupplierSettlementStanding` runs inside `placeInputOrder` before delivery
(`input-market.ts:960`): +2 for cost ≥50,000¢. `cancelInputOrder` docks only −1
(`input-market.ts:438`). Place (cash available) → cancel (full refund for non-seed)
nets +1 standing per cycle at zero net cash cost.
**Fix:** move the credit to `deliverDueInputOrders` (settlement/delivery, once per
order marker), and make cancellation dock the full credited delta (store it) or credit
nothing pre-delivery.
**+ regression:** delivered ≥50k¢ order → +2 once, re-delivery replay +0. **− regression:**
place → cancel cycle ×3 → standing unchanged, cash unchanged after refunds.

## SUP-05 (Medium, technical) — Substitution is phantom same-product quantity
Substitutes listed on a shock raise same-product availability by 50% of desired
quantity (`supply-shocks.ts:201`); the delivered lot is the original product at the
original price. The agent never orders, pays for, or receives an alternate product.
**Fix:** remove substitute recovery from `rationedSupplyQuantity` for the ordered
product; instead publish substitute product ids in quote/order results and let
`order_input` on a substitute SKU fill at its own stock/price. If automatic fulfilment
is kept, deliver a distinct substitute lot with its own value/price.
**+ regression:** rationed category with substitutes → shortfall published, substitute
SKU orderable and delivered as its own lot. **− regression:** fulfilled quantity of the
scarce product never exceeds `desired * rationingPct` via unnamed substitutes.

## SUP-04 (Low, technical) — Standing leaks across suppliers via the generic key
`recordInputSupplierStanding` writes both `input_supplier:<id>` and the generic
counterparty (`reputation.ts:394`); `getInputSupplierReputationScore` falls back to the
generic score when the per-id record is absent (`:358`), so a brand-new supplier prices
with standing earned elsewhere.
**Fix:** fall back to generic only when `supplierId` is undefined; keep the generic
record as an aggregate that is not a readable supplier score.
**+ regression:** orders with supplier A raise A's score/price terms; supplier B (new)
reads neutral. **− regression:** no-id legacy path still reads generic score.

## SUP-06 (Low, technical) — Hard/stress shock frequency never reaches supply shocks
`advanceSupplyShocks` uses `runConfig.shockFrequencyMultiplier` (stored only when ≤1,
`run-config.ts:296`) or 1 (`supply-shocks.ts:269`); `shockFrequencyMultiplierFor`
(hard 1.5, stress 2.5, `:375`) is used by events but not here, and `systems.ts:100`
passes no frequency multiplier. Standard (=1) unaffected.
**Fix:** pass `shockFrequencyMultiplierFor(state.runConfig)` from
`createSupplyShockSystem`/`createMarketSystem`, or resolve it inside
`advanceSupplyShocks` when no explicit multiplier is given.
**+ regression:** hard difficulty seed → annual roll uses 1.5× probabilities (counted
over fixed seeds). **− regression:** standard difficulty → byte-identical shock records.

## SUP-07 (Low, technical) — Expiry contract is caller-dependent (raw-records pricing)
`supplyShockPriceMultiplier`/`supplyShockRationingPct` take no clock (status-only,
`supply-shocks.ts:109,:131`); `postWorkOrderCosts` passes raw records
(`scheduler/index.ts:1872`), safe only if a tick already flipped expired statuses.
**Fix:** filter through `activeSupplyShocks(records, clock)` at that call site (and
audit other raw callers), or add a clock parameter to the two helpers.
**+ regression:** work-order fuel cost on/after expiry day → unshocked diesel price.
**− regression:** same cost before expiry → shocked price unchanged.
