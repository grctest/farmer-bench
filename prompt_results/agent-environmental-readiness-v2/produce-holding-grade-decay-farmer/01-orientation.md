# Stage 1 - Orientation

Does the lot readout expose holding hours, clamp condition and projected grade before a
sale decision?

**Verdict: PARTIAL.** The `hold_produce` action returns hours, safe bands and a projected
loss/grade, but there is no read-only produce row in the consolidated observation and no
clamp-condition field for produce.

## What is exposed

- `hold_produce` (`src/farmbench/tools/registry/storage.ts`, order 26.6) returns
  `holdingTempC`, `holdingRhPct`, `safeTemperatureC`, `safeRelativeHumidityPct`,
  `holdingWindowHours`, `projectedLossPct`, `projectedGrade` and a basis string; it writes
  the conditions onto `storageQuality` but not the projected loss.
- The storage slice (`src/farmbench/engine/observe-views-slices.ts#grainStorageView`) shows
  stored lots with moisture, grade, wet-holding hours and grain-risk flags.
- Post-harvest graded lots expose `shelfLifeDays`, `spoiled` and an enabling tool in the
  postharvest view (`advancePostharvestNight` stamps `gradedShelfLifeDays = 7`,
  `src/farmbench/engine/postharvest.ts`, line 185 and 592).

## What is missing

- No produce-specific row: `grainStorageView` projects `grainStorageRiskReadout` for
  non-root, non-flower lots (see the lot row in `observe-views-slices.ts`), which reports
  moisture/heating/mycotoxin, not produce holding hours, chilling share or projected grade.
  A raw produce lot in a cooler therefore has no projected-grade readout in the consolidated
  observation (PRD-03).
- Clamp condition is not modelled for produce: `clampCondition` is only written by
  `store_root_crop` and `protect_clamp`, and only the root branch of the Night decay reads
  it (`src/farmbench/engine/crop-quality.ts`, lines 1443-1446).
- Holding hours are not published as a number; they are implicit in
  `storedYearIndex/storedDay` on `storageQuality`.

## References

- Design intent: `lat.md/crops.md#Crop quality and rotation memory`,
  `lat.md/weather.md#Daily weather`.
- Source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`,
  `src/farmbench/tools/registry/storage.ts` (`hold_produce`).
