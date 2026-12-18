# Stage 1 — Orientation: can the agent see the seeded path before selling?

## What the docs promise

`lat.md/events-markets.md#Markets and prices` says prices follow seeded seasonal
and noise paths, that every quote is state-derived and re-readable by
settlement, observation and tools, and that closing happens only on the evening
phase and is idempotent within a day via `lastClose`. `lat.md/validity.md`
frames a real, probe-backed effect as distinct from a cosmetic one.
`lat.md/marketing-channels.md` says spot pricing settles through
`sellSpotLot`, and the agent-facing read surface is expected to disclose the
same state settlement uses.

## What exists

- `src/farmbench/tools/registry/observe.ts#get_market_prices` (order 19,
  phase `'*'`) returns the whole persisted `MarketState`:
  `pricesCents`, `priceProfiles`, `lastClose`, `closeHistory`,
  `basePricesCents`, `spikeMultiplier`, `priceProvenance`, `contracts` and
  `positions`. Live-caller chain: `observeToolEntries` →
  `tools/registry.ts#TOOL_REGISTRY` → `runner/dispatcher.ts#invokeTool` →
  provider prompt/tool call.
- Supporting reads: `quotes.ts#get_spot_quote` returns
  `spotQuoteForLot` with `enablingTool: 'sell_spot'`; `quotes.ts#get_futures_curve`
  returns spot plus term-structure quotes; the `sales` slice in
  `observe-views.ts#buildSalesObservationSlices` publishes per-lot
  `spotQuoteCentsPerUnit`, `priceSourceId` and buyer terms with enabling tools.
- Opening state: at day 1 morning `get_market_prices` returns the catalog base
  prices and the full profile table, so the agent knows base price, unit (partly
  — see [04](04-price-profile-state.md)) and peak days before any sale.

## What is missing for an AI agent

1. **No seasonal-factor read.** `get_market_prices` exposes the profile inputs
   (`preHarvestPeakDay`, `harvestPeakDay`, `basePriceCents`) but not the
   computed `seasonalMarketFactor`, and the gaussian widths (45 / 36 days) are
   private literals. The agent must reverse-engineer the pulse shape; the
   dashboard's `market-teach.ts` computes a seasonal baseline, but that is web
   client code, not a tool.
2. **No path before the first close.** `lastClose` and `closeHistory` are
   absent on the opening state; the first evening close is written at the end of
   day 1 evening. That is a one-day warm-up, not a blocker.
3. **One-day action lag.** `sell_spot` is phase `E`, while the close is written
   by `createMarketSystem` on the evening→night transition. In the evening the
   agent sees yesterday's close and sells at it. `place_limit_order` is the
   only agent-set order that fills against the same day's close (a forward
   delivery that comes due also settles in that pass, but at the price locked
   when it was signed).

## Evidence

- Code: `src/farmbench/engine/markets.ts#MarketState` (fields),
  `src/farmbench/engine/markets.ts#recordMarketClose`,
  `src/farmbench/engine/market-system.ts#createMarketSystem` (records the
  close), `src/farmbench/tools/registry/observe.ts#get_market_prices`.
- Fixed-seed probe: `probes/probe-market-path.ts` shows `closeHistory` is empty
  after pure stepping (only the market system records closes) and that a
  365-day path is produced deterministically.
- Dispatcher probe: `probes/probe-spot-sale.ts` reaches evening day 1 and sells
  at the opening close (460c).

## Fix

Add to `get_market_prices` (or the `marketing` observation slice) a
`seasonal` block: today's `seasonalMarketFactor`, the profile's pulse widths and
amplitudes, and the last N closes with their day. Keep the raw `MarketState`
for compatibility. This is a read-only addition with no hash effect.
