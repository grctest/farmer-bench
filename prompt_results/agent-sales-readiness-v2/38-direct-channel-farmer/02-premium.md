# Stage 2 - Premium

**Question:** do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the
sale settles from?

**Verdict: works for crops, with two honesty gaps; does not work for livestock products.**
`directPremiumPct` is not a dead helper - it is called by `directSalePriceCents`, which
`sell_direct` calls - but the final settled price is not always the channel price, and the
animal-product branch never uses either helper.

## The live chain (source-verified)

1. `sell_direct` resolves the channel and lot, then
   `channelPrice = directSalePriceCents(basePrice, channelPremiumPct(channel.price_premium_pct), standing)`
   where `standing = getBuyerStanding(state, channelId).score`
   (`src/farmbench/tools/registry/market-channels.ts`, lines 961-962 and 1192-1196).
2. `directSalePriceCents` -> `directPremiumPct(headline, standing)`
   (`src/farmbench/engine/direct-channels.ts`, lines 87-107): premium is
   `headline * clamp(standing,0,100)/100`.
3. `channelPrice` is passed as `marketPriceCentsPerUnit` to
   `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`, lines 476-718), which
   applies grade adjustment, quality refusal, docks and the delivery-miss penalty.
4. The result is passed to `sellSpotLot(..., priceIsStateDerived = true)`
   (`src/farmbench/engine/markets.ts#sellSpotLot`, line 932 onward). With a state-derived price
   and a non-sample grade, `settlementPriceCents = priceCentsPerUnit` (lines 1036-1039), so the
   channel price is what posts to cash.

**runtime-probed (`_probe-seed1-dispatcher.ts`, seed 1):**

| sale | standing | settled c/unit | base c/unit | labour | cash after |
|---|---|---|---|---|---|
| 500 bu corn | 50 | 511 | 460 | 22,500 | 10,233,000 |
| 500 bu soybean | 52 | 1282 | 1150 | 22,500 | 10,851,500 |
| 100 bu corn | 54 | 515 | 460 | 4,500 | 10,898,500 |

The premium is standing-scaled and real: 511 = round(460 x 1.11) at standing 50.

## What is broken or missing

1. **Livestock products pay the headline premium, unscaled by standing.**
   `market-channels.ts`, lines 1032-1035: `premiumPct = channelPremiumPct(...)` then
   `channelRevenue = round(baseRevenue * (1 + premiumPct/100))`. Neither `directPremiumPct` nor
   `directSalePriceCents` is called, so a direct animal-product sale at standing 50 earns the
   full 22% (or whatever the channel declares) instead of 11%. The standing update at lines
   1092-1120 still runs, so standing moves but never prices that branch.
2. **Negative premiums are clamped to zero.** `channelPremiumPct` ->
   `clampPct` clamps to 0..200 (`direct-channels.ts`, lines 77-83 and 208-210). The catalog's
   `flower_cull` channel declares `price_premium_pct: -60` (`markets.json`, lines 117-132) and
   `get_market_channels` advertises -60, but the sale settles at 0.
   **runtime-probed (helper):** `channelPremiumPct(-60)` returns `0`. The cull outlet pays the
   full base price instead of the published 60% discount.
3. **The channel premium can be swallowed by the lot's book value.**
   `settledLotPriceCents` returns `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
   for ordinary crop lots (lines 681-708). A lot whose book value per unit is below the
   un-premiumed quote settles at book value regardless of the direct premium. In the probe I had
   to set the lot value above market to see 511; a harvest lot valued exactly at base price
   settles at 460 and the 11% premium disappears. The premium only sets the *market component*,
   not the settled price, for raw lots.
4. **`basePrice` can be zero, then the sale refuses.** If neither the market nor the crop catalog
   quotes the crop, `sell_direct` returns `INVALID_SALE` "no reference price available"
   (`market-channels.ts:1171-1177`) - honest, but it means a direct channel cannot price a crop
   the spot market does not quote even when the channel lists it.

## How to fix

- Livestock branch: replace `channelRevenue = round(baseRevenue * (1 + premiumPct/100))` with
  `directSalePriceCents(baseRevenuePerUnit, premiumPct, standing)` (or apply
  `directPremiumPct` to the adjustment) so standing prices every direct sale, and echo
  `standing`/`premiumPct` in the result.
- Negative premiums: allow the clamp to span `-100..200` in `clampPct`, or reject negative
  catalog premiums at catalog load (`src/farmbench/catalog/markets.ts#parseMarketCatalog`).
  Ensure `directSalePriceCents` refuses a non-positive result with a typed code rather than a
  `RangeError` from `sellSpotLot`.
- Book-value cap: document it in the direct channel readout (or pass
  `bookValueIsCostBasisOnly` only where the channel premium is meant to be authoritative). Right
  now `directPremiumPct` is advertised as "the premium" but is only one input to the settled
  price.
