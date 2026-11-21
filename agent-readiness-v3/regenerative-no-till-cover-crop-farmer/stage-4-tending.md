# Stage 4 — Tending

"With no livestock, can the agent tend the cover through nutrient uptake and amendment factors without grazing being required?"

## Intended behavior

`lat.md/crops.md#Soil amendments and biologicals` says `amendmentUptakeFactor` multiplies crop quality, `amendmentWaterFactor` prices water holding, and `amendmentNitrogenCredit` reports a slow-release N credit, all returning neutral values with no active record. `lat.md/nutrient-herd-detail.md#Uptake shapes` says crop uptake follows stage-shaped beta curves (`cropUptakeShapes`, `CropUptakeBaseline`). `lat.md/crop-operations.md#Nutrient uptake and settlement` says `applyCropNutrientUptake` draws nutrients during growth and `settleCropNutrientsAtHarvest` removes them at harvest. The persona explicitly does not run livestock, so `graze_cover_crop` must be optional, not required.

## What works now (verified, seed 1)

- Amendment factors are live in settlement: `agronomy.ts` applies `amendmentUptakeFactor(field, clock)` into `physicalQualityRaw` (`:864`) and the result is clamped to `[0,1]` at `:885` (closes v1 RN-2), and `amendmentWaterFactor` is priced into the water balance. Probe: after 40 days the crop was still advancing (`stage: 'emergence'`) with no crash from mycorrhizal 1.12 or compost.
- The slow-release N credit is now genuinely amortized: `amendmentNitrogenCreditPerTick` divides each profile's catalog credit by `persistenceDays * 4` (4 ticks/day), so one application can bank at most its published credit over its whole window (`src/farmbench/engine/crop-nutrients.ts:25-49`), applied through `applyNutrientFlux` at `src/farmbench/engine/agronomy.ts:641-652`. This closes v2 RN-14 (soil-N inflation ~90x). Probe: a bare field with only compost applied and advanced 60 days held nitrate at 35 kg/ha (no runaway), and `lat.md/agent-readiness.md:23` records the fix.
- Nutrient uptake still flows through the canonical invariant-preserving flux; the crop stand continued to accrue GDD and quality without throwing the v1 `soil nitrogen or physical pools are invalid` error.
- `graze_cover_crop` is now advertised only to farms with a herd: the tool entry has `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` (`src/farmbench/tools/registry/intercropping.ts:50-51`). This closes v2 RN-10's headline gap. Grazing is not required: `terminateIntercrop` works standalone (stage 5 probe).
- Scouting / pest pressure and weed seedbank settlement continue in the per-tick pass independent of any cover action (`src/farmbench/engine/agronomy.ts:690-709`).

## What is broken / missing now

- **RN-10 residual / unit mismatch (Low, out of path for this persona):** `grazeCoverCrop` compares available forage `available <= RESIDUAL_MIN_CM * 100` and consumes `available - RESIDUAL_MIN_CM * 100` (`src/farmbench/engine/intercropping.ts:179-186`), mixing kg/ha with a centimetre residual constant. Not exercised by a no-livestock persona; fix for completeness.
- The amortized N credit is silent to the agent: the simulation applies ~0.0123 kg N/ha per tick for compost, but no tool surfaces that rate (see RNV-4 / stage 3), so an agent cannot verify the benefit it paid for.
- Note: in this persona's probe, the default `createRun({seed:'1'})` state actually contains one herd (`livestock.length === 1`), so `graze_cover_crop` remained listed; the availability predicate is verified in source, but a truly herd-less run would need to be constructed to observe it being hidden.

## Exact fixes

1. Fix the grazing residual unit comparison at `src/farmbench/engine/intercropping.ts:179-186`: compare forage in kg/ha against a kg/ha residual (e.g. a published `FORAGE_RESIDUAL_KG_HA` constant) rather than `RESIDUAL_MIN_CM * 100`.
2. Surface the amortized credit through `get_amendment_status` and a `get_observation` field summary (stages 1/3 fixes) so the took effect is legible to the agent.
3. Keep the `tier0-season-crash-fixes.test.ts` and `wave-c-regenerative.test.ts` suites green as regression guards for the clamp and the flux.
