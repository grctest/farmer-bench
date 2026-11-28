# Stage 3 — Persistence: wet/dry persistence and whiplash suppression across years

Purpose: confirm multi-year runs are coherent rather than an independent label per year. **Verdict: suppression works for dry/wet only; heat/cool swings escape it.**

## Design intent

`lat.md/weather.md#Climate regimes`:37-41 frames regimes as multi-year baselines; `lat.md/information-programs.md#Information dating`:47 covers the bounded history an agent reads.

## Source verification

- `calibrated-weather.ts:86-109` defines `WeatherRegime = wet|normal|dry` and `isWhiplashSequence` for dry/wet/dry and wet/dry/wet triples; `coherentRegimeSequence` at `:110-123` substitutes `normal` on detection `[source-verified]`.
- `weather.ts:1032-1045` `advanceClimateState` calls `isWhiplashSequence` on mapped labels and picks a neutral successor when detected, rolling expired regimes into `history` `[source-verified]`.
- `weather.ts:864-870` maps heat and cool to `normal`, so a drought→heat→wet run has labels dry→normal→wet and is not flagged (M3) `[source-verified]`.

## What works

Wet/dry persistence and classic drought-flood whiplash are deterministically suppressed, and the resulting regime runs into bounded history.

## What is broken or missing for an AI agent

- **M3:** heat/cool regimes carry large `temperatureDeltaC` values (+2.5/−2) but are invisible to the coherence check `[source-verified]`.
- **H2:** the named sequence API is not the one used, so a test of `climateRegimeSequence` cannot certify live behavior `[source-verified]`.

## How to fix

Include heat/cool intensity in the mapping or add an amplitude-based suppression on consecutive deltas, and unify the caller. See `findings-and-fixes.md` M3, H2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
