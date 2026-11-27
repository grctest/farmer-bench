# Stage 2: Weather signal

Status: **Real seeded solar/wind consumed by settlement, with a 40% flat floor.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/weather.ts:319` `dailyWeather` produces day-varying solar; Ames anchor 15.3 MJ in `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`.
- `src/farmbench/tools/registry/diversification.ts:53-67` `regimeWeatherForDay` wraps `weatherForRunDay` with `energyWeatherSeedForState` (`diversified-enterprises.ts:130-137`); `:211-223` passes 365 daily solar/wind readings to settlement.
- `src/farmbench/engine/diversified-enterprises.ts:732-745` sums daily solar with anchor-normalized fallback (`:719-725`). Weather moves cash only above the 40% floor (`:809-818`).
