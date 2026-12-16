# Stage 7 - Determinism

- Status: **works**, with one parity caveat.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/core/rng.ts#uniform`, `#rngPhaseCoordinate`, `#RNG_STREAMS` (`machinery.auction`), `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (1976-1984).

## What works

The hammer noise is a stateless draw:

```
uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,'auction','machine',machineId), 0)
```

No mutable RNG state is consumed, so re-running settlement for the same seed, day, year and machine yields the identical hammer; settling twice is prevented by the listing status (`sold`), and a replay of the same call cannot double-post cash. Draws are stream-isolated from weather, markets and every other domain.

## What is broken

- The day in the coordinate is the **settlement** day, so the "market-day noise" is chosen when the agent settles, not when it lists; an agent can settle on a different day to redraw the noise. There is no persisted auction day (`listedYearIndex`/`listedDay` are written at `machinery-auction.ts:110-111` but never read).
- The observation estimate uses `energyWeatherSeedForState(state)` instead of the run seed, so the deterministic estimate is deterministic but not equal to the deterministic settlement.

## Fix

Key the noise on the listing id and the persisted listed day (not the settlement day), and pass the run seed to the observation estimate.
