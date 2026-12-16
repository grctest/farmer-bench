# Stage 7 — Profit

Verdict: **not verifiable** for economics; **partially functional** technically
Evidence: source-verified; no runtime probe, so no profitability claim.

## Question
Do early, late, short, cancelled and compliant orders differ through planting completion, harvest, sale gates, prepaid/inventory value, cash and NAV?

## What source proves
- Order economics are engine-derived: unit price = base × shock multiplier × macro coupling × supplier standing, then bulk discount by tier (`placeInputOrder`, `bulkDiscountCents`); seed adds a 10% deposit and saved-seed pricing.
- Cash moves once at order time (`prepaid_expenses` debit / `cash` credit) and converts to inventory at delivery (`deliverDueInputOrders`); NAV therefore carries the same cents as an asset until it is consumed, so ordering early does not leak value, but it does lock working capital and expose the order to cancellation fees.
- Cancellation refunds everything except the seed restocking fee; a late delivery only files `INPUT_DELIVERY_LATE`.
- Planting consumes the seed lot once when the work order binds (`src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` called from `src/farmbench/engine/scheduler/index.ts#runScheduler`), and a shortage leaves the order queued with `order_input` as recovery.
- A HARVESTED crop sells through crop-sale channels, so the supply-chain edge reaches cash only if the season's crop sale succeeds; that path is outside this persona's scope.

## What source cannot prove
Whether a specific buying strategy (early vs just-in-time vs shocked) is more profitable on a fixed seed. That requires an authorized fixed-seed 365-day run, which was not performed. No generic reference profitability is assumed.

## Technical repeatability
The ordering cycle is repeatable (fresh `PO-` ids, delivery removal, second order), and guard paths fail non-destructively (`STOCK_OUT`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` leave state unchanged).
