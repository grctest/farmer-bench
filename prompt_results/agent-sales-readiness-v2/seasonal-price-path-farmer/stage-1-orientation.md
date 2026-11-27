# Stage 1 — Orientation

Before attempting a sale the agent needs a tool that exposes the seeded evening-close path and a current quote tied to a saleable lot, plus a prompt-level signal that `sell_spot` is the lever.

## What works

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:746`) and `get_market_offers` (`:1324`) are registered public reads of `state.market.pricesCents` and channel offers. `[[lat.md/events-markets#Markets and prices]]`
- The default observation now publishes a `saleableLots` slice with `basePriceCentsPerUnit`, `grade`, `netQuoteCentsPerUnit` and `enablingTool:'sell_spot'` (`src/farmbench/engine/observe-views.ts:325-375`), so a text-only agent sees an engine quote beside the lot it can sell.
- `PROFIT_OPPORTUNITIES` includes a `sell_spot` entry labelled "Sell a graded lot at the engine spot quote" with relevance 18–28 when a lot exists (`src/farmbench/engine/profit-opportunities.ts:308-313,645-650`). `[[lat.md/tools#Observations]]`
- The prompt names the tool, its phase and engine-controlled pricing (`src/farmbench/providers/prompt.ts:107-121`).

## What is broken or missing for an AI agent

- There is no `pricePath`, `daysToPulse` or seasonality alert: `buildObservation` has no seasonal slice (the only market-rhythm projection is `marketReport:{enabled,appliedReports}` at `src/farmbench/engine/observe.ts:1305-1312`), and alert assembly carries generic events plus `marketRhythmAlerts` but no pulse source (`observe-views.ts:1676-1683,1786`).
- The agent can read the current quote but not *when the pulse peaks*; identifying pre-harvest/harvest pulses requires reverse-engineering the hard-coded profile table (`markets.ts:180-260`).

## How to fix

- Add a bounded `pricePath` observation slice with `eveningCloseCents`, `daysToPreHarvestPeak`, `daysToHarvestPeak` and `expectedSeasonalFactor` derived from `[src/farmbench/engine/markets.ts#seasonalMarketFactor]`.
- Add a `pricePulseAlerts()` source with `enablingTool:'sell_spot'` and lift the `sell_spot` opportunity relevance when a pulse is within ~10 days of a saleable lot.

## Evidence

- `observe-views.ts:325-375`; `observe.ts:1305-1312`; `profit-opportunities.ts:308-313,645-650`; `registry/observe.ts:746,1324`; `prompt.ts:107-121`; `markets.ts:337-361`.
- Fixed-seed probe unrun: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`. All claims above are source-verified. See [findings-and-fixes.md](findings-and-fixes.md#F-07).
