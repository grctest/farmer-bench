# Stage 6 — Sale decision

The agent must observe the spike and sell at the engine-derived bumped close. This is reachable but awkward: `get_market_prices` exposes the bumped quote in every phase, and `sell_spot` is an evening-only tool, while the bump is written at the *end* of the evening tick. The practical play is to notice the elevated quote the next evening and sell then, using the persistence of the bumped price — not the one-tick event label.

## What works

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743-752`) is a phase-`*` read that returns `state.market` including the bumped `pricesCents`, so the agent can compare it against a remembered baseline. [[lat.md/events-markets#Markets and prices]]
- `sell_spot` is registered in the markets domain (`src/farmbench/tools/registry/markets.ts:160-166`), derives its price from `counterpartySalePriceCents` (`:201-210`) and settles through `sellSpot`/`sellSpotLot` (`:518-538`), so the observable engine quote is exactly the price used.
- The bumped price persists across non-evening phases: `stepMarketPrices` returns unchanged state unless `phase === 'evening'` (`src/farmbench/engine/markets.ts:262`), so a price bumped at evening close D is still present through night D and morning/afternoon D+1 until evening D+1's step. The agent therefore has a real next-evening selling window.
- Buyer standing participates: `counterpartySalePriceCents` applies `reputationPriceMultiplier(score)` to the engine quote (`src/farmbench/engine/market-system.ts:826-832`, `src/farmbench/engine/reputation.ts:61-64`), so a trusted buyer slightly amplifies the spike and a blacklisted buyer dampens it.

## What is broken or missing for an AI agent

- **Timing inversion (F-01-related).** The agent can only call `sell_spot` in phase `E` (`src/farmbench/tools/registry/markets.ts:163`), but the close for that evening is computed by the tick that *ends* the evening phase (`src/farmbench/engine/tick.ts:66-88`, `completedClock` before `advancePhase`). The spike bump is therefore never sellable in the same evening it is written; the agent must carry the quote into the next evening.
- **No spike cue at decision time (F-05).** By the next evening the 1-tick event is 'resolved' (`src/farmbench/engine/events-breadth.ts:139-160`), and `buildObservation` has no price field (`src/farmbench/engine/observe.ts:667`); the agent must proactively call `get_market_prices` and remember the earlier baseline to recognise the opportunity. [[lat.md/tools#Observations]]
- **No enabling opportunity.** `visibleProfitOpportunities` has no spike-sale entry (`src/farmbench/engine/profit-opportunities.ts:16-300`), and the `manage_markets action=bid` value is a noisy draw (`cashBidCents`, `src/farmbench/engine/market-rhythm.ts:132-149`), not the settlement quote — an agent acting on the bid would not reliably capture the spike. [[lat.md/events-markets#Market report rhythm]]
- **F-04 — schema trap.** The published fallback schema for `sell_spot` includes `priceCents` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_spot`), so an agent that tries to "use the observed spike price" as an argument is rejected before it can sell.

## How to fix

1. Either allow `sell_spot` in the same interactive phase that writes the close, or compute the evening close at the *start* of the evening phase so the agent can sell immediately into the new close.
2. Surface a `spikeSale` opportunity with `tool: 'sell_spot'` and the bumped quote while the elevated price persists (`src/farmbench/engine/profit-opportunities.ts:16`), and add the quote to the observation.
3. Remove `priceCents` from the `sell_spot` fallback key set so the published schema matches the handler.

## Evidence

Source-verified: `tools/registry/observe.ts:743-752`; `tools/registry/markets.ts:160-166,201-210,518-538`; `engine/markets.ts:262`; `engine/tick.ts:66-88`; `engine/events-breadth.ts:139-160`; `engine/observe.ts:667`; `engine/profit-opportunities.ts:16-300`; `engine/market-rhythm.ts:132-149`; `engine/market-system.ts:826-832`; `engine/reputation.ts:61-64`; `tools/input-schema-fallbacks.json`. Runtime probe unavailable (F-10).
