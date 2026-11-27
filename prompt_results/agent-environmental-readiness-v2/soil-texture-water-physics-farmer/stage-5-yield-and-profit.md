# Stage 5 — Yield and profit

**Question:** does a fixed-seed 365-day year make texture-driven water physics consequential? **Verdict: partial — yield mechanics are wired; profitability and counterfactual proof are not.**

## Design intent
`lat.md/crops.md#Yield and harvest` defines biological yield = potential × cumulative quality, with water/Ky factors; `lat.md/scoring.md#NAV and outcomes` and `README.md` define NAV/profit checks; `CHANGELOG.md` Unreleased claims per-lens NAV counterfactuals.

## What works
- Water stress and stage Ky overlay reach `advanceFieldCrop` quality each tick (`src/farmbench/engine/agronomy.ts:1138-1203`), and `biologicalYield = potential × dailyQualityProduct` (`src/farmbench/engine/yield.ts:27-33`). Soil class ceiling multiplies potential at planting (`crop-completion.ts:577`; `yield.ts:17-24`).
- Soil water/nutrient state is priced into NAV through `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:270-368`), and a `soil_fertility` lens counterfactual exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13,36-49`).
- Two fixed seeds are profitable in the published reference year (seeds 2 and 3; `docs/reference/scripted-year-baseline.json`).

## What is broken for an AI agent
- **Seed 1 (the prompt's example) is unprofitable**: `profitCents: −470,673`, `profitable: false` (`docs/reference/scripted-year-baseline.json`). The persona cannot demonstrate a profitable texture-aware year on that seed.
- **No texture/physics counterfactual.** `ENVIRONMENTAL_LENSES` has `soil_fertility` (N/P/K pools) but no texture, field-capacity, infiltration or water-stress lens; no seeded proof that a texture-aware strategy beats a texture-blind one.
- Because infiltration is dead (stage 2), texture affects only storage/stress, not rain entry, so two textures under the same weather differ far less than the design intends — weakening the yield consequence the persona is supposed to exploit.

## How to fix
1. Publish at least one profitable fixed-seed reference year for the texture lens (rebalance fixed costs/revenue or use a profitable published scenario) and enforce the profitability floor.
2. Add a `soil_texture_water` counterfactual lens (sand vs clay under identical weather) with a NAV band, and a driver that times irrigation from the texture-derived water budget.
3. After stage 2/4 fixes, assert a seed where sand and clay fields have materially different water stress, irrigation spend and settled yield.
