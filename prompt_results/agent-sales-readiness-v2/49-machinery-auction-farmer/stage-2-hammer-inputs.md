# Stage 2 - Hammer inputs

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (1938), `#machineAgeYearsAt` (1843), `#machineAgeYears` (1828), `AUCTION_HOURS_SCALE`, `AUCTION_MARKET_NOISE_PCT`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`.

## What works

`auctionRealisedGrossCents` multiplies every documented input:

- book: `bookCents` (validated non-negative safe integer);
- condition: `conditionFactor = condition/100` (0..100 clamped);
- hours: `hoursFactor = 1/(1 + engineHours/4000)`;
- age: `ageFactor = max(0.4, 1 - ageYears*0.04)` where `ageYears` is calendar years from the persisted acquisition date via `machineAgeYearsAt`, or `floor(hours/1000)` when absent;
- seeded noise: `noisePct` from a `uniform` draw on the `machinery.auction` stream keyed by seed, day, year and machine id, drawn within ±10%.

Live callers: `settle_machine_auction` (`machinery-auction.ts:214`) and `get_auction_quote` (`quotes.ts:559`). `machineAgeYearsAt` is also read by the machinery status tool (`machinery.ts:825`, `:1606`) and the direct machine sale path (`machinery.ts:569-570`).

## What is broken

Nothing in the formula itself. The only divergence is that the observation caller supplies a different book, age and seed basis (see stage 1). A worn high-hour machine cannot realise its book value because hours and age factors are strictly ≤ 1.

## Fix

None required to the hammer formula; unify the caller inputs per stage 1.
