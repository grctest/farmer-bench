# Stage 2 - Macro pricing

Intended behavior: input unit prices should move with macro signals and with shocks, so buying on a dip is a real edge. `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` names `macroAdjustedUnitPriceCents` and `supplierOrderFill` as the price/fill path and lists `SUPPLIER_PRICE_SHOCK_PROBABILITY`/`SUPPLIER_STRIKE_PROBABILITY`. `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors` names `supplyShockPriceMultiplier` as the shock multiplier. `lat.md/information-programs.md#Information, programs, and insurance#Advice and rumours` sets the information-quality framing.

## What works now

- The commodity leg is live and observable. `MACRO_COUPLING_BETAS` (`src/farmbench/engine/input-market.ts:36`) sets fertilizer 0.35/0.25, chemical 0.20/0.15, diesel 0.10/0.60, feed 0.45/0.05 (commodity/energy). `commodityReferenceMovePct` (`:59`) compares the corn market price to its profile base. `placeInputOrder` (`:479`) applies `supplyShockPriceMultiplier` then `macroAdjustedUnitPriceCents` (`:79`) and seeds supplier price shocks (`:633-649`), reporting `commodityMovePct`, `priceMultiplier`, and `priceShockApplied` in the result.
- Seed-1 probe after 60 simulated days: corn fell from 460c to 432c (base 460c), `commodityMovePct = -6.09`, and unit quotes moved accordingly (diesel 118->117, fertilizer-n 55->54, herbicide-broadleaf 1850->1827, feed 29). So macro-adjusted quoting is real, not cosmetic, for `order_input`.

## What is broken or missing now

F-03 (MEDIUM): the energy leg never moves. `placeInputOrder` calls `macroAdjustedUnitPriceCents(shockQuotedCents, product.price_index ?? null, commodityMove)` at `src/farmbench/engine/input-market.ts:624-628` with no fourth argument, so `energyMovePct` defaults to 0. Every `MACRO_COUPLING_BETAS.*.energy` coefficient (notably diesel 0.6 and fertilizer 0.25) is dead. The docs describe an energy co-move, but there is no on-farm energy ticker; this is an explicit provisional/Lane-A limitation in the code comments (`:54-58`). For a diesel-timing persona this means fuel largely ignores the signal that matters most.

F-04 (HIGH): the bulk-fuel path bypasses all of the above. `scheduleFuelDelivery` (`src/farmbench/tools/registry/machinery-logistics.ts:454`) and `orderYardFuel` (`:530`) price diesel from the fixed constants `DIESEL_PRICE_CENTS_PER_L=120` and `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (`src/farmbench/engine/machinery.ts:588-590`). No `commodityMove`, `supplyShockPriceMultiplier`, or supplier shock reaches this path. So buying fuel in bulk through `refuel` (the only path with yard capacity and bulk tiers) cannot exploit a macro dip. Meanwhile the same physical product ordered through `order_input` uses catalog price 118c/L with macro adjustment but no delivery fee or supplier bulk tier - two divergent fuel prices and mechanics for one product.

F-09 (applies here too): shock price multipliers are inert in standard runs (stage 5), removing the other half of "buy low before a spike."

## Exact fixes

1. Extract a single `quoteInputUnitPriceCents(state, product, supplier, context)` helper from `placeInputOrder` that applies shock and macro adjustment, and call it from `scheduleFuelDelivery`/`orderYardFuel` so yard diesel re-prices with the same signals. Remove the hardcoded 120c/L base or make it the catalog fallback.
2. Decide the energy leg: either add a priced energy index stream and pass `energyMovePct` into `macroAdjustedUnitPriceCents` at `src/farmbench/engine/input-market.ts:624`, or remove the dead `energy` betas and update `lat.md/machinery-labor.md#Inputs and upkeep` to state that only the commodity leg is modeled.
3. Unify the two diesel prices (catalog 118c/L vs fixed 120c+15c/L) so a bulk buyer sees one honest quote.
