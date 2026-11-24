# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/44` §3.1 and §4 require the agent to see price paths, report-day calendars, cash bids, volatility bands and weight-class advice before timing a sale, via `manage_markets` and `buildObservation`.

## Current state

**Works.** Market rhythm is auto-seeded in `createSession` (`src/farmbench/runner/dispatcher.ts:366-373`) and applied nightly (`src/farmbench/engine/finance-system.ts:121`). `src/farmbench/tools/registry/market-rhythm.ts:20` exposes calendar/bands/bid/weight-class reads. `createMarketState` (`src/farmbench/engine/markets.ts:280-304`) seeds real price keys, now including `cattle`/`hog` (`:248-259`, PFM-05 FIXED; probe confirmed both keys). `buildObservation` publishes a `marketReport` block (`src/farmbench/engine/observe.ts:1238-1245`).

**Broken/missing.** PFM-07 still-open: the observation block contains only `enabled` and `appliedReports` — no `latestBid`, `priceHistory` or `nextReports` — so the agent must call read tools to see any bid/price path. The `market_rhythm` opportunity (`src/farmbench/engine/profit-opportunities.ts:284,459,622`) can be crowded out of the four-item slice on a fresh crop farm.

## Fix

Add bounded `latestBid`, `priceHistory` and `nextReports` to `marketReport` and prioritize the marketing opportunity.

## Verdict

Orientation reads are exposed and real; proactive price-path visibility is still missing.
