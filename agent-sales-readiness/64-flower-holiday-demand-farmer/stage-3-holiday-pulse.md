# Stage 3 — Holiday pulse

`seasonalMarketFactor` must place a flower-specific holiday pulse into the quoted close on the documented days. It places generic harvest/pre-harvest pulses, and only for profiled crops.

## What works

- `seasonalMarketFactor` (`markets.ts:351-375`) is the single seasonality authority, called from `stepMarketPrices` for the prior close (`:421-425`) and the target close (`:438-440`), and from `futuresQuoteCents` (`:489-494`).
- The published shape is deterministic from the profile: `preHarvestDistance`/`harvestDistance` (`:365-369`), Gaussian pulses `exp(-0.5×(distance/45)²)` and `exp(-0.5×(distance/36)²)` (`:370-371`), combined as `1 + PRE_HARVEST_PREMIUM(0.04)×pre - HARVEST_DISCOUNT(0.10)×harvest` (`:289-290,372-374`).
- Profiles carry per-crop `preHarvestPeakDay`/`harvestPeakDay` (`markets.ts:194-274`), so a flower row could define its own pulse days without new math.

## What is broken or missing for an AI agent

- **No flower-specific holiday pulse exists.** The keyword sweep finds no `holiday` string in source/docs. A flower crop would get the same two generic Gaussians (or no factor at all, because `seasonalMarketFactor` throws at `:363`).
- No pulse days are published for flowers: `DEFAULT_PRICE_PROFILES` (`:194-274`) has no flower row and the catalog has no `sunflower_flowers` crop with provenance.economics.
- The only event-driven spike is `price_spike` (`market-system.ts:218-269`), a bounded multiplier on the whole market, not a dated flower demand pulse.
- `MARKET_REPORTS` (`market-rhythm.ts`) is a notice cadence on a separate `markets.report` stream (`lat.md/events-markets.md:37-41`); it does not create a flower pulse and would be advisory-only for this persona.

## How to fix

1. Add a flower profile with `holidayPulseDays` and an explicit amplitude, and extend `seasonalMarketFactor` (`markets.ts:351-375`) to sum that pulse alongside the pre-harvest/harvest terms.
2. Register the new days/amplitude in `catalog/provisional.ts#PROVISIONAL_REGISTER` and expose them through a price-observation tool.
3. Ensure the pulse reaches `stepMarketPrices` through `:424,440`, not just a notice.

## Evidence

- `src/farmbench/engine/markets.ts:289-290,351-375,421-440`; `engine/market-system.ts:218-269`; `engine/market-rhythm.ts#MARKET_REPORTS`; `lat.md/events-markets.md:37-41`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then evaluate `seasonalMarketFactor('sunflower_flowers', <holiday-day>)`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `TypeError: crop sunflower_flowers has no market price profile` at `markets.ts:363`. [[lat.md/events-markets#Markets and prices]]
