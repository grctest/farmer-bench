# Stage 7 — Determinism

Seeded noise is reproducible for a fixed seed/stream/day/machine coordinate, and the engine pricer is single-source. However, the hammer is keyed to settlement day rather than listing day, and the observation estimate uses a different seed entirely.

## What works

- `auctionRealisedGrossCents` draws with `uniform(seed,'machinery.auction',day,rngPhaseCoordinate(yearIndex,'auction','machine',machineId),0)` (`src/farmbench/engine/machinery.ts:1216-1222`); RNG streams are isolated by seed/stream/day/phase/index ([[lat.md/simulation#Determinism]]; `src/farmbench/core/rng.ts#RNG_STREAMS`).
- Settlement supplies a stable `context.seed` (`src/farmbench/runner/dispatcher.ts:553`; `machinery-auction.ts:174-175`), so a repeat with the same seed/machine/day reproduces the same `grossCents` and `noisePct`.
- A settled listing cannot be settled twice: `status:'sold'` returns `AUCTION_CLOSED` (`machinery-auction.ts:131-137`), and `not_sold` returns `NEEDS_RELIST` (`:138-147`).

## What is broken or missing for an AI agent

- **Settlement-day RNG.** `machinery-auction.ts:186-187` passes `state.clock.day` at settle; `listing.listedDay`/`listedYearIndex` (`:98-99`) are stored but unused. Waiting changes the hammer with no published signal, so "same hammer settles twice" is false across days even with the same seed.
- **Observation seed mismatch.** `observe-views.ts:491` uses `energyWeatherSeedForState`, which falls back to a climate/field hash (`diversified-enterprises.ts:125-128`) because `runConfig.weatherSeed` is never assigned in `src/`. The agent's preview noise is a different draw from settlement's.
- No committed artifact reports the noise coordinate or a repeat-settle assertion, so reproducibility is source-verified only.

## How to fix

- Pin the RNG coordinate to `listing.listedDay`/`listedYearIndex` and publish `auctionSaleDay` in the listing result; document that a listing settles once.
- Pass the run seed into `buildObservation` (or into `energyWeatherSeedForState` via `runConfig.weatherSeed`) so estimate and settlement share the coordinate.
- Add a seed-1 unit test asserting identical `grossCents`/`noisePct` at list-preview and settle.

## Evidence

Source-verified: `machinery.ts:1216-1224`; `machinery-auction.ts:98-99,131-147,174-198`; `observe-views.ts:491`; `diversified-enterprises.ts:117-129`; `dispatcher.ts:553`; [[lat.md/simulation#Determinism]]. Runtime probe unavailable (F-07).
