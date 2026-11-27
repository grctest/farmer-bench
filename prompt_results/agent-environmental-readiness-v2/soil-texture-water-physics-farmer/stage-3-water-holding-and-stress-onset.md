# Stage 3 — Water holding and stress onset

**Question:** does available water between field capacity and wilting point drive real stress? **Verdict: works — this is the strongest part of the scenario.**

## Design intent
`lat.md/crops.md#Soil` says `waterStress` converts soil state into a growth limit; `lat.md/crops.md#Yield and harvest` prices stage-specific ET deficits with Ky; `lat.md/environmental-systems.md#Environmental readiness integration` says soil water/nutrient physics settle in a standard run.

## What works
- `plantAvailableWaterFraction` and `waterStress` use the texture-derived span `fieldCapacityMm − wiltingPointMm` (`src/farmbench/engine/soil.ts:334-339,565-572`). Initial water is `0.7 × fieldCapacityMm` (`:201`).
- The live agronomy tick feeds `1 − waterStress(cropNutrients.soil)` as the legacy water channel into `etWaterQualityFactor`, overlaying `etDeficitYieldFactor` with stage-specific Ky (`src/farmbench/engine/agronomy.ts:108-133,1138-1149`; `src/farmbench/engine/yield.ts:167-254`). Telemetry `waterStressKyStage`/`etDeficitFactor` is exposed (`agronomy.ts:1182`; `observability.ts:307-308`).
- Water/nitrogen process fluxes (denitrification from pre-drain WFPS, leaching) settle in `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:491-534`), so texture-driven saturation does change N loss where WFPS is high enough.
- `soilClassYieldMultiplier` (grading class, not texture per se) is applied at settlement via `yieldPotential` (`src/farmbench/engine/crop-completion.ts:485,577`; `src/farmbench/engine/yield.ts:17-24`).

## What is broken / missing for an AI agent
- Stress is real but **not attributable to texture through the tools**: the agent sees `soilWaterMm`, WFPS and `etDeficitFactor` but not `fieldCapacityMm`/`wiltingPointMm` (stage 1), so it cannot compute the available-water fraction itself.
- With no texture-limited infiltration (stage 2), the *input* side of the water balance is texture-blind even though the *storage* side is texture-aware; the agent cannot plan around faster-draining sand vs water-holding clay.
- Probe: seed-1 loam waterMm peaks 139 mm (FC 200, WP 80) → PAW ≈ 0.49 → water stress ≈ 0.51 at the wettest point; the stress signal exists, so this stage is functional, not inert.

## How to fix
1. Expose `plantAvailableWaterFraction`, `waterStress` and the FC/WP span in `get_field_status` so the agent can see *why* stress is rising.
2. Once stage 2 is fixed, add a seeded counterfactual showing different textures produce different stress onset dates and yield under the same weather; publish the NAV delta.
