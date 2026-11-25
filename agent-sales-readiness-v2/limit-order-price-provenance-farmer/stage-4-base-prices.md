# Stage 4 — Base prices

`BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` are still hard-coded literals, but the current build adds an explicit `code-literal` provenance tag and projects real catalogue provenance into market state at run creation. The remaining gap is exposure: no tool returns the provenance map.

## What works

- `BASE_PRICES_CENTS` (`src/farmbench/engine/markets.ts:167-173`) pins corn 500, soybean 1200, wheat 600, oats 350, barley 450; `DEFAULT_PRICE_PROFILES` (`:180-241`) pins seasonal peak days and base prices for grains and livestock. The doc comments now state these are documented fallbacks (`:162-166,174-179`).
- `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:263-270`) records `sourceId: 'code-literal:markets.ts#BASE_PRICES_CENTS'`, `confidence: 'low'` and a citation; `createMarketState` assigns it to every crop when no provenance is supplied (`:310-318`).
- Live runs supply catalogue values: `scenario.ts:376-384` flattens `crop.base_price.amount_cents` into `marketBasePrices`, and `:385-400` builds `marketBasePriceProvenance` from `crop.provenance.economics`; both are passed to `createMarketState` at `:494`, which overwrites the literal profiles (`:284-302`). [[lat.md/catalog-domains#Products, markets, and finance]]
- `marketPrice` and `seasonalMarketFactor` (`markets.ts:399-430,338-397`) evolve the seeded price path from those profiles. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **F-02/F-03:** the literals remain the only source for crops absent from the catalogue and for tool-fallback call paths; their seasonal peak days are provisional code values, so a run without catalogue values still produces a plausible price path with no agent-visible warning beyond the `confidence: 'low'` field in state.
- `marketPriceProvenance` (`markets.ts:326-335`) is never called; no tool returns `sourceId`/`sourceLabel`/`confidence`/`citation`. An agent cannot distinguish a catalog-backed quote from a code-literal fallback at the tool boundary.

## How to fix

- Include `marketPriceProvenance(state, crop)` in `get_market_offers` and in `saleableLots`/`parkedOrders` rows so provenance travels with the quote.
- Add a `catalog_sources` read tool or extend `get_market_offers` to report whether each crop is catalog-backed or using the low-confidence literal fallback; add a calibration-band test that fails closed when a fallback is used for a catalogued crop.

## Evidence

Source-verified: `markets.ts:162-241,263-335,284-318,399-430`; `scenario.ts:376-400,494`. Runtime probe unavailable (EIO), see folder README.
