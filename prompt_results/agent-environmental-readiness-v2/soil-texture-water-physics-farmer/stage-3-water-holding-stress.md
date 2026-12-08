# Stage 3 - Water holding and stress onset

Question: does available water between field capacity and wilting point drive real stress?

## Design intent

`lat.md/crops.md` "Yield and harvest": stress is priced through stage-specific ET deficits (`WATER_STRESS_KY`, `etDeficitYieldFactor`), and `waterStress` converts soil state into a growth limit.

## What works

- `waterStress` (`src/farmbench/engine/soil.ts:667`) returns `1 - (water - wiltingPoint)/(fieldCapacity - wiltingPoint)`, clamped 0..1, so available water directly sets the index.
- The live settlement path uses the ET-deficit Ky model (`etDeficitYieldFactor`) which the docs identify as the authoritative water-stress multiplier.
- `waterStressKyDiagnostics` (`src/farmbench/engine/agronomy.ts:189`) publishes Ky and a stage-fallback flag for the agent.
- Wilting point and field capacity are persisted invariants (`assertSoilState`, `soil.ts:247`).

## What is broken or missing for an AI agent

- There are two stress readouts. `waterStress` is a simple available-water index used by automation, observation and a legacy agronomy term (`agronomy.ts:1942`), while settlement uses the ET-deficit path. They are not rival authorities: `etWaterQualityFactor` settles `min(legacyWaterQuality, ET-deficit factor)` (`agronomy.ts:166-180`), so the visible index can only cap the ET result. An agent still cannot see the composed factor.
- The relationship between `waterStress` and `etDeficitYieldFactor` is not published, so the agent cannot translate one into the other.
- Stress onset is per-tick; there is no "days until wilting point" projection.

## How to fix

- Publish `etDeficitYieldFactor` alongside `waterStress` in the same read, or retire the legacy index from the agent surface.
- Add a projected days-to-wilting-point from current water and ET0.
