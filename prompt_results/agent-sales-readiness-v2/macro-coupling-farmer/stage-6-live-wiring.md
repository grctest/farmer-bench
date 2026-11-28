# Stage 6 — Live wiring — macro-coupling farmer

**Status: PARTIAL — the input quote path is genuinely called; supplier shock parity is missing.**

## What works
- `get_input_market` (`tools/registry/markets.ts:1453-1501`) is a registered dispatcher tool and calls `inputMarketQuote` for every catalog product, so macro adjustment is on the live read path, not a dead helper. (**source-verified**)
- The order path applies the same macro helper before posting ledger cash (`engine/input-market.ts:706-748`), and machinery fuel pricing uses it too (`machinery.ts:1178`). (**source-verified**)
- `commodityReferenceMovePct` has three live callers; `macroAdjustedUnitPriceCents` has three. (**source-verified**)

## Broken / missing
- `SUPPLIER_PRICE_SHOCK_PROBABILITY`/`PCT` fire only on the order path (`:715-732`); the read quote reports the flag but omits the seeded re-quote, so observed ≠ paid. (**source-verified**; probe `supplierQuotedUnitPriceCents(500,100,true,25) → 625`.)
- Only `fuel_terminal` is flagged `price_shock_events:true` in `catalog/data/products/manifest.json`. (**source-verified**)

## Fix
- Extract a single seeded quoter used by both `inputMarketQuote` and the order path, passing identical seed/day; flag any supplier whose shocks should be observable.

## Evidence
- Caller chains: `tools/registry/markets.ts#get_input_market` → `#inputMarketQuote` → `#macroAdjustedUnitPriceCents`; `engine/input-market.ts` order handler → same helper + `#supplierQuotedUnitPriceCents`.
