# Stage 3 — Persistence

**Verdict: Wet/dry persistence real; heat/cool whiplash unchecked.**

## Design intent

`lat.md/weather.md#Climate regimes` expects wet/dry persistence and whiplash suppression to make multi-year baselines coherent.

## What works

- [source-verified] `advanceClimateState` (`weather.ts:1025-1077`) rolls expired regimes into bounded history and calls `isWhiplashSequence` to suppress dry-wet-dry / wet-dry-wet triples.
- [source-verified] `coherentRegimeSequence` and `WET_DRY_MARKOV` exist in `engine/calibrated-weather.ts:112-140`; `lat.md/weather.md:11` publishes the seasonal wet-after-wet/wet-after-dry bands.

## What is broken or missing for the agent

- [source-verified] `climateToWeatherRegime` (`weather.ts:878-883`) maps `heat` and `cool` to `'normal'`, and `isWhiplashSequence` (`calibrated-weather.ts:95-110`) only detects wet/dry triples — a drought -> heat -> wet swing (temperature +1.5 -> +2.5 -> -0.5) passes unchecked (M3).
- [source-verified] `WET_DRY_MARKOV` still carries a provisional-wording note (`calibrated-weather.ts:135`), so the persistence band is not confirmed as calibrated (L7).

## How to fix

- Map heat to a dry-like and cool to a wet-like intensity class (or add a consecutive `temperatureDeltaC` amplitude check in `advanceClimateState`); confirm the Markov source convention and remove the provisional note.

## Renewal (current source)

Stage is fully functional: `climateToWeatherRegime` (`weather.ts:917-918`) now maps `heat → dry` and `cool → wet`, so `advanceClimateState`/`isWhiplashSequence` suppress temperature-regime whiplash too. Former M3 is resolved; only the provisional Markov wording remains (F4).
