# Stage 2 - Hammer inputs

Question: trace `auctionRealisedGrossCents`; do book, condition, hours, age and seeded noise all move the hammer?

## What works

`auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:2035-2100`) computes:

`grossCents = bookCents x conditionFactor x hoursFactor x ageFactor x (1 + noisePct)`

- **book**: caller-supplied `bookCents` (validated non-negative safe integer); settlement passes `fullConditionValueCents(machine)`.
- **condition**: `clamp(condition,0..100)/100`.
- **hours**: `1 / (1 + engineHours / AUCTION_HOURS_SCALE)` with `AUCTION_HOURS_SCALE = 4000`.
- **age**: `max(AUCTION_MIN_AGE_FACTOR, 1 - ageYears * AUCTION_AGE_DEPRECIATION_PER_YEAR)` with `AUCTION_MIN_AGE_FACTOR = 0.4` and 4%/year; age comes from `machineAgeYearsAt` (calendar if an acquisition date is stamped, else hours/1000).
- **seeded noise**: one `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,'auction','machine',machineId), 0)` draw mapped to ±`AUCTION_MARKET_NOISE_PCT` (10%).

Every input is validated (book, condition, hours, non-empty seed/machine id, day 1..365), and every factor is bounded, so the hammer is a safe integer >= 0.

## What is broken or missing

- No input is decorative: all five factors are in the returned formula, and the result is the value the reserve and settlement use.
- The hammer omits the 25% used-sale haircut that the direct-sale quote applies (`realisticResaleValueCents`, `machinery.ts:618-640`), so the two outlets disagree on value. See FB-49-02.

## Fix

See FB-49-02 (document the channel spread or align the haircut).
