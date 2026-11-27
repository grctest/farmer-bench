# Stage 2 — Seeded daily path

Intent: `stepMarketPrices` must produce a deterministic, mean-reverting path under a fixed seed across repeated runs (`lat.md/events-markets#Markets and prices`, `lat.md/simulation#Determinism`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` before dispatch). Source-verified below; no runtime price series was reproduced.

**Source symbols inspected:** `stepMarketPrices` (`engine/markets.ts:460-534`), `seasonalMarketFactor` (`:433-457`), `normal`/`rngPhaseCoordinate` (`:479-487`, `:509-517`), `createMarketSystem` (`engine/market-system.ts:198`; caller `engine/systems.ts:206`), nightly step (`market-system.ts:224-240`).

- The step is evening-only (`markets.ts:473`) and idempotent per `(yearIndex, day)` (`:474-476`); randomness is drawn from `normal(seed, 'markets', day, rngPhaseCoordinate(...), ...)`, i.e. seed/day/phase-keyed, not from a mutable RNG stream — repeatable across runs with the same seed.
- Mean reversion coefficient is `DAILY_MEAN_REVERSION = 0.12` (`:370`); deviation is `(1 − 0.12) × priorDeviation + commonShock + cropShock` (`:518-526`), so a pulse decays rather than compounding.
- The nightly caller is live: `createMarketSystem` steps prices on each tick when `clock.phase === 'evening'` (`market-system.ts:224-240`), and `systems.ts:206` registers the market system in the standard system set.

**Verdict:** `works` — deterministic, mean-reverting, nightly-stepped in source. Runtime repeatability not probed here.

**Findings:** F-04.
