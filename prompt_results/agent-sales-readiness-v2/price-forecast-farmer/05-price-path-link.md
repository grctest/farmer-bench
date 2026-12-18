# Stage 5 — Price path link

**Question:** does `stepMarketPrices` produce the close that the forecast is supposed to
predict?

**Docs read:** `lat.md/events-markets.md#Markets and prices`,
`lat.md/marketing-channels.md#Marketing plans`.

## What works

- `src/farmbench/engine/markets.ts#stepMarketPrices` (lines 568–642) is the single price
  path. It steps only on `phase === 'evening'` (line 581), is idempotent within a day via
  `lastClose` (lines 582–584), applies a common market shock plus per-crop shocks to a
  mean-reverting log deviation around a seasonal target (lines 586–635), floors at 1 cent
  and stamps `lastClose` (lines 636–641).
- `src/farmbench/engine/market-system.ts#createMarketSystem` (line 433) calls it with the
  run seed and completed clock (lines 469–475), overlays an active price spike on the
  unshocked base (lines 476–511) and records the realized close once per day through
  `src/farmbench/engine/markets.ts#recordMarketClose` (lines 81–97; call site 512–517).
- `closeHistory` is bounded at `MARKET_CLOSE_HISTORY_LIMIT = 3650`
  (`markets.ts`, line 38) and validated by
  `src/farmbench/engine/state/invariants.ts` (lines 1729–1737: bound, unique year/day).
- The calibration resolver reads exactly this history
  (`marketing-plan.ts#cachedPriceResolver` → `MarketCloseHistoryRecord`).
- **Probe (seed 1, pure functions `createMarketState`/`stepMarketPrices`/`recordMarketClose`):**
  corn closes for days 1–5 are `502, 497, 500, 511, 515` cents/bu. A real close path
  exists and is deterministic.

## What is broken or missing for an AI agent

1. **One-day execution lag between the close and the sale price.** `sell_spot` is
   evening-only (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`,
   line 131) and prices from `state.market.pricesCents` via
   `spotQuoteForLot` (`src/farmbench/engine/markets.ts`, line 864). The evening close for
   day D is only computed when the evening phase *ends* (`completedClock` in
   `runTick`, see `lat.md/simulation.md#Tick ordering`), i.e. after the sale window. A
   spot sale during day D evening therefore settles at day D−1's close. The only path
   that sees day D's close is a Night limit order
   (`src/farmbench/engine/market-system.ts#settleLimitOrdersNight`, line 1681, invoked at
   line 556), which fills at `spotQuoteForLot` when the close crosses the limit
   (lines 1731–1800). No doc states this lag, and a forecast for day D's close is not
   the price a day-D spot sale receives.
2. **The deterministic replay fallback is dead and divergent.**
   `src/farmbench/engine/marketing-plan.ts#marketClosesForDay` replays from a bare
   `createMarketState()` (default price profiles) and steps only `stepMarketPrices`,
   omitting the catalog base prices the run actually opened with
   (`src/farmbench/engine/scenario.ts`, lines 643–660, 781), price-spike overlays,
   market-report repricing and any other market mutation. No caller passes
   `allowReplayFallback: true` (the tools always pass a resolver over
   `closeHistory`), so the branch is latent rather than wrong today.
3. **Market-report repricing rewrites the close** (see stage 4, item 6):
   `market-rhythm.ts#advanceMarketRhythmNight` re-records the same day's close at Night.
4. **No intraday path at all.** The design deliberately has no intraday price path
   (`place_limit_order` description: "There is no intraday price path"), so a forecast
   can only ever be a next-session decision input. That is a coherent design, but it
   makes the "sell when the forecast favours a later or earlier date" loop a
   multi-evening planning problem the system does not help with.

## How to fix

- Document the lag explicitly in `lat.md/events-markets.md#Markets and prices` and in
  the `submit_forecast`/`sell_spot` descriptions, and define the forecast target as the
  *next session's executable spot quote* rather than the day-D close if forecast-driven
  selling is the goal.
- Either seed `marketClosesForDay` from the run's `basePricesCents` and report overlays,
  or delete the fallback and require a recorded close.
- Record the market-report repricing as a separate close entry (stage 4 fix).
