# Stage 4 - Shocks

**Can supplier price shocks, strikes, rationing, and rerouting ever affect a seed order?**

## Intended behavior

`lat.md/events-markets.md#Supply shocks and competitors` says supply shocks ration inputs and competitors occupy the same market, naming `createSupplyShockSystem`, `supplyShockPriceMultiplier`, and `rationedSupplyQuantity`. `lat.md/machinery-labor.md#Inputs and upkeep` adds seeded supplier price-shock and strike probabilities. The persona's edge is supposed to be surviving those shocks by ordering early and rerouting within stock caps.

## What works now (code verified)

- The shock engine is fully implemented and wired into the canonical tick: `createSupplyShockSystem` runs `advanceSupplyShocks` on the `markets` slot (`src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem:308-335`, `#advanceSupplyShocks:235-305`); `rollSupplyShocks` draws per-definition annual probabilities on the isolated `supply.shocks` stream (`:194-212`).
- `supplyShockPriceMultiplier` (`:108-127`), `supplyShockRationingPct` (`:129-140`), `supplyShockSubstitutes` (`:142-155`), and `rationedSupplyQuantity` (`:158-191`) are applied to input orders in `placeInputOrder` (`src/farmbench/engine/input-market.ts:581-612`), and started shocks revalidate already-scheduled orders with refunds and notices (`src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure:350-566`). Transport/bridge shocks push deliveries and contracts to a reroute date (`:478-558`) - the "reroute" mechanism exists.
- Per-order seeded strike and price-shock draws exist with published probabilities `SUPPLIER_STRIKE_PROBABILITY = 0.15` and `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` (`src/farmbench/engine/input-market.ts:46-52`, draws at `:560-580` and `:633-650`).
- `get_supply_shocks` is exposed with active/expired/rationing/multiplier readouts (`src/farmbench/tools/registry/advanced-systems.ts:209-249`).

## What is broken or missing now

- **F-02 (High): none of the above can touch seed.** The supplied shock catalog contains only `fuel`, `fertilizer`, `parts`, `grid`, `bridge`, and `broadband` definitions; no definition has category `seed` or lists `seed` in `affected_product_categories` (`src/farmbench/catalog/data/supply-shocks/shocks.json`). Therefore `supplyShockPriceMultiplier`/`rationedSupplyQuantity` always return the neutral values for `category: 'seed'`, and `revalidateSupplyShockExposure` never finds a matching started category for a seed order.
- The per-order strike/price-shock draws require `supplier.strike_exposure === true` / `supplier.price_shock_events === true`, but the sole seed supplier `coop_standard` has both set to `null` (`src/farmbench/catalog/data/products/manifest.json:47-78`). The flagged suppliers are `feed_mill` (strike) and `fuel_terminal` (price shock) - out of scope for this persona.
- Macro coupling is inert for the same reason: all seed SKUs have `price_index: null` (`src/farmbench/catalog/data/products/seed.json`), so `macroAdjustedUnitPriceCents` (`input-market.ts:79-102`) passes the base price through.
- Probe (seed 1): `get_supply_shocks` returned `{active:[], expired:[], severity:0}` on days 1 and 60 and `state.supplyShocks` was `undefined` at day 365; every seed order reported `priceMultiplier:1, priceShockApplied:false, rationingPct:100, substituteUsed:false`. There is nothing for the agent to reroute around. This is the central broken premise of the strategy.

## Exact fixes

1. Add at least one catalog shock with `category: 'seed'`, `affected_product_categories: ['seed']`, a `price_multiplier > 1`, `rationing_pct < 100`, and a substitute (e.g. a second seed SKU or saved-seed path) in `src/farmbench/catalog/data/supply-shocks/shocks.json`, with a sourced provenance entry.
2. Set `strike_exposure: true` and/or `price_shock_events: true` on a seed supplier in `src/farmbench/catalog/data/products/manifest.json` (or add a second seed supplier with those flags), so the published probabilities in `input-market.ts:46-52` can actually fire for seed orders.
3. Give seed SKUs a `price_index` and add a seed row to `MACRO_COUPLING_BETAS` (`input-market.ts:36-43`) so `macroAdjustedUnitPriceCents` is live.
4. Extend `substitutes` handling in `rationedSupplyQuantity` (`supply-shocks.ts:158-191`) so the substitute is a real purchasable SKU the agent can order via `order_input` - otherwise "rerouting" remains a flag in `data` with no action.
