# Stage 5 - Yield and profit

Goal: a fixed-seed 365-day year makes texture-driven water physics consequential.

Status: **consequential; profit not demonstrated.**

## What works

- Texture water limits reach settlement: water stress caps `etWaterQualityFactor`
  (`src/farmbench/engine/agronomy.ts:179`), which folds into daily quality and harvested
  value; soil class separately scales planting yield potential
  (`src/farmbench/engine/crop-completion.ts:808`, `:1037`).
- Irrigation changes actual ET and therefore the ET-deficit yield factor, so spending water
  on a low-capacity texture is a real trade-off.
- Trafficability after rain gates operations, so texture changes when work can happen.

## What is broken or missing

- The profile water balance loses water (TEX-01), so leaching, ponding and stress are computed
  from an understated drainage depth - the settlement consequence of texture is distorted at
  the margin.
- Infiltration and profile drainage are nearly texture-blind in practice (TEX-02, TEX-03), so
  the "texture-aware" edge is mostly the capacity span, not the dynamic physics.
- The persona's published lens is a generic `soilLens` over `soil.waterMm + N`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:811`-`816`), not a texture
  counterfactual, and the reference year is unprofitable on all published seeds
  (`README.md:3`). No committed artifact shows that a texture-aware strategy outearns a
  naive one.

## Fix

Fix TEX-01 first, then add a paired counterfactual (e.g. loam field managed by available-water
thresholds versus a fixed calendar) on a fixed seed and publish the NAV delta. Keep the
existing lens hashes unchanged.

Positive regression: a measured, reproducible texture-management delta.

Negative regression: all existing reference attempts keep their hashes.
