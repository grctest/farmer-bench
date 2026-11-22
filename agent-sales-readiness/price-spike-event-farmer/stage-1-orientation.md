# Stage 1 — Orientation

Before selling, the agent needs to see that an event is active and read the current evening close. The read surface is partly healthy: `get_events` / `get_events_summary` expose recorded events with stage and magnitude, and `get_market_prices` returns the full market state including prices. But `buildObservation` carries no price field and no spike-aware alert or enabling tool, so the agent must know to call a separate tool and cannot see *why* a price moved.

## What works

- `get_events` and `get_events_summary` are live read-only tools (`src/farmbench/tools/registry/events.ts:18-62` and `:66-90`) that call `summarizeEventBreadth` (`src/farmbench/engine/events-breadth.ts:139`), returning `eventId`, `stage`, `magnitude`, `severity` and `affectedSystems` for recorded events. `price_spike` is in the catalog with `affected_systems: ['markets']` (`src/farmbench/catalog/data/events/events.json`), so it surfaces here once rolled. [[lat.md/events-markets#Events]]
- `get_market_prices` is a phase-`*` read (`src/farmbench/tools/registry/observe.ts:743-752`) that returns `state.market` verbatim, including `pricesCents` and `lastClose` — this is the observable evening close the persona needs. [[lat.md/events-markets#Markets and prices]]
- `buildObservation` does surface active events as alerts (`src/farmbench/engine/observe.ts:881-892`) and a per-day event list (`:1023-1039`), so a spike that rolled this tick is visible in the aggregate observation. [[lat.md/tools#Observations]]
- `manage_markets action=calendar|bid` exposes report days and a noisy daily cash bid (`src/farmbench/tools/registry/market-rhythm.ts:20-60`, `src/farmbench/engine/market-rhythm.ts:132-149`), giving secondary price context, though `cashBidCents` is noisy and is not the settlement quote. [[lat.md/events-markets#Market report rhythm]]

## What is broken or missing for an AI agent

- **No price in the observation.** `buildObservation` (`src/farmbench/engine/observe.ts:667`) has no `pricesCents`/close field; a text-only agent that only reads `get_observation` sees the event name but not the new price it is supposed to sell into. [[lat.md/tools#Observations]]
- **No enabling tool on the event alert.** The event alert at `src/farmbench/engine/observe.ts:885-892` carries only `id`, `kind`, `message` (event name), `severity` and `expiresAtTick` — no `enablingTool`, no magnitude, no "sell into this" cue. Contrast `pendingInputs`/work-order alerts that name `activate_work_order`.
- **No spike opportunity.** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-300`) and `visibleProfitOpportunities` (`:526-540`) contain forward/futures/market-rhythm entries but no `sell_spot`-into-spike lever, so the up-to-four opportunity slice never teaches this strategy. [[lat.md/tools#Observations]]
- **Alert lifetime mismatch (F-06).** `activeEvents` uses `expiresAtTick >= clock.ticks` (`observe.ts:883`) while `isEventActive` uses `tick < expiresAtTick` (`events.ts:38-39`); for a 1-tick `price_spike` the alert lingers one tick past the window in which the bump logic considers it active.
- Fixed-seed runtime confirmation unavailable (see README, F-10): the seed-1 event/price sequence was not reproducible in this environment.

## How to fix

1. Add a `marketPrices`/`eveningClose` slice to `Observation` and populate it in `buildObservation` (`src/farmbench/engine/observe.ts:667`), so the agent sees the current close alongside events.
2. Extend the event alert at `observe.ts:885-892` with `magnitude`, `affectedSystems`, the current quote for affected crops and `enablingTool: 'sell_spot'` (with `get_market_prices` as the read prerequisite).
3. Add a `price_spike_sale` opportunity to `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16`) gated on an active `price_spike` and a saleable inventory lot, with `tool: 'sell_spot'`.
4. Align the alert expiry predicate with `isEventActive` (`events.ts:38-39`).

## Evidence

Source-verified: `tools/registry/events.ts:18-90`; `tools/registry/market-rhythm.ts:20-60`; `engine/market-rhythm.ts:132-149`; `engine/observe.ts:667,881-892,1023-1039`; `engine/profit-opportunities.ts:16-300,526-540`; `engine/events.ts:38-39`; `catalog/data/events/events.json`. Runtime dispatcher probe unavailable (environment EIO), see folder README and F-10.
