# Stage 1 — Orientation

Before selling, the agent needs to see the direct channels, their headline premiums, its buyer standing, remaining daily capacity and whether a channel's certification gate is satisfied. Standing and sold-today volume ARE readable through `get_market_standing`, but the public read surface deliberately hides the premium, capacity and gate terms: `get_market_offers` filters direct channels out, `buildObservation` opportunities carry only an id/tool/label/requires tuple, and no catalog-read tool exposes channel definitions. The agent must guess channel ids to act.

## What works

- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184-203`) is a phase-`*` read returning `counterpartyStanding`, `blacklistedBuyers`, `defaults` and the per-channel `directSales` sold-today map (`:199-200`). This is the observable buyer-standing signal the persona needs. [[lat.md/community-welfare#Counterparty reputation]]
- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743`) and the market state give the spot reference price the premium is layered over, and `get_standing` (`observe.ts:1120`) plus `get_action_capacity` round out the read surface.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) publishes a `direct_sale` profit opportunity via `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-40`, available whenever inventory exists at `:321-322`), with `enablingTool: 'sell_direct'`, so the agent is told the tool exists (`observe.ts:1215-1222` exposes `{id, tool, label, requires}`). [[lat.md/tools#Observations]]
- The `sell_direct` fallback schema exposes the exact args the handler reads — `channel`, `crop`, `qty`/`quantity` (`input-schema-fallbacks.json`, `tools.sell_direct`; merged via `input-schema-fallbacks.ts:11-13`), so a native tool caller can form a valid call without guessing hidden fields. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No tool exposes the headline premium, daily capacity or certification gate.** The only market-catalog read, `get_market_offers` (`observe.ts:1321-1371`), explicitly filters `channel.channel_type !== 'direct'` (`:1343`), so `direct_csa` and `food_hub` never appear. There is no `get_market_channels` tool in the 372-tool fallback inventory. The agent cannot discover the 22%/8% premiums, the 600/2500-unit caps or the `local_csa` gate through tools — only by reading source/catalog. [[lat.md/tool-catalog#Markets and logistics]]
- **Observation omits channel terms.** `buildObservation` opportunities (`:1215-1222`) carry no premium %, standing-scaled quote, remaining capacity or gate status; `MAX_OBSERVED_OPPORTUNITIES = 8` (`:45`) means the static-catalog `direct_sale` lever (index 3) can also be pushed out of the visible slice once other domains activate. [[lat.md/agent-readiness]]
- **Standing is readable but not interpretable.** `get_market_standing` returns raw scores and sold-today quantities, not the premium curve or remaining capacity; the agent must combine it with the hidden catalog to predict the quote.
- Probe note: the intended `--seed 1` dispatcher confirmation could not complete (canonical-JSON abort, exit 1 with both bun binaries), so the read surface is verified from source only.

## How to fix

- Add a read-only `get_market_channels` tool that returns id, `channel_type`, accepted crops, `price_premium_pct`, `daily_capacity_units`, `labour_minutes_per_unit` and `requires_certification` from `context.catalog.markets.channels` (the data `sell_direct` already reads at `market-channels.ts:231`).
- Extend `get_market_standing` to return, per channel, `headlinePremiumPct`, `effectivePremiumPct = directPremiumPct(headline, standing)`, `remainingCapacity = directCapacityRemaining(capacity, soldToday)` and `gateSatisfied`, closing the source-only dependency.
- In `buildObservation`, add a direct-channel view with the above fields and `enablingTool: 'sell_direct'` / `'apply_certification'`; raise or rotate the opportunity slice so the direct lever is not dropped.

## Evidence

Source-verified: `market-channels.ts:184-203,208-211`; `observe.ts:743,1120,1321-1371` (direct-channel filter at `:1343`); `observe.ts#buildObservation:45,1215-1222`; `profit-opportunities.ts:16-40,321-322,526-539`; `input-schema-fallbacks.json` (`tools.sell_direct`). Runtime probe unavailable (canonical-JSON abort), see folder README.
