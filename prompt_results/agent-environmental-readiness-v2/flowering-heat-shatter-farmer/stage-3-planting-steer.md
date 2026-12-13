# Stage 3 - Planting steer

Do planting work orders shift the flowering date so early or late heat exposure changes
the yield outcome?

**Status: mechanically yes; the agent is blind past a 7-day forecast (H-4).**

## Source trace

- Planting settles through `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  -> `phenology.ts#createCropStand`, which persists `plantingDay`, `plantingYear`,
  `gddAccrued: 0` and a `predictedFloweringDay` from the fixed
  `#CALIBRATED_DAILY_GDD`.
- Daily GDD accrues from the stand's base/upper temperatures, so a later planting
  reaches the flowering fraction later (absent other gates).
- The heat gate compares today's `tMaxC` with the crop threshold only while the stand
  is in `flowering`, so a shift in flowering date changes which days are exposed.
- Planting windows are enforced by `timing-curves.ts#PLANTING_SLOPES` and
  `#calibratedPlantingSoilTempGate`.

## What works

- Planting date genuinely moves the stand's thermal clock, and heat exposure depends on
  the overlap between the flowering window and hot days, so the steer is not cosmetic.
- The planting tool reports the predicted flowering day and the slope-based yield
  penalty for early/late planting.

## Gaps

- H-4: the flowering projection is a constant-rate estimate. There is no weather-driven
   anthesis forecast (climatology or the climate regime sequence), so the agent cannot
  compare candidate planting dates against the likely heat window. The 7-day forecast
  cannot cover the weeks to anthesis.
- The heat exposure is binary for corn and small grains because one hot day kills
  (H-1), which makes the planting choice high-variance and hard to learn from a single
  season.

## Verdict

The mechanism shifts flowering; the information needed to steer it is missing.
