# Stage 2 — Premium

Question: do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the sale
settles from?

## What works

- **source-verified** `directPremiumPct(headline, standing) = headline × clamp(standing,0,100)/100` (`src/farmbench/engine/direct-channels.ts:87-93`) and `directSalePriceCents(base, headline, standing) = round(base × (1 + premium/100))` (`:96-107`).
- **source-verified** The crop path calls `directSalePriceCents(basePrice, channelPremiumPct(channel.price_premium_pct), standing)` (`market-channels.ts:1192-1196`) and passes that as `marketPriceCentsPerUnit` to `settledLotPriceCents`, then settles through `sellSpotLot`.
- **source-verified** The standing is `getBuyerStanding(state, channelId).score`, and the delivery-miss penalty is applied separately once (`:1198-1215`), avoiding a double standing curve.

## What is broken

- **source-verified** The livestock-product branch does not use `directSalePriceCents`: it reuses `sellLivestockProduct` and then adds `channelRevenue = round(baseRevenue × (1 + headlinePremiumPct/100))` with the raw headline, no standing factor (`market-channels.ts:1035-1060`). A low-standing buyer still pays the full premium there.

Fix: apply `directPremiumPct` to the livestock-product premium adjustment as well.
