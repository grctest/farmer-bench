# Stage 1 — Orientation — supply-shock-pricing farmer

**Status: WORKS, with a quiet seed-1 opening.**

## What works
- `get_input_market` (`tools/registry/markets.ts:1453-1501`) returns per-product quotes with `priceMultiplier`, `rationingPct`, `substitutes`, `shockIds`, `strikeExposure` and `priceShockEvents`, plus the full `activeShocks` list. The handler derives active shocks from `activeSupplyShocks` and commodity move from `commodityReferenceMovePct` on the same state the order path uses. (**source-verified**)
- `inputMarketQuote` (`tools/registry/market-input-quote.ts:54-144`) is a pure projection: it mutates nothing and reports `available`, `onHand`, `inTransit`, `etaDay` and the quoted `unitPriceCents`. (**source-verified**)
- Design intent matches: `lat.md/marketing-channels.md#Input market quote derivation` says quotes layer shock multipliers, macro adjustment and rationing onto the catalog base price.

## Broken / missing
- Fixed seed 1, day 1 rolls no shock, so an opening-season audit cannot see a live re-quote without advancing or changing seed. (**runtime-probed**: `rollSupplyShocks({seed:'1',yearIndex:0,day:1}) → []`; seeds 10/13/16 roll fuel/fertilizer.)
- The read quote reports `priceShockEvents: true` but does not apply the seeded 20%/25% upward re-quote that the order path applies (see stage 6). (**source-verified**)

## Fix
- Document the quiet opening, or let the audit use a seed/day that rolls, without changing engine defaults.
- Share one seeded quoter between read and order paths so `unitPriceCents` equals the payable price.

## Evidence
- Files/symbols with live callers: `tools/registry/markets.ts#get_input_market` → `tools/registry/market-input-quote.ts#inputMarketQuote` → `engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#supplyShockSubstitutes`; caller `engine/systems.ts#createSupplyShockSystem`.
