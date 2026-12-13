# Stage 1 - Orientation

Does the agent see GDD progress, predicted flowering date and the heat/dryness outlook
before it commits a planting?

**Status: mostly works; the flowering projection is crude (H-4).**

## Source trace

- GDD and stage: `get_field_status`
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) returns field
  `gddAccrued` and the stand stage; the observation field blocks in
  `src/farmbench/engine/observe-views.ts` add `gddFraction`, `standGddAccrued`,
  `baseTempC` and `upperTempC`.
- Predicted flowering: `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`
  uses `#CALIBRATED_DAILY_GDD` (a fixed rate), stamped at planting. It is labelled
  advisory in field status.
- Heat outlook: the weather view publishes today's `tMaxC`; the 0-7 day forecast
  (`weather.ts#forecastWeatherWithConfidence`) publishes a p10/p50/p90 band; the
  extreme outlook (`get_extreme_outlook`) publishes declared triggers and live bands.
- Dryness: today's precipitation/ET and the soil-water fields are in the same
  observation.
- `get_climate` reports only the regime and history.

## What works

- Stage, GDD fraction and the current hot-day counter (`floweringHotDays`) are
  readable, and the heat alert tail names the loss.
- The forecast band is honest about horizon error
  (`forecastErrorScale = 0.05 + 0.12 * horizon`).

## Gaps

- H-4: anthesis is weeks away at planting, but the only projection uses a fixed daily
  GDD with no weather, and the forecast is at most 7 days. The agent cannot actually
  see whether its flowering window will be hot when it chooses a planting date.
- `get_climate` exposes no heat or dryness fields.

## Verdict

Exposed and reachable for current stage and today's heat; the forward-looking anthesis
read is missing (H-4).
