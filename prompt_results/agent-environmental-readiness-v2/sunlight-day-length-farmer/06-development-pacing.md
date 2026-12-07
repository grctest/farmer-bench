# Stage 6 — Development pacing

Do GDD-driven stage transitions change quality/pest/harvest timing instead of
being cosmetic labels?

## What is supposed to happen

`lat.md/crops.md` → "Crop development" / "Yield and harvest": the stage decides
which stresses apply (heat at flowering, Ky by stage, pest susceptible stages,
forage/harvest windows), so a GDD-paced stage must be load-bearing.

## What the code does

- `src/farmbench/engine/phenology.ts#stageForGdd` maps GDD fraction to
  `planted/emergence/vegetative/flowering/grain_fill/mature` through fixed
  `STAGE_GDD_FRACTIONS`; `stageForStandGdd` adds the vernalization hold.
- Stage drives: water Ky stage (`waterStressStageFor`), flowering heat
  (`floweringHeatGroup` + `floweringHeatYieldFactor`), pest susceptible stages
  (`lat.md/precision-agronomy.md` → "Pest pressure"), and harvest quality
  (`harvestGradeForCrop`, `lat.md/crops.md` → "Crop quality").

## What works

- Stage is read by multiple stress paths in `createAgronomySystem`, so the
  ladder is not cosmetic: reaching `flowering` is what arms flowering heat and
  the higher Ky band.
- Stage transitions are GDD-driven, so solar/vernalization changes shift them.

## Gaps for an AI agent

- **Fixed stage fractions.** `STAGE_GDD_FRACTIONS` is the same for every crop;
  real crops differ in the share of thermal time to flowering vs grain fill. A
  potato and a corn reach `flowering` at the same fraction of their target
  (finding S-07).
- The predicted flowering day used for planning is
  `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` at a constant
  `CALIBRATED_DAILY_GDD` rate, flagged advisory (crops.md states this). It is
  not updated with realized weather, so the agent's steer-to-flowering plan can
  drift from the stage the agronomy tick actually assigns.
- No stage-transition event is emitted to the agent, so the agent must poll
  field status to notice anthesis.

## Fix direction

- Allow per-crop stage fractions from the catalog.
- Recompute the flowering forecast from accrued GDD each day and emit a stage
  transition notice.
