# Stage 2 — Weather signal

Daily radiation and wind are real, seeded, and now genuinely consumed by energy settlement — the v1 advisory-only seam is disproved. The critical residual defect is provenance: the settlement weather seed is derived from a `runConfig.weatherSeed` field that nothing in the runner ever writes, so the metered weather need not be the run's weather.

## What works

- `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts:319`) produces a daily `solarMj` and `windMs`; `weatherForRunDay` (`weather.ts:1465`) is the run-day lookup. [[lat.md/weather#Daily weather]]
- The tool reads weather through `weatherForRunDay` using `energyWeatherSeedForState(state)` (`src/farmbench/tools/registry/diversification.ts:126-148`), then passes season solar totals and a wind multiplier into settlement (`:139-152`).
- Wind uses seeded daily `windMs` via `windSeasonMeanMs` and the bounded `windResourceMultiplier` curve (`src/farmbench/engine/diversified-enterprises.ts:131-154`; `diversification.ts:143-148`), so wind revenue now varies with weather.
- Settlement result data echoes `solarMjSeasonTotal`, `windMultiplier`, `kwhGenerated` and `conditionFactor` (`diversified-enterprises.ts:812-822`), and each site stores its last-settled weather (`lastSettledSolarMjTotal`/`lastSettledWindMultiplier`, `:794-800`).

## What is broken or missing for an AI agent

- **F-01:** `energyWeatherSeedForState` prefers `state.runConfig?.weatherSeed` but otherwise hashes climate regime + field ids (`diversified-enterprises.ts:117-129`). A full `src/` grep finds no writer, so the seed is seed-independent and disconnected from the run's `weather` RNG stream. Metered revenue cannot vary across seeds and may not match observed weather.
- **F-04:** only days 1..`state.clock.day` are metered (`diversification.ts:139-148`; helpers at `diversified-enterprises.ts:661-679,140-154`), so early settlement silently truncates revenue toward the 40% floor (`:737-745`). No `daysMetred` or defer hint is published.

## How to fix

1. Publish the run seed on `runConfig.weatherSeed` in `createRun`/driver scenarios and test cross-seed revenue divergence.
2. Meter the full crop year once a site exists, or expose `daysMetred` plus a projected full-year `dry_run` preview.
3. Echo the seed actually used in settlement result data so the agent can reconcile it to observations.

## Evidence

`src/farmbench/engine/weather.ts:319,1465`; `src/farmbench/tools/registry/diversification.ts:126-152`; `src/farmbench/engine/diversified-enterprises.ts:117-154,661-679,687-824`. [[lat.md/simulation#Determinism]], [[lat.md/weather#Daily weather]] Probe unavailable (EIO), see F-09.
