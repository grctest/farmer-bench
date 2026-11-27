# Stage 6 — Input-market wiring

PARTIAL: probability/pct fire, but only on one flagged supplier..

## What works

- `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` and `SUPPLIER_PRICE_SHOCK_PCT = 25` are read on the live `placeInputOrder` path when `supplier.price_shock_events === true` and a seed is supplied (`src/farmbench/engine/input-market.ts:68-71,715-732`).
- Only `fuel_terminal` carries the flag, and `diesel` is the product bound to it (`catalog/data/products/manifest.json:99-108`, `catalog/data/products/fuel.json:1-15`). The resulting quote is `supplierQuotedUnitPriceCents` (`:191-213`).

## What is broken or missing for an AI agent

- Fertilizer/chemical/feed suppliers have `price_shock_events: null`, so the 20%/25% event path cannot fire for them; their only shock exposure is the catalog supply-shock multiplier.
- The read-tool quote mirrors catalog shock and macro adjustment but NOT the seeded supplier price-shock event, so the quoted fuel price can differ from the price actually paid.

## How to fix

- Apply the same supplier-event draw to `inputMarketQuote` (seeded from context.seed) so observation matches settlement, and flag at least one fertilizer supplier if the lens requires input-event coverage.

## Evidence

- Source-verified: `input-market.ts:68-71,191-213,715-732`; `catalog/data/products/manifest.json:99-108`; `catalog/data/products/fuel.json`; `market-input-quote.ts:54-144`.
- Runtime-probed: `supplierQuotedUnitPriceCents(500,100,true,25)` = 625 cents.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
