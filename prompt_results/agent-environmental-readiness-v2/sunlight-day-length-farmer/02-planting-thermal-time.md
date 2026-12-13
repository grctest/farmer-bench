# Stage 2 - Planting for thermal time

Are planting work orders settled into stands whose development accumulates GDD from the
correct sowing date?

**Status: works.**

## Source trace

- `plant_field` in `src/farmbench/tools/registry/field-work.ts` ->
  `src/farmbench/tools/registry-work-order-planting.ts` creates the order;
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` opens the stand with
  `src/farmbench/engine/phenology.ts#createCropStand`.
- `createCropStand` validates `baseTempC`, optional `upperTempC`, `gddTarget`, and
  `plantingDay`/`plantingYear`, sets `stage: 'planted'`, `gddAccrued: 0`, and stamps
  `predictedFloweringDay` from `#predictedFloweringDayFor` at
  `#CALIBRATED_DAILY_GDD` (advisory, not a weather-updated forecast).
- The catalog supplies per-crop `base_c`, `upper_c`, `to_maturity_c_days` and
  `vernalization_included` (e.g. `src/farmbench/catalog/data/crops/winter_wheat.json`:
  base 0 C, upper 25 C, 1650 GDD, vernalization included).
- Planting-window and soil-temperature gates come from
  `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` and
  `#calibratedPlantingSoilTempGate`, so a cold seedbed is reported and can refuse
  planting when predicted seed quality is zero.

## What works

- The stand's planting day/year is persisted, and the daily GDD path reads the stand's
  own base and upper temperatures, so heat units accrue from the sowing date rather
  than a calendar default.
- The stand starts at zero GDD, so a later planting cannot inherit earlier heat.

## Gaps

- `predictedFloweringDayFor` assumes a fixed daily GDD and is published as advisory;
  the field status marks it advisory, but an agent can still mistake it for a
  weather-aware forecast. It should be labelled beside the realized GDD fraction in
  every read that publishes it (minor; already partly done).
- No defect found in the settlement of planting into a stand in this pass.

## Verdict

Exposed, reachable and functional.
