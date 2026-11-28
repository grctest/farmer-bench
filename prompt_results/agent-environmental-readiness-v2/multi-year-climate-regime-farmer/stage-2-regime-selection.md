# Stage 2 — Regime selection: is the year's regime drawn from a catalog and a coherent sequence?

Purpose: confirm the regime is not a random one-off label. **Verdict: catalog-backed and deterministic; sequence helper is unused.**

## Design intent

`lat.md/catalog-domains.md#Registers and realism data`:15 and `lat.md/weather.md#Climate regimes`:37-41 describe the climate catalog and regime kinds (wet/dry/heat/cool/neutral/variable).

## Source verification

- `catalog/climate.ts:9` `loadClimateCatalog` loads `catalog/data/climate/regimes.json`; `catalog/loader.ts:247` and `engine/systems.ts:53,92,106,169` wire it into live runs `[source-verified]`.
- `weather.ts:955-1005` `climateRegimeStateForYear` picks the catalog definition by kind and uses `min_years`/`max_years`, precipitation multiplier, temperature delta and season shift from it `[source-verified]`.
- `weather.ts:880-900` `climateRegimeSequence` maps raw draws through `climateToWeatherRegime` → `coherentRegimeSequence` → `weatherToClimateRegime`, but has no caller (H2) `[source-verified]`.

## What works

Year 0 is regime-labelled from the catalog; regime kind, duration, severity and definition are persisted in `state.climate`. Draws use seeded `uniform` coordinates, so a fixed seed replays.

## What is broken or missing for an AI agent

- **H2:** the coherent sequence function is dead code; `advanceClimateState` suppresses whiplash inline instead `[source-verified]`.
- **M5:** the fallback `CLIMATE_REGIME_SHAPE.cool` disagrees with the catalog entry (1.1/−2/−4 vs 0.95/−2/−5), so catalog-less tests see different physics `[source-verified]`.

## How to fix

Make `advanceClimateState` use `climateRegimeSequence` (or a shared suppression helper) and add a catalog/fallback drift assertion. See `findings-and-fixes.md` H2, M5.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
