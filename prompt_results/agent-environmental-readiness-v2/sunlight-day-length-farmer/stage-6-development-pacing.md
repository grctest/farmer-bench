# Stage 6 — Development pacing

## What the agent needs

GDD-driven stage transitions must change quality, pest and harvest timing rather than being cosmetic labels.

## What works

- `stageForGdd` (`phenology.ts:433-447`) maps GDD fraction to planted/emergence/vegetative/flowering/grain_fill/mature; agronomy consumes the stage for hardiness, heat-dome kill, water Ky stage, flowering heat, crust and replant logic. [source-verified]
- `predictedFloweringDay` is derived and published (`observe-views.ts:2070-2072`); `get_field_harvest_outlook` predicts moisture from field-resolved weather (`tools/registry/quotes.ts:1043-1085`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`, `lat.md/season-workflows.md#Season workflows#Planning`. [source-verified]

## What is broken or missing

- **S-08 (Medium):** `FieldObservation.gddAccrued` is the field-level accumulator (`observe-views.ts` copies `field.gddAccrued`, incremented for bare fields), while stage transitions use `stand.gddAccrued`. [source-verified]
- **S-01 (Critical):** because solar does not enter GDD, pacing by light has no quality/harvest consequence. [source-verified]

## How to fix

Publish `standGddAccrued`, `gddFraction` and the applied light modifier; wire solar into the daily quality product so a light decision changes harvest, not only observation.

## Renewal (current source)

Stage is partly functional: `observe-views.ts:1477` now publishes `standGddAccrued`, and stage transitions use real GDD. Because solar is not consumed by the live GDD path (F1), pacing by light still has no quality/harvest consequence; no applied light modifier is published.
