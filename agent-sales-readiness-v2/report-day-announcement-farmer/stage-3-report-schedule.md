# Stage 3 — Report schedule

The calendar must define exactly four fixed days with bounded bands, and every published target must be a price the agent can actually trade.

## What works

- `MARKET_REPORTS` is a closed four-entry list: `planting_intentions` day 90 (corn/soy, 90 bps), `crop_progress` day 190 (corn/soy, 120 bps), `livestock_on_feed` day 210 (cattle/hog, 140 bps), `supply_demand` day 250 (corn/soy/wheat, 180 bps) (`market-rhythm.ts:17-32`).
- v1's "livestock report has no price key" gap is now substantially fixed: `DEFAULT_PRICE_PROFILES` includes `cattle` (150,000c) and `hog` (45,000c) entries with a comment naming this report (`src/farmbench/engine/markets.ts:248-259`), and `marketCrop` passes them through (`markets.ts:520-525`). `advanceMarketRhythmNight` therefore finds the keys and moves them (`:103-109`).

## What is broken or missing for an AI agent

- No sale path consumes a `cattle`/`hog` market quote: `send_to_processing` prices from `herd.avgWeightKg * 2.20462` and catalog product prices (`tools/registry/markets.ts:1026-1048`), not `state.market.pricesCents['cattle'|'hog']`. The day-210 step changes a number but cannot change livestock cash.
- Days 90 and 190 precede the corn/soy harvest window (≈ day 263+, `catalog/data/crops/corn.json:45-52`); day 250 still precedes it, and there are no opening grain lots or stands (`scenario.ts:110-137`). Wheat's day-186 harvest means day 190 could be tradable only if a winter-wheat stand existed at start, which it does not. `[[lat.md/events-markets#Markets and prices]]`

## How to fix

- Add `cattle`/`hog` sale paths that price from the engine market quote (or replace the day-210 report with a tradable crop report), and add a stored-grain carryover lot or retime at least two reports to/after harvest; assert in a seeded test that ≥2 reports per year are tradable with inventory on hand.

## Evidence

- `market-rhythm.ts:17-32,103-109`; `markets.ts:248-259,520-525`; `tools/registry/markets.ts:1026-1048`; `catalog/data/crops/corn.json:45-52`; `scenario.ts:110-137`.
- `[[lat.md/events-markets#Market report rhythm]]`; probe unrun (EIO).
