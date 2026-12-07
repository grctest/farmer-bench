# Stage 4 — Drainage interaction

Tile drainage changes waterlogging and the timing of N loss.

## What works

- `dailyTileDrainageMm` caps drainage by the effective design coefficient after condition, blowout, blocked outlet and outlet control (`src/farmbench/engine/tile-drainage.ts:206-221`).
- `tileDrainageForSoilWater` is the live seam: `updateSoilWithFlux` takes `tileDrainageMm` and is the sole writer of tile drainage to soil water (`src/farmbench/engine/soil.ts:547-559`; [[weather#Field weather]]).
- Denitrification reads the **pre-drain** WFPS (`src/farmbench/engine/soil.ts:572-604`), so drainage lowers the waterlogged period that drives loss, and leaching is computed from the actual `drainage` depth (`:605-610`). Installing or repairing tile therefore changes both saturation and loss.
- `drainedWaterloggingFactor` improves yield conditions (`src/farmbench/engine/tile-drainage.ts`, [[land-water#Drainage]]).

## What is broken or missing for an AI agent

- The nitrogen-balance read substitutes `effectiveDrainageCoefficientMmPerDay` for actual drainage when a tile record exists (`src/farmbench/tools/registry/observability.ts:2658-2665`), so it reports leaching for a hypothetical full-capacity drain day rather than the water actually removed. A dry day with installed tile reads the same leaching as a soaked one. (High, part of F-2.)

## What is live

The drainage→soil-water→WFPS→denitrification chain is real and consumes the persisted drainage asset state.
