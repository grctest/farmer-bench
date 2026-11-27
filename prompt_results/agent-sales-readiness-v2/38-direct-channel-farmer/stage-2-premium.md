# Stage 2 — Premium

The channel premium must be engine-derived from catalog terms and standing, and the sale must settle from that price rather than a caller mark. Current source satisfies this.

## What works

- `directPremiumPct(headline, standing)` scales the headline by `clamp(standing, 0..100)/100` (`src/farmbench/engine/direct-channels.ts:23-29`), and `directSalePriceCents` returns `round(basePrice × (1 + premiumPct/100))` (`:32-43`). The headline comes from catalog data `price_premium_pct` (22 for `direct_csa`, 8 for `food_hub`; `markets.json:68,94`) via `channelPremiumPct` (`direct-channels.ts:101-103`).
- The live sale calls it: `directSalePriceCents(basePrice, channelPremiumPct(channel.price_premium_pct), standing)` at `src/farmbench/tools/registry/market-channels.ts:568`, where `basePrice` is the engine `marketPrice(...)` or catalog base price (`:562-567`). The price then feeds `settledLotPriceCents` (`:570-585`) and `sellSpotLot` (`:594-602`), so the premium reaches cash. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
- Caller prices cannot inflate the sale: no caller price argument is read on the ordinary direct path; `priceCentsPerUnit`-style keys are only collected into `ignoredArgs` for finished goods (`market-channels.ts:389-391,683`). The `animal`/`livestockProduct` branch likewise derives `channelRevenue` from the catalog premium (`:439-441`).
- `FINISHED_GOOD_PRICE_ARGS` is imported from `src/farmbench/engine/markets.ts` (`market-channels.ts:49`) and echoed in results (`:683`), so a caller mark is visibly ignored rather than silently honoured. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- Standing is applied twice: once through `directPremiumPct` inside `directSalePriceCents` (`:568`) and again as `counterpartyScore` in `settledLotPriceCents` (`:578`) via `reputationPriceMultiplier` (`reputation.ts:60-69`). The headline premium is therefore not a complete predictor of realized price.
- The same standing map is shared with `appeal_contract_default` (`market-channels.ts:141-151,179-181`), so forward default/appeal outcomes can move a direct channel's standing even though the persona signs no forwards.
- No tool previews the direct price before a sale; the agent learns it only from `priceCentsPerUnit` after committing.

## How to fix

1. Document both standing applications or collapse to one authoritative term; namespace direct standing separately from forward-buyer standing.
2. Add a `quote_direct` read tool that returns the engine quote, premium, standing multiplier and capacity for a channel/lot. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## Evidence

`direct-channels.ts:23-43,101-103`; `market-channels.ts:389-391,439-441,568-585,594-602,683`; `reputation.ts:60-69`; `market-sale-paths.ts:123-136`; `markets.json:68,94`; `tests/unit/tools/sell-direct-settled-lot.test.ts`. Source-verified; probe unavailable. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
