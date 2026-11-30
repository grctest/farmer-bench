# Stage 2 — Planting for thermal time

## What the agent needs

Planting work orders must settle into stands whose development accumulates GDD from the correct sowing date, and a light-sensitive crop must be able to reach a saleable stage in-year.

## What works

- Planting orders create `CropStand` records with `plantingDay`, `gddTarget`, `gddAccrued` and a base/upper temperature profile; `advanceCropStandTick` uses `gddForDay` with the crop base. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/season-workflows.md#Season workflows#Planning`. [source-verified]

## What is broken or missing

- **S-02 (Critical):** a light-sensitive winter crop cannot mature within the 365-day horizon. [runtime-probed] Seed 1 winter wheat (base 0 / upper 25, target 1650, planted day 250) accumulates ~249 GDD by day 365; `stageForGdd(249,1650) = 'vegetative'` (flowering at 825, mature at 1650). [source-verified] `winter_wheat.json` sets vernalization, 1650 GDD, Aug–Oct window and `year_offset: 1`. No saleable lot exists for a light strategy to improve in-year.

## How to fix

Lower the winter-wheat target, add a vernalized spring-planted photoperiod-sensitive crop, or support bounded cross-year carry-over with a published in-year maturity check.

## Renewal (current source)

Stage remains partially functional: planting orders still create stands with GDD from sowing, but no light-sensitive crop matures within the 365-day horizon (F2). `stageForStandGdd` now gates flowering on vernalization (`phenology.ts:563-585`), so the former gate gap is resolved.
