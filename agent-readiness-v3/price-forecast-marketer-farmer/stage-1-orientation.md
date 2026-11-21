# Stage 1 — Orientation

## Intended behavior

The agent should open a season able to see the price path, the scheduled report-day calendar with volatility bands, noisy daily cash bids, and weight-class advice before committing to any sale. The design places these in the market-rhythm seam: `lat.md/events-markets.md#Market report rhythm` says `[[src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS]]` publishes report days, affected products and volatility bands, `cashBidCents` gives a noisy daily bid, and `weightClassAdvice` covers live-animal classes; the tool group is `[[src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries]]` (`manage_markets`). Seasonal price shape is in `lat.md/events-markets.md#Markets and prices` via `createMarketState`, `stepMarketPrices` and `seasonalMarketFactor`. Observation is supposed to surface enabling information before a sale is mistimed (`lat.md/tools.md#Observations`, `[[src/farmbench/engine/observe.ts#buildObservation]]`).

## What works now

- `manage_markets` is registered in the `markets` domain for all interactive phases (`src/farmbench/tools/registry/market-rhythm.ts:20-30`). Probe A called `calendar`, `bid` and `weight` successfully on seed 1.
- The published calendar is complete and includes volatility bands: days 90, 190, 250 and 210 with `bandBps` 90/120/180/140 (`src/farmbench/engine/market-rhythm.ts:12-27`; probe A).
- The daily cash bid is live and noisy around the engine price: seed-1 day-1 corn quote 460¢, bid 455¢ (`cashBidCents`, `src/farmbench/engine/market-rhythm.ts:132-147`; probe A).
- Weight-class advice is reachable and returns cls/advice/target (`src/farmbench/engine/market-rhythm.ts:150-162`; probe A: cattle 500 kg → `target`/`sell`/620 kg). Aliases for cattle and hog species are normalized in the tool (`src/farmbench/tools/registry/market-rhythm.ts:63-95`).
- `get_market_offers` publishes the full market state, per-crop spot and forward prices, and buyer delivery slots (`src/farmbench/tools/registry/observe.ts:1321-1369`; probe A/D).
- Seasonal profiles are visible: corn base 460¢ with pre-harvest peak day 150 and harvest peak day 225 (`src/farmbench/engine/markets.ts:116-141`, `createMarketState:192`, `seasonalMarketFactor:226`; probe A).
- The rhythm seam is auto-seeded by the dispatcher, so the agent does not have to discover `manage_markets action=enable`: `createSession` writes `marketRhythm:{appliedReports:[]}` when absent (`src/farmbench/runner/dispatcher.ts:366-377`). Probe A confirmed `appliedReports:[]` at tick 0 on a fresh session.
- Observation publishes a compact `marketReport` view (`enabled`, `appliedReports` count) and surfaces due-within-7-day report alerts via `marketRhythmAlerts` (`src/farmbench/engine/observe.ts:937`, `:1191-1198`; `src/farmbench/engine/market-rhythm.ts:165-187`).

## What is broken or missing now

- **PFM-07 — observation carries no price path, bid value, band or forecast-variance view.** `buildObservation` exposes only the boolean/count `marketReport` block plus alert ids; the actual bid and bands require separate `manage_markets` calls, and report notices appear only after they fire. A text-only agent that does not spend rounds on those reads cannot see that a report step is imminent beyond a low-severity 7-day alert. The opportunity slice is capped at four (`src/farmbench/engine/observe.ts:43`, `:1142-1149`) and the market-rhythm opportunity is defined at `src/farmbench/engine/profit-opportunities.ts:265-268` but is crowded out on a fresh crop farm, so `manage_markets enable` is not proactively named.
- **PFM-05 — one published report has no price subject.** `MARKET_REPORTS` day 210 (`livestock_on_feed`) targets `cattle`/`hog` (`src/farmbench/engine/market-rhythm.ts:26`), but the market state created by `createMarketState` has only crop commodity keys (`src/farmbench/engine/markets.ts:116-182`, `:214-223`). `advanceMarketRhythmNight` skips keys with `current === undefined` (`src/farmbench/engine/market-rhythm.ts:99-103`), so the report records an applied entry and a notice but changes no price. Probe C confirmed `livestock_on_feed@0` applied with no sale-price effect.
- Weight-class advice is livestock-only; it is published but irrelevant to a grain seller that runs no animals, so it consumes calendar attention without informing a crop sale.

## Exact fixes

1. Add `priceHistory`/`latestBid`/`nextReport` fields to the `marketReport` block in `buildObservation` (`src/farmbench/engine/observe.ts:1191-1198`), sourced from `cashBidCents`, `MARKET_REPORTS` and `state.market.pricesCents`; keep them bounded (last 7 closes, next 2 reports) so the prompt window is unchanged in size.
2. Raise `market_rhythm` opportunity priority or add it to a dedicated always-visible market block in `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:265-268`) so the enabling tool is named on a fresh crop farm without being crowded out by the four-item cap.
3. Either add cattle/hog reference prices to the market price profiles consumed by `createMarketState` (`src/farmbench/engine/markets.ts:116-182`) so the day-210 report has a subject, or filter `MARKET_REPORTS` reports whose crops have no market keys out of `advanceMarketRhythmNight`'s due set and out of `manage_markets calendar` (`src/farmbench/engine/market-rhythm.ts:85-103`, tool `:46-54`). The former is preferable if livestock price reporting is intended; the latter is the honest fix if the report is only a notice.
