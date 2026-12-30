# Stage 3 — Standing premium

**Status: works — the standing-scaled premium is live on the settlement path.**

## What must happen

`directPremiumPct` and `directSalePriceCents` produce an engine-derived bunch price
the sale actually settles from, with standing scaling the realized premium; a caller
price cannot enter.

## Inspected source

- `src/farmbench/engine/direct-channels.ts#directPremiumPct`,
  `#directSalePriceCents`, `#channelPremiumPct`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`sell_direct` → `channelPremiumPct(channel.price_premium_pct)` →
  `directSalePriceCents(basePrice, premium, standing)` → `settledLotPriceCents`).
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`.

## Caller chain

`directPremiumPct` ← `directSalePriceCents` (same file) ← `sell_direct`
(market-channels.ts:1293); also read by `quotes.ts#get_market_channels` and the
`_elysia` observation. `directSalePriceCents` has its one live sale caller in
`sell_direct`. No duplicate premium table exists for the direct lane.

## Fixed-seed probe (`--seed 1`)

```
get_market_channels: buyerStanding 50, headlinePremiumPct 18, effectivePremiumPct 9
honest sale: 100 florist_a -> basePriceCentsPerUnit 650, priceCentsPerUnit 709, revenue 70900
forged caller price: priceCentsPerUnit 99999 -> priceCentsPerUnit 709,
   ignoredArgs ["priceCentsPerUnit","price"], revenue 70900
cashDelta on honest sale: 64900  (70900 gross - 6000 labour)
```

- Standing 50 scales the 18% headline to 9%: `650 × 1.09 = 708.5 → 709`.
- Seed 2 gives the identical 709 and the same ignored-args behaviour.

## Assessment

- The premium is engine-derived from catalog `price_premium_pct` (18) and live
  buyer standing (50) via `directPremiumPct`; `settledLotPriceCents` receives that
  `channelPrice` as `marketPriceCentsPerUnit`, so standing applies exactly once.
- A caller-supplied `priceCentsPerUnit` / `price` is ignored and echoed in
  `ignoredArgs`; the settled price is unchanged. `IGNORED_SALE_PRICE_ARGS` and the
  extra `grade`/`gradeId` keys are the gate.
- Caveat: the `flower_cull` channel's −60% premium is also scaled by standing
  (`effectivePremiumPct −30` at standing 50), which is fine for this lens.
