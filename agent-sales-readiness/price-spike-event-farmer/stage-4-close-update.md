# Stage 4 — Close update

The persona expects a seeded spike to write a *new, persistent evening close* that later sales read. A persistent close does exist, but `stepMarketPrices` itself is event-agnostic: it writes a seasonal/noise/mean-reversion close only on the evening phase. The spike bump is applied one layer above it in `createMarketSystem`, gated on `newClose`. So the close is real and persistent, but the event term is a bolt-on rather than part of the price step.

## What works

- `stepMarketPrices(state, seed, day, phase, yearIndex)` (`src/farmbench/engine/markets.ts:253-322`) is idempotent per `(yearIndex, day)`: it returns unchanged state unless `phase === 'evening'` (`:262`) and `lastClose` is not already that day (`:263-265`). It writes `pricesCents` and `lastClose: { yearIndex, day }` (`:319-321`), giving a durable evening close. [[lat.md/events-markets#Markets and prices]]
- The close is seed-addressed via `normal(seed, 'markets', day, rngPhaseCoordinate(...))` and includes a common shock, crop shock, seasonal factor and 12% mean reversion (`:270-316`), so it is deterministic and replayable. [[lat.md/simulation#Determinism]]
- `createMarketSystem` calls `stepMarketPrices` every tick with `clock.day`, `clock.phase`, `clock.yearIndex` and the run seed (`src/farmbench/engine/market-system.ts:135-141`); once per evening the step actually advances, and `newClose` is computed by comparing `lastClose` before and after (`:142-146`).

## What is broken or missing for an AI agent

- **No event input to the step.** `stepMarketPrices` takes no events parameter and contains no reference to `price_spike` — the suspected seam is real at this layer. A spike cannot alter the close it computes; it only alters the copy written afterwards by `createMarketSystem`.
- **F-01 — bump gated on `newClose`.** Because `newClose` is true only on evening ticks, a spike rolled at any other phase produces a close update that never receives the bump (`market-system.ts:142-156`). The agent's "read the new close and sell into the spike" is therefore conditional on roll phase, which is not observable before the fact.
- **No close-price history.** `MarketState.lastClose` stores only `{ yearIndex, day }` (`src/farmbench/engine/markets.ts:7-10`), not the close prices themselves, so an agent cannot compare "new close vs prior close" from state; it must remember or infer it. [[lat.md/events-markets#Market report rhythm]]
- **Night report steps can move the close.** `advanceMarketRhythmNight` runs in `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:54,122`) after the markets tick and multiplies current prices by a report step (`src/farmbench/engine/market-rhythm.ts:78-114`); dispatcher sessions inject `marketRhythm` state by default (`src/farmbench/runner/dispatcher.ts:364-378`), so the bumped close can be further moved at Night without any event label.

## How to fix

1. Pass active events (and their magnitudes) into `stepMarketPrices` so the event-adjusted close is produced in one place; delete the post-step multiplier in `market-system.ts`.
2. Remove the `newClose` dependency for the event term so a spike rolled in any phase affects the next close (or constrain rolls to evening).
3. Persist a bounded `closePricesCents` snapshot on `lastClose` so the agent can diff new vs prior close, and surface it through `get_market_prices`.

## Evidence

Source-verified: `engine/markets.ts:7-10,253-322`; `engine/market-system.ts:135-156`; `engine/finance-system.ts:54,122`; `engine/market-rhythm.ts:78-114`; `runner/dispatcher.ts:364-378`. Runtime probe unavailable (F-10).
