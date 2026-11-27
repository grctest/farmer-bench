# Stage 3 — Standing premium

The channel premium must be engine-derived from catalog terms and standing, and the sale must settle from that price rather than a caller mark. The math is live for existing channels; there is no florist channel to carry it.

## What works

- `directPremiumPct(headline, standing)` scales the headline by `clamp(standing, 0..100)/100` (`direct-channels.ts:24-30`); `directSalePriceCents` returns `round(basePrice × (1 + premiumPct/100))` (`:33-44`). Its only engine caller is `directSalePriceCents` itself (`:42`); the live tool caller is `market-channels.ts:760-764` with `basePrice` from the engine `marketPrice` or catalog base price (`:733-739`).
- The headline comes from catalog `price_premium_pct` via `channelPremiumPct` (`direct-channels.ts:145-147`, called at `market-channels.ts:618,762`); for `direct_csa` it is 22 and for `food_hub` 8 (`markets.json:80,106`).
- The price flows through `settledLotPriceCents` (`market-channels.ts:765-776`) and `sellSpotLot` (`:790-800`), so standing genuinely changes cash for grain direct sales.
- Standing is applied twice, but both applications are state-derived: once in `directSalePriceCents` (`:760`) and again as `counterpartyScore` in `settledLotPriceCents` (`:774`, `market-sale-paths.ts:148-162`).

## What is broken or missing for an AI agent

- The chain is unreachable for cut flowers: no florist channel exists (`markets.json:4-115`), no `sunflower_flowers` lot can be harvested with a catalog price (`sunflower.json:64-68` is the oilseed crop), and `seasonalMarketFactor` throws `crop ${crop} has no market price profile` for an unknown crop (`markets.ts:351-375`, throw at `:363`).
- The headline premium is a low-confidence catalog estimate (`markets.json:59-62,83-86,110-113`); there is no provisional register entry for a flower premium.
- No pre-sale quote tool exposes the standing-scaled bunch price; `buildObservation` publishes only the spot/elevator quote (`observe-views.ts:631-655`).
- Double application of standing (F-03) means the headline premium is not a complete predictor of realized price, and a flower-specific calibration would compound it further.

## How to fix

1. Add the florist channel row and `sunflower_flowers` crop profile with sourced `price_premium_pct` and base price (F-01), then the existing chain at `market-channels.ts:760-776` works unchanged.
2. Collapse the two standing applications to one authoritative term, or document both in `get_market_channels` (`quotes.ts:299-307`) with the combined multiplier.
3. Add a `quote_direct` read tool that returns `directSalePriceCents`, the standing multiplier and the capacity for a channel/crop before the agent commits.

## Evidence

- `src/farmbench/engine/direct-channels.ts:24-44,145-147`; `tools/registry/market-channels.ts:733-776`; `engine/market-sale-paths.ts:148-162`; `catalog/data/markets/markets.json:80,106`; `engine/markets.ts:351-375`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 10, priceCents: 1 })` as the nearest working analogue. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted behaviour: engine quote used, caller `priceCents` silently ignored (F-05), cash debited by `sellSpotLot` at `market-channels.ts:790-800`. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
