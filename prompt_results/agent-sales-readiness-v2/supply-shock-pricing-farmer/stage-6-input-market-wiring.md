# Stage 6 — Input-market wiring — supply-shock-pricing farmer

**Status: PARTIAL — the event fires on the order path, not on the quoted read price.**

## What works
- `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` and `SUPPLIER_PRICE_SHOCK_PCT = 25` (`engine/input-market.ts:68-71`) are consumed on the live order path at `:715-732`: when `supplier.price_shock_events === true` and a seed is present, a `uniform('markets', day, 'supplier_price_shock:...')` draw re-quotes via `supplierQuotedUnitPriceCents`. Probe: `(500,100,true,25) → 625`. (**source-verified** + **runtime-probed**)
- The flag is surfaced on the read side as `priceShockEvents` (`market-input-quote.ts:139`) so the agent can see that the supplier is exposure-flagged. (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Input market quote derivation#Product quote` says the quote layers shock multipliers, macro adjustment and rationing.

## Broken / missing
- `inputMarketQuote` (`market-input-quote.ts:70-77`) applies only `supplyShockPriceMultiplier` and `macroAdjustedUnitPriceCents`; it never applies the seeded 20%/25% supplier draw. Observed quote and paid unit price can diverge. (**source-verified**)
- Only `fuel_terminal` in `catalog/data/products/manifest.json:99-108` sets `price_shock_events: true`; no fertilizer supplier is flagged, so a fertilizer price-shock event never fires. (**source-verified**)

## Fix
- Extract one seeded quoter (shock + macro + standing + discount) and call it from both `inputMarketQuote` and the order path; pass the same `seed` and day so the read is exact.
- Flag a fertilizer supplier policy if the persona is meant to observe fertilizer price shocks.

## Evidence
- `engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY`, `#SUPPLIER_PRICE_SHOCK_PCT`, `#supplierQuotedUnitPriceCents` with live caller inside the input-order handler (`:715-732`); read counterpart `tools/registry/market-input-quote.ts#inputMarketQuote`.
