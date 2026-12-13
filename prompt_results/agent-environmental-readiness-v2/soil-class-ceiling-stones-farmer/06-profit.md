# Stage 6 - Profit

Goal: a fixed-seed 365-day year makes inherent soil grading consequential regardless of
management.

Status: **consequential, but not demonstrated profitable.**

## What works

- Class, compaction, stones and lime each reach harvested value on the whole-field path
  (`class` at planting, the other three through `soilGradingQualityFactor` at harvest,
  `src/farmbench/engine/crop-completion-harvest.ts:700`-`730`).
- The levers have real costs and recoveries: stone picking is a priced work order, lime is a
  priced input, deep ripping and controlled traffic change the compaction term, and soil
  tests clear stale lime.
- The drag is bounded and disclosed: class is a fixed ceiling, compaction floors at 0.75, and
  stale lime costs 3%.

## What is broken or missing

- **The zoned path bypasses the class ceiling** (SOC-01, stage 2), so the central premise -
  a ceiling no management can erase - is false for the default zoned planting shape.
- The persona's published lens (`fieldLens` over `field.stoneLoad + soil N`, arms
  `clean`/`stony`, `lifecycle-drivers-environmental.ts:817`-`822`) never exercises class
  ceiling or stale lime, so no committed artifact measures the grading edge.
- The reference year is unprofitable on all published seeds (`README.md:3`), so a
  grading-aware strategy's profit is unsupported.

## Fix

Fix SOC-01, then add paired lenses for (a) class A versus class C on the same seed and (b)
stale versus fresh lime, publishing the NAV deltas. Mark any band that cannot be measured as
unmeasured rather than implying a payoff.

Positive regression: class and lime effects are evidenced and reproducible.

Negative regression: the existing `stoneLoad + N` lens keeps its hash and delta.
