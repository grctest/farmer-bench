# Stage 2 — Seeded daily path

The agent assumes that the evening close it reads is reproducible under a fixed seed and mean-reverts rather than drifting arbitrarily. This stage is the strongest part of the chain: `stepMarketPrices` produces a seed-addressed, deterministic, mean-reverting close on every simulated evening, and unit tests pin the behaviour. The remaining caveat is that the reversion target is a hard-coded seasonal profile rather than a calibrated, provenance-backed one (see [stage 4](stage-4-price-profile-state.md)).

## What works

- `stepMarketPrices(state, seed, day, phase, yearIndex)` only mutates on `phase === 'evening'` and is idempotent for a given `(yearIndex, day)` via `lastClose` (`src/farmbench/engine/markets.ts#stepMarketPrices:253-269`), so a single close per day is guaranteed even though the market system runs every phase.
- All randomness is stateless and seed-addressed: a common shock and a per-crop shock are drawn with `normal(seed, 'markets', day, rngPhaseCoordinate(...), 0, stdev)` (`src/farmbench/engine/markets.ts:271-280,298-306`), and `normal` is a hash-based draw with no mutable state (`src/farmbench/core/rng.ts#normal:216-235`; [[lat.md/simulation#Simulation core#Determinism]]).
- Mean reversion is explicit: deviation from last close's seasonal target is damped by `(1 − 0.12)`, a stationary-variance correction is applied, and the new price is `round(target(day) * exp(deviation − σ²/2))` with a floor of 1 cent (`src/farmbench/engine/markets.ts#stepMarketPrices:281-315`).
- Unit tests verify evening-only stepping, seed determinism, `lastClose` identity, positive prices, seasonal band containment (~0.98–1.02 of target) and common-shock correlation (`tests/unit/engine/markets-finance.test.ts:34-85`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- `createMarketState` seeds `pricesCents` from `priceProfiles[].basePriceCents` (`src/farmbench/engine/markets.ts#createMarketState:192-223`), and scenario construction overrides those with crop-catalog base prices (`src/farmbench/engine/scenario.ts:328-336,422`).

## What is broken or missing for an AI agent

- **The path is deterministic but not proven-calibrated.** The volatility (`0.006` common, `0.012` crop), reversion (`0.12`), pulse widths and premium/discount sizes are module constants (`src/farmbench/engine/markets.ts:184-188`) with no entry in `PROVISIONAL_REGISTER` or `SOURCE_REGISTER`; the unit test's "catalog bands" are the same hard-coded 500c/1200c numbers (`tests/unit/engine/markets-finance.test.ts:55-85`). An agent cannot tell from the world whether the quoted 4% pulse is economically meaningful.
- **The reversion target can revert to hard-coded values.** Any caller of `createMarketState()` with no arguments (market-system fallback at `market-system.ts:129`, financial-lifecycle at `:77,150`, programs at `:1052`, and the observe/futures tools) produces a profile whose base prices are the hard-coded `BASE_PRICES_CENTS`, not the scenario's catalog-derived values. A path started from such a state is internally deterministic but disconnected from the crop catalog.
- **Only one close per day is observable after the fact.** `get_market_prices` returns the latest `MarketState` (`tools/registry/observe.ts:740-754`), not a history of closes; an agent that misses the evening observation cannot reconstruct earlier closes from the tool surface (the RNG draws are reproducible in principle but no history tool exists).

## How to fix

- Register the market constants (`market-base-price-*`, `market-daily-volatility-*`, `market-mean-reversion`, `market-pre-harvest-premium`, `market-harvest-discount`, `market-pulse-days-*`) in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`, and add them to the low-confidence coverage list checked by `assertProvisionalCoverage` (`src/farmbench/catalog/provisional.ts#assertProvisionalCoverage:899-910`). [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- Move base price/volatility/pulse parameters into the market catalog (extend `MarketCatalogSchema` at `catalog/schemas.ts:385-391`) and pass them into `createMarketState` from `scenario.ts:422`, eliminating no-argument fallbacks in live paths.
- Add a bounded `recentCloses` ring to `MarketState` and surface it through `get_market_prices`, so a pulse can be identified from observed history rather than from an unregistered constant.

## Evidence

`src/farmbench/engine/markets.ts#stepMarketPrices:253-322` (guard `:266-269`, reversion `:281-315`), `#createMarketState:192-223`, constants `:108-114,116-182,184-188`; `src/farmbench/core/rng.ts#normal:216-235`; `tests/unit/engine/markets-finance.test.ts:34-85`; `src/farmbench/engine/scenario.ts:328-336,422`; `src/farmbench/engine/market-system.ts:129`; `src/farmbench/engine/financial-lifecycle.ts:77,150`; `src/farmbench/engine/programs.ts:1052`; `src/farmbench/catalog/provisional.ts:52-836,899-910`; `src/farmbench/catalog/schemas.ts:385-391`. Runtime seeded probe unavailable (environment EIO), see folder README.
