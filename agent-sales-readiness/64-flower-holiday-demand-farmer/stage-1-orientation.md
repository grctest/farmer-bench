# Stage 1 — Orientation

Before selling into a spike the agent needs a price-observation tool exposing the seeded path, the current evening close and the holiday pulse days. Generic market reads exist; no flower close or pulse is observable.

## What works

- `buildObservation` (`observe.ts:2280`) publishes `marketReport` when market-rhythm state exists (`observe.ts:2541-2546`) and `sales.saleableLots` with `spotQuoteCentsPerUnit`/`spotQuoteSource` (`observe-views.ts:584-664`, quote from `markets.ts:598-660`).
- `manage_markets` / market-rhythm tool entries (`tools/registry/market-rhythm.ts`) publish report days and volatility bands (`lat.md/events-markets.md:37-41`); `get_market_offers` (`observe.ts:1550`) publishes contract and specialty rows.
- `get_market_channels` (`quotes.ts:261-309`) publishes channel premium/capacity/labour and remaining capacity (`:299-307`), so a capacity-constrained sale can be planned for existing channels.
- The market state carries `lastClose` (`markets.ts:446-451`), so the observation could expose the latest closing day and price if a read tool were extended.

## What is broken or missing for an AI agent

- **No flower close exists.** `marketPrice(state, 'sunflower_flowers')` returns 0 (`markets.ts:455-457`) because no price profile or catalog base price carries that id; `makeCrop` leaves it unchanged (`:535-539`).
- No holiday pulse days are published anywhere: keyword sweep finds no `holiday` string in source or docs, and `MARKET_REPORTS` (`market-rhythm.ts`) covers grain/livestock report days only.
- `buildObservation` does not publish the evening-close path (`pricesCents` / `lastClose`), only a quote per lot, so an agent cannot identify which day is a peak.
- No flower lot can exist, so no `saleableLots` row provides a quote for a bunch.

## How to fix

1. Add a `sunflower_flowers` crop record and a `DEFAULT_PRICE_PROFILES` row (`markets.ts:194-274`) with a sourced base price and peak days; expose it through `createMarketState` from catalog provenance.
2. Add holiday pulse days to the profile (e.g. a `pulseDays` field) and publish them in a price-observation tool with the last close.
3. Publish `market.lastClose` and the per-day close path in `buildObservation` for the flower crop.

## Evidence

- `src/farmbench/engine/observe.ts:2280,2541-2546`; `engine/observe-views.ts:584-664`; `engine/markets.ts:455-457,535-539`; `tools/registry/quotes.ts:261-309`; `tools/registry/observe.ts:1550`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('manage_markets', { action: 'status' })` and read `buildObservation().marketReport`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: no flower close or pulse row. [[lat.md/events-markets#Markets and prices]]
