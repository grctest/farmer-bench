# Stage 2 - Premium

Do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the
sale settles from?

## What works

- `directSalePriceCents(basePrice, headlinePremiumPct, standing)`
  (`src/farmbench/engine/direct-channels.ts:101-112`) is called on the live crop
  path at `src/farmbench/tools/registry/market-channels.ts:1189-1193`, with
  `basePrice` from engine state (`marketPrice`, catalog crop price, or the
  finished-good register - `market-channels.ts:1146-1167`) and `standing` from
  `getBuyerStanding` (`market-channels.ts:958-959`).
- `directPremiumPct` (`direct-channels.ts:92-98`) is called by
  `directSalePriceCents` only; that is the single live caller chain
  `sell_direct -> directSalePriceCents -> directPremiumPct`.
- The resulting `channelPrice` is the `marketPriceCentsPerUnit` handed to
  `settledLotPriceCents` (`market-channels.ts:1203-1221`,
  `src/farmbench/engine/market-sale-paths.ts:474`), so the grade haircut and
  delivery-miss penalty apply to the already standing-scaled price.
- Caller-supplied price arguments (`priceCents`, `price`, `premiumCents`, ...)
  are never read: `IGNORED_SALE_PRICE_ARGS`
  (`src/farmbench/engine/markets.ts:221`) plus `FINISHED_GOOD_PRICE_ARGS` and
  `grade` are collected into `ignoredArgs` and echoed
  (`market-channels.ts:919-929`, `1369`). The anti-mint flag
  `priceIsStateDerived=true` is passed to `sellSpotLot`
  (`market-channels.ts:1258-1277`, `markets.ts:940-1023`).

## What is broken or missing

- **Livestock direct sales bypass the standing curve.**
  In the `livestockProduct` branch the premium is the flat catalog value:
  `const premiumPct = channelPremiumPct(channel.price_premium_pct)` and
  `channelRevenue = round(baseRevenue * (1 + premiumPct/100))`
  (`market-channels.ts:1029-1033`). `directPremiumPct`/`directSalePriceCents`
  are never called there, although the same tool description promises a
  "standing-scaled premium" (`market-channels.ts:469-470`) and standing is read
  and written in that branch (`market-channels.ts:958-959`, `1089-1095`). A
  low-standing farm is paid the full headline premium on livestock.
- **The premium is applied to a base price the agent cannot see.**
  `basePriceCentsPerUnit` is returned on success (`market-channels.ts:1345`)
  but only after the sale; there is no quote tool for a direct channel.
- **Grade interaction is implicit.** `settledLotPriceCents` haircuts the
  channel price by the lot grade (`market-sale-paths.ts:559-563`), but
  `get_market_channels` does not disclose which grades the channel accepts
  beyond echoing `accepted_grades`.

## How to fix

1. In the livestock branch (`market-channels.ts:1029-1033`) replace the flat
   multiplier with
   `directSalePriceCents(baseRevenuePerUnit, channelPremiumPct(...), standing)`
   (or apply `directPremiumPct` to `premiumPct`) so both branches share one
   standing curve.
2. Add a read-only `quote_direct_sale` (or extend `get_market_channels` with
   `quoteForCrop`) returning `basePriceCents`, `standingScaledPremiumPct`,
   `labourCents` and `netCents` for a `(channel, crop, quantity)` tuple.
