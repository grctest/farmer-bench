# Stage 3 — GDD accumulation

**Verdict: Functional for thermal time, not for light.**

## Design intent

`lat.md/crops.md#Crop development` expects each day to add heat units from actual temperature with the right base and upper cutoff.

## Traced caller chain

`dailyWeather.tMinC/tMaxC` → `gddForDay` → `effectiveGddForDay` → `stand.gddAccrued` → `stageForGdd`.

## What works (evidence)

- [source-verified] `gddForDay` uses `min(tMax,upper)`/`max(tMin,base)` with a bounded shift (`phenology.ts:407-430`).
- [source-verified] `quarterlyCropGdd`/`createAgronomySystem` step stands nightly from real weather.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No solar term: `solarMj` is read only by `diversified-enterprises.ts#solarEnergyKwh` and observation.
- [source-verified] `effectiveGddForDay` applies vernalization + clamped photoperiod but no radiation modifier.

## How to fix

- Add a bounded, catalog-declared solar modifier from `amesSolarAnchorGapMj` consumed by `effectiveGddForDay` or `dailyQualityProduct`, isolating the weather RNG stream.
