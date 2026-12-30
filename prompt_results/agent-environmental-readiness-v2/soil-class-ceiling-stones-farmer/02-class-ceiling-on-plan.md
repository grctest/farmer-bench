# Stage 2 — Class yield ceiling on the crop plan

> Does the class cap apply to real settled yields rather than documentation only?

## What works

- **Single class authority.** `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` is the only class lookup. The values come from `catalog/data/realism/grading.json` via `SOIL_CLASS_YIELD_MULT` (with the published fallback).
- **Whole-field planting.** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` computes `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` (around line 835) and feeds it to `yieldPotential` (line ~1054), storing `yieldPotentialPerAcre` on the stand. `src/farmbench/engine/yield.ts#yieldPotential` multiplies `catalogMaxYield × soilClassMultiplier × plantingFitness × seedQuality × populationFactor`.
- **Zoned planting.** `src/farmbench/engine/crop-zones.ts#plantZone` computes `soilClassMultiplier = soilClassYieldMultiplier(validated.zone.soilClass ?? input.soilClass)` (lines 536–542) and stores `yieldPotentialPerAcre` on the zone stand. Opening zones inherit the parent field's class: `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` passes `soilClass` into every zone (lines 304–347), and `crop-zone-commit.ts#plant` commits through `zonesOf(field)` (`field.zones`), which contain that class.
- **Flows to settlement.** `src/farmbench/engine/crop-completion-harvest.ts` builds biological yield from `stand.yieldPotentialPerAcre` (line ~754). The zoned harvest path uses `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` and `crop-zone-commit.ts` (line ~840), which also start from the zone stand's `yieldPotentialPerAcre`.
- **Deliberate no-double-count.** Whole-field harvest passes `soilClass: undefined` into `soilGradingQualityFactor` (`crop-completion-harvest.ts`, ~line 1001) so the class ceiling is applied once, at planting, not again in the value factor.
- **Docs.** `lat.md/enterprise-economics.md` states the class ceiling is a fixed per-class ceiling separate from `phQualityFactor`; `lat.md/crops.md#Yield and harvest` describes `yieldPotential` and `biologicalYield`.

## Runtime probe (`seed=1`)

- Direct `plantZone` on the opening zones (corn, day 121): class `B` → `yieldPotentialPerAcre = 90.095`, `soilClassMultiplier = 0.85`; class `A+` → `yieldPotentialPerAcre = 105.994`, `soilClassMultiplier = 1`. This is the same function the tool's zoned commit path calls.
- Direct `yieldPotential({catalogMaxYield:200, soilClassMultiplier:soilClassYieldMultiplier('B'), ...}) = 170`; `A+ = 200` — the 15% class-B ceiling is on the realised yield ceiling, not a display label.
- A `plant_field` invocation with a pre-stocked seed lot (`seed-corn`, 1,360,000 seeds for 40 acres) after `configure_machine {machineId:'row_crop_tractor_150', attachmentId:'planter_8row', operation:'plant'}` returned `OK` and activated a planting order (public surface accepts the class-bearing field). A full completion/harvest cycle was not driven in this pass.

## What is broken or missing for an AI agent

- **The prompt's "zoned planting bypasses the class ceiling" caveat is resolved in current source.** `plantZone` now reads `validated.zone.soilClass`, opening zones are seeded with the field class, and `crop-zone-commit` commits the field's realism zones. The caveat should be re-tested by an automated unit test rather than carried forward as an open defect.
- **Finding F-05 — the counterfactual lens never varies the class ceiling.** `src/farmbench/runner/lifecycle-drivers-environmental.ts` defines `soil-class-ceiling-stones-farmer` with `seam: 'field.stoneLoad + soil N'`, careful `{stoneLoad:0, ...FERTILE}` and control `{stoneLoad:3, ...DEPLETED}`. Neither arm changes `field.soilClass` or `field.lime`, so the published validity evidence cannot prove the class ceiling or stale lime are economically live.
- **Class ceiling is not exposed as an explicit factor in the harvest response.** The agent sees `yieldPotentialPerAcre` on the stand and `soilClassMultiplier` in observation; there is no separate `classCeiling` line in the harvest report, so a settlement audit has to infer the ceiling from the planted stand.

## Fixes

- Keep the class multiplier at planting only (as now) and add a class arm to the fixed-seed counterfactual: e.g. a `soil-class-ceiling-stones-farmer` variant with `{soilClass:'A+'}` vs `{soilClass:'C'}` (and a `lime`: stale vs fresh arm), so the lens actually exercises the prompt's seams.
- Add a regression test asserting `plantZone` and whole-field planting both propagate `SOIL_CLASS_YIELD_MULT[field.soilClass]`, including a zoned case on `field.zones`.
- Optionally add a `classCeiling` field to harvest settlement so reported yield decomposition matches the persisted `stand.soilClassMultiplier`.

## Cited files

- `lat.md/enterprise-economics.md` (Varieties and soil grading)
- `lat.md/crops.md` (Yield and harvest)
- `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `#soilClassYieldMultiplier`
- `src/farmbench/engine/yield.ts#yieldPotential`, `#biologicalYield`
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
- `src/farmbench/engine/crop-zones.ts#plantZone`, `#zoneHarvestYieldPerAcre`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
