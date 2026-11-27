# Stage 2 — Hammer inputs

Book, condition, hours, age and seeded noise all genuinely move the hammer; there is no guaranteed book value. This is the strongest part of the lens and is live from one engine pricer.

## What works

- `auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:1181-1234`) multiplies `bookCents` by `conditionFactor = condition/100` (`:1210`), `hoursFactor = 1/(1+hours/4000)` (`:1211`), `ageFactor = max(0.4, 1 − machineAgeYears×0.04)` (`:1212-1215`, `machineAgeYears` at `:1111-1117`) and `(1+noisePct)` from the isolated `machinery.auction` RNG stream (`:1216-1224`).
- Settlement supplies `bookCents = fullConditionValueCents(machine)` (`src/farmbench/tools/registry/machinery-auction.ts:179`), so the old fallback that re-applied condition to already-scaled opening-fleet resale is gone (v1 F-01/F-04 fixed).
- Input validation rejects unsafe book, condition, hours, seed, machine id and day (`:1192-1209`), so the pricer fails closed on bad state.
- Both helper callers are production: `machinery-auction.ts:180-188` and `auctionHammerWithReserve` at `:189-198`; `observe-views.ts:499-508` uses the same helper for the (seed-mismatched) estimate.

## What is broken or missing for an AI agent

- **Settlement-day noise.** The RNG coordinate uses `state.clock.day` at settle time (`machinery-auction.ts:186-187`) while `listing.listedDay`/`listedYearIndex` are stored at `:98-99` but never used at settle. An agent that waits after listing silently gets a different hammer.
- **Condition is applied once here but the NAV bucket does not depreciate hours/age** (`scoring.ts:384-386`), so the hammer-to-NAV reconciliation is unclear (Stage 4/8).
- No read tool returns the noise draw before listing; the only estimate is the observation slice with the wrong seed.

## How to fix

- Use `listing.listedDay`/`listedYearIndex` as the RNG coordinate (or publish an `auctionSaleDay` and state in the tool description that the quote is seed+day+machine specific).
- Pass the run seed to the observation hammer estimate so the published noise matches settlement.

## Evidence

Source-verified: `machinery.ts:1087-1117,1181-1234`; `machinery-auction.ts:98-99,174-198`; `observe-views.ts:499-508`; `scoring.ts:384-386`. Runtime probe unavailable (F-07).
