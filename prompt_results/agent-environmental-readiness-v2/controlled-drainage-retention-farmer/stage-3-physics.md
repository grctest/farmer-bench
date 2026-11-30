# Stage 3 — Physics

**Verdict: Fully wired — retention changes soil water on the very next tick.**

## Design intent

`lat.md/weather.md#Per-field weather and soil settlement` states weather reaches soil at quarter-day scale and `updateSoilWithFlux` is the sole writer of tile drainage to soil water, with `controlledDrainageRetention` modulating drainage.

## What works

- [source-verified] `settleFieldWeatherAndSoil` computes `drainageRetentionFactor = controlledDrainageRetention(field.drainage, clock.day)` (`agronomy-field-weather.ts:253-256`) and passes it both to `tileDrainageForSoilWater` (`:257-265`) and `updateSoilWithFlux` (`:266-272`).
- [source-verified] `tileDrainageForSoilWater` (`tile-drainage.ts:222-238`) raises the effective field-capacity threshold by the retained share and caps drainage with `dailyTileDrainageMm`, which reads the derated `effectiveDrainageCoefficientMmPerDay` (`:199-214`) — so both "less capacity" and "later onset" apply.
- [source-verified] One `DRAINAGE_NIGHT` notice reports the applied depth once per field-night (`agronomy-field-weather.ts:276-294`).
- [runtime-probed] Controlled outlet: 12 mm/day design → 7.8 mm/day effective at 30 days; the retained share is 0.60.

## What is broken or missing for the agent

- [source-verified] Nothing dead here; the prompt's suspected "retention published but not consumed by the field weather tick" does **not** reproduce (see Now resolved).

## How to fix

- No physics fix required. Optionally expose the applied `tileDrainageMm` and retention factor in the field observation for post-hoc verification (D-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: effectiveDrainageCoefficientMmPerDay and tileDrainageForSoilWater are live on the next tick.
