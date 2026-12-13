# Stage 1 - Orientation

Do observation and channel reads expose headline premiums, standing, remaining
capacity and gate status?

## What works

- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:280`) lists every
  catalog channel with `crop_ids`, `price_premium_pct`, `daily_capacity_units`,
  `labour_minutes_per_unit`, `requires_certification`, `soldToday`, `saleUnit`,
  `counterKey`, `capacity`, `remainingCapacity`, `gateSatisfied` and
  `enablingTool` (`src/farmbench/tools/registry/quotes.ts:314-372`).
- The capacity read uses the same `directSalesCounterKey(channel,crop,unit)`
  bucket the writer increments (`src/farmbench/engine/direct-channels.ts:21`,
  `quotes.ts:306-330`), and discards yesterday's counters when
  `directSalesDay`/`directSalesYearIndex` are stale (`quotes.ts:297-300`).
- The certification gate read is clock-derived through `activeCertifications`,
  the same authority the sale path uses (`quotes.ts:301-304`, `market-channels.ts:555-578`).
- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:441`)
  exposes `defaults`, `blacklistedBuyers`, `counterpartyStanding` and the raw
  `directSales` counters.

## What is broken or missing

- **The readout does not show the premium the sale will pay.**
  `effectivePremiumPct` is set to the raw catalog value
  (`channel.price_premium_pct ?? 0`, `quotes.ts:352`) - it never calls
  `directPremiumPct` (`src/farmbench/engine/direct-channels.ts:92`) or
  `directSalePriceCents` (`direct-channels.ts:101`). An agent at standing 50
  sees `22%` for `direct_csa` but is paid `11%`; it cannot see the difference
  before selling.
- **Standing is absent from `get_market_channels`.** The row carries no
  `standing`, `priceMultiplier` or `deliveryMissPenaltyCents`, even though
  `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:104`) is the
  authority the sale path reads (`market-channels.ts:958-959`).
- **Labour cost is absent.** `labour_minutes_per_unit` is echoed but no
  `labourCostCents` estimate (`directLabourCostCents`,
  `direct-channels.ts:129`) is published, so net-of-labour premium is not
  observable from the read.
- **No per-channel margin view.** The agent must join three reads
  (`get_market_channels`, `get_market_standing`, `get_market_prices`) by hand to
  estimate net premium.

## How to fix

1. In `getMarketChannels` (`quotes.ts:277`), compute
   `standing = getBuyerStanding(state, channel.id).score`, publish
   `effectivePremiumPct: directPremiumPct(channel.price_premium_pct ?? 0, standing)`
   and `standing`, and keep the catalog headline as `headlinePremiumPct`.
2. Publish `labourCostCentsPerUnit: directLabourCostCents(channel.labour_minutes_per_unit ?? 0, 1)`
   and `deliveryMissPenaltyCents` from the same `BuyerStanding` snapshot.
3. Add a `netPremiumPct` estimate `= effectivePremiumPct - labour share of a
   reference unit price` so the agent can rank channels without a second tool.
