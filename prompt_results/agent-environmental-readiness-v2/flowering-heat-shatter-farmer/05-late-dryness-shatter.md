# Stage 5 - Late dryness and shatter

## What works (source-verified)

- Harvest-time shatter is priced. `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor`
  (lines 360-379) uses the calibrated soybean moisture-shatter curve
  (`calibrated-weather.ts#soybeanShatterBushelsPerAcre`, lines 562-573,
  threshold 11%, 0.5 bu/ac per point) and the generic delay/dryness curve
  (`timing-curves.ts#shatterLossFactor`, lines 699-713) for other grain. The
  result is stamped on the lot as `shatterLossPct`/`shatterFactor`
  (lines 1537-1540), and the zoned path shares the helper
  (`crop-zone-commit.ts` lines 614-632).
- The field observation's explain block publishes a `shatter-loss` limiter
  (`observe-views.ts` lines 3164-3168).
- Drydown itself is weather-driven (`harvest-moisture.ts`,
  `estimateFieldHarvestMoistureWithHumidityPct`, VPD-scaled with rain
  rewetting) and the soybean EMC/shatter bands are calibrated in
  `calibrated-weather.ts#CALIBRATED_DRYDOWN` (lines 492-515).
- Canola and dry-bean have their own pod-shatter deadline alerts
  (`observe-alerts.ts` lines 1477-1513), and the generic standing-shatter alert
  fires at 5%/15% (lines 1383-1397).

## Gaps for an agent

- **Standing shatter never settles.** `phenology.ts` writes `stand.shatterPct`
  every Night after maturity (lines 804-817, with the comment "Settlement
  consumes the persisted value"), but the only reader is the alert
  (`observe-alerts.ts` line 1383). Harvest settlement ignores it in both the
  whole-field (`crop-completion-harvest.ts` lines 676-679) and zoned paths
  (`crop-zone-commit.ts` lines 614-632). The alert tells the agent to cut before
  more is lost, but the loss never reaches the lot (High, H2).
- The standing shatter value is not exposed in `FieldObservation` or
  `get_field_status`, and the harvest outlook publishes moisture/test weight
  only - no shatter risk or countdown (`observability.ts` lines 947-971;
  `quotes.ts` lines 1147-1158; Low/Medium).
- `harvestExplainView` duplicates the shatter formula instead of calling
  `harvestShatterFactor`, and labels the soybean curve as the generic
  `timing-curves.ts#shatterLossFactor` (Low, L3).

## Verdict

**Harvest-time shatter is functional; pre-harvest standing loss is
observation-only.** The previous report's claim that standing shatter gives
"late dryness a consequence before the cut" is contradicted by the current
source. No runtime probe was run.
