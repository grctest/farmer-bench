# Stage 2 — Storm signal

Question: does a storm raise real blowout risk?

## Design intent

`lat.md/weather.md` defines storm-linked field hazards; `lat.md/land-water.md` defines tile blowout probability.

## What works (source-verified + runtime-probed)

- `tile-drainage.ts#tileBlowoutProbability` (`:451`) and `#stormTileBlowoutProbability` (`:503`) combine rain, wind, slope, tile condition, blocked outlet and age with a 0.95 cap.
- **Runtime-probed:** dry+windy 0.0284 vs storm 0.1632.

## What is broken / missing for an AI agent

- The nightly roll does not pass `yearsSinceInstall` (F-05), so the age term is always treated as zero in the live season even though the helper supports it.

## How to fix

Pass tile age into `stormTileBlowoutProbability` at the nightly call site.
