# Stage 1 - Orientation

**Question:** do observation and channel reads expose headline premiums, standing, remaining
capacity and gate status before the agent acts?

**Verdict: partial.** The channel catalog is fully readable and the gate flag is honest, but the
standing-scaled premium - the thing the lens is about - is not exposed anywhere, and there is no
direct-sale quote tool at all.

## What works

- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts#getMarketChannels`, registered
  through `quotesToolEntries` and `src/farmbench/tools/registry.ts`) lists every catalog channel
  with `price_premium_pct`, `daily_capacity_units`, `labour_minutes_per_unit`,
  `requires_certification`, `effectivePremiumPct`, `soldToday`, `saleUnit`, `counterKey`,
  `capacity`, `remainingCapacity`, `gateSatisfied` and an `enablingTool`.
  **runtime-probed (play-probe, seed 1):** nine channels returned; `direct_csa` showed premium 22,
  capacity 600, labour 1.5, `gateSatisfied: true`; `food_hub` showed `gateSatisfied: false` before
  certification and `true` after `apply_certification local_csa`.
- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts#get_market_standing`)
  publishes `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`.
  **runtime-probed:** on a fresh seed-1 run all four are empty/zero.
- `get_profit_levers` includes `sell_direct_channel` and `sell_certified_produce`
  (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`), so the agent is nudged
  toward the channel.
- `get_spot_quote` (`src/farmbench/tools/registry/quotes.ts#getSpotQuote`) gives an authoritative
  pre-sale quote for the spot path - proof that a pre-sale quote is an established pattern.

## What is broken or missing for an AI agent

1. **No standing-scaled premium is ever shown.** `get_market_channels` sets
   `effectivePremiumPct: channel.price_premium_pct ?? 0` (`quotes.ts:346`), i.e. the headline.
   The actual applied premium is `directPremiumPct(headline, standing)` =
   `headline * standing/100` (`src/farmbench/engine/direct-channels.ts#directPremiumPct`), which
   starts at half the headline because default standing is 50. In the seed-1 dispatcher probe the
   readout still showed `effectivePremiumPct: 22` after the channel's blended standing had moved
   to 54, while `sell_direct` settled at 515 c/bu (= 460 x 1.1188), not 460 x 1.22.
   **Evidence:** runtime-probed, `_probe-seed1-dispatcher.ts`.
2. **Standing itself is not on the channel row.** The row carries the catalog fields plus
   counters, but not `getBuyerStanding(state, channel.id).score`, its band, or its price
   multiplier. The agent must know to cross-reference `get_market_standing`'s raw
   `counterpartyStanding` map - which is the *delivery* leg only, not the blended score the sale
   prices from (`src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, lines 153-214).
3. **No direct-sale quote.** `sell_direct` is the only direct-channel tool in the registry
   (`market-channels.ts:466`) and `get_market_channels` is the only direct read; nothing calls
   `directSalePriceCents` except `sell_direct` itself (`market-channels.ts:1192-1196`). An agent
   cannot price a direct sale before committing, unlike spot (`get_spot_quote`).
4. **Gate rows misdirect.** When `gateSatisfied` is false the row still says
   `enablingTool: 'sell_direct'` (`quotes.ts:355-356`); the tool that clears the gate is
   `apply_certification` (`src/farmbench/tools/registry/certification.ts:83`).
5. **The observation sales slice is spot-only.** `buildSalesObservationSlices`
   (`src/farmbench/engine/observe-views.ts`, lines 1248-1365) publishes elevator standing and
   `enablingTool: 'sell_spot'` per saleable lot; no direct channel, capacity or standing appears.
   **Evidence:** source-verified; the seed-1 briefing contains no direct-channel line.

## How to fix

- In `quotes.ts#getMarketChannels`, compute `standing = getBuyerStanding(state, channel.id)` and
  publish `standing`, `standingBand`, `effectivePremiumPct:
  directPremiumPct(channel.price_premium_pct ?? 0, standing.score)` and
  `priceMultiplier: standing.priceMultiplier`; set `enablingTool` to `apply_certification` when
  `requires_certification` is unsatisfied.
- Add a read-only `get_direct_quote` tool beside `sell_direct` that runs the exact
  `channelSaleUnit` / `directSalePriceCents` / `settledLotPriceCents` chain for a `(channel, lot)`
  pair and returns `priceCentsPerUnit`, `labourCents`, `capacityRemaining` and the gate reason -
  the same pattern as `getSpotQuote` -> `spotQuoteForLot`.
- Extend the sales slice with one row per direct channel: `channelId`, `standing`, `effective
  PremiumPct`, `capacityRemaining`, `gateSatisfied`, `enablingTool`.
