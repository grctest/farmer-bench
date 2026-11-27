# Stage 1 — Orientation

The agent needs headline premiums, buyer standing, remaining capacity and gate status before choosing a channel. Current reads expose standing and raw sale counters but hide the channel terms that drive the premium and cap.

## What works

- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-238`) returns `counterpartyStanding` (including per-channel ids) and today's `directSales` counters; `sell_direct` results also return `standing`, `nextStanding`, `channelPremiumPct`, `labourCents` and `remainingCapacity` (`market-channels.ts:531-546,665-685`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- Buyer standing is real state, and `reputationPriceMultiplier` gives it a second price effect (`src/farmbench/engine/reputation.ts:60-69`; `market-sale-paths.ts:123-136`).
- The certification needed by a gated channel is discoverable by triggering a rejection, which names the missing definition (`market-channels.ts:323-327`), and `get_specialty_terms`-style reads exist for the compliance domain.

## What is broken or missing for an AI agent

- `get_market_offers` filters direct channels out: `channel.channel_type !== 'direct'` (`src/farmbench/tools/registry/observe.ts:1346`), so `direct_csa` and `food_hub` never appear in the market-offer read.
- There is no `get_market_channels` tool anywhere in the registry; the 22%/8% premiums, 600/2500 daily caps, `labour_minutes_per_unit` and `requires_certification` gates cannot be read without opening `markets.json`. [[lat.md/catalog-domains#Catalog domains]]
- `get_market_standing` exposes raw maps only — no `effectivePremiumPct`, `remainingCapacity` or `gateSatisfied` (`:222-238`).
- `PROFIT_OPPORTUNITIES` has `sell_direct` rows (`src/farmbench/engine/profit-opportunities.ts:38,348,355`) but the observation opportunity slice carries only `{id, tool, label, requires}` (`src/farmbench/engine/observe.ts:564,1243`) and is capped, so channel-specific guidance is not surfaced.
- No read reports whether certification is active for a given channel before the agent attempts a sale.

## How to fix

1. Add a `get_market_channels` read tool over `context.catalog.markets.channels` returning premium, capacity, labour, crop list, gate definition and `gateSatisfied`.
2. Stop filtering `direct` from `get_market_offers`, or add a separate direct-channel section.
3. Extend `get_market_standing` with `effectivePremiumPct` and `remainingCapacity`, and pin a `sell_direct` opportunity with an enabling tool. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## Evidence

`market-channels.ts:222-238,531-546,665-685`; `observe.ts (tools):1324-1371` with the filter at `:1346`; `profit-opportunities.ts:38,348,355`; `observe.ts (engine):564,1243`; `catalog/data/markets/markets.json:54-101`; grep finds no `get_market_channels`. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
