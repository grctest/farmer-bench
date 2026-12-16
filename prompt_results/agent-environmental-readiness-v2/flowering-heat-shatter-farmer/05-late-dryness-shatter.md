# Stage 5 - Late dryness and shatter

## What works (source-verified)

- Harvest-time shatter is priced: `src/farmbench/engine/crop-completion-harvest.ts`
  lines 355-378 use the calibrated soybean moisture-shatter curve and the
  generic `shatterLossFactor(moisturePct, daysDelayed)` elsewhere, then stamp
  `shatterLossPct`/`shatterFactor` on the lot (lines 1537-1540).
- Standing shatter exists before harvest: `standingShatterPct(daysStanding)` in
  `timing-curves.ts` accrues loss on a mature stand that is never harvested, so
  late dryness has a consequence before the cut.
- Drydown itself is weather-driven (`src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`,
  VPD-scaled, rain-rewetting) and soybean EMC/shatter bands are calibrated in
  `calibrated-weather.ts#CALIBRATED_DRYDOWN`.

## Gaps for an agent

- The standing shatter loss is not surfaced as a countdown ("X% lost, Y days to
  double") in field status, only the moisture (Low).
- Canola/dry-bean shatter at the grade break is stamped on the lot but not
  attributed to weather in the observation (Low).

## Verdict

**Functional**: late dryness reduces the standing crop and the harvested lot.
