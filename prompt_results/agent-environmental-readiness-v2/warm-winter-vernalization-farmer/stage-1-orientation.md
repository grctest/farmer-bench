# Stage 1 - Orientation

Does `get_field_status` expose accumulated chilling hours, the crop requirement and the
satisfied flag before the agent commits to a winter crop?

## Public surface

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`,
  order 500) - per-field rows built from `derivedForField`.
- Field observation rows (`src/farmbench/engine/observe-views.ts#projectFieldBlocks`,
  `buildObservationContext`) - per-field `vernalization` readout.
- `get_crop_guide` (catalog planting windows and harvest horizon) - `observability.ts`.

## What the design docs promise

`lat.md/crops.md#Crop development`: thermal advance is gated by vernalization and
photoperiod, and winter wheat is the only light-sensitive crop. `lat.md/crops.md#Planting
timing and weather losses`: planting windows and winter survival. `lat.md/weather.md#Daily
weather`: soil temperature and cold-season weather.

## Source trace

- `get_field_status` rows include `soilTempC`, the per-field `vernalization` readout from
  `projectEnvironmentalDerived` (`hours`, `requiredHours`, `shortfallHours`, `basis`,
  `enablingTool`), and for vernalizing crops `vernalizationProgress` (0-1),
  `vernalizationSatisfied`, `vernalizationEnablingTool: 'get_field_status'` and a
  `vernalizationDiagnosis` when unsatisfied (`observability.ts`).
- The same row publishes `harvestWindowRunDays`, `yearOffset`, `requiresMultiYear` and, for
  year-offset crops, `harvestHorizonNotice {code: 'HARVEST_OUTSIDE_HORIZON',
  requiredAbsoluteDay, enablingTool: 'season --days 730'}`.
- The field observation (`buildObservation`) carries the same `vernalization` readout per
  field through `buildObservationContext`.
- Planting (`registry-work-order-planting.ts`) returns `plantingWindow`, `requiredHorizonDays`,
  `horizonDays`, `harvestYearOffset` and `requiresMultiYear` for the chosen crop.

## What works

- The prompt's earlier caveat that field status omits hours/requirement and that the
  observation has no vernalization fields does **not** reproduce in this snapshot: hours,
  requirement, shortfall, progress, satisfied flag and diagnosis are all published.
- The 730-day harvest horizon is disclosed at planting and in field status with an enabling
  tool, before the agent commits a season.
- Soil temperature (the chilling input) is visible in the same row, so the agent can reason
  about the cold band even though the threshold is not printed.

## What is broken or missing for an AI agent

1. **The readout is not gated to vernalizing crops (Medium).** `vernalizationReadout`
   (`observe-views.ts`) returns a record for **any** stand, so a corn or soybean field reports
   `hours: 0, requiredHours: 600, shortfallHours: 600, basis: 'persisted chilling hours short
   of the winter-wheat requirement'`. Only the separate `vernalizationProgress` block in
   `get_field_status` is gated by `vernalizing`. This can convince an agent that a non-winter
   crop is chill-gated.
2. **No chilling rate or band is published (Medium).** The 7 C band threshold
   (`CHILLING_SOIL_TEMP_C`), the 0.15 warm-night share (`WARM_NIGHT_CHILL_SHARE`) and
   hours-per-night are not exposed, and there is no chilling forecast, so the agent cannot
   project whether the coming winter will reach 600 hours.
3. **Two shapes for one concept (Low).** `get_field_status` has a boolean
   `vernalizationSatisfied`; the observation/derived readout has only hours, shortfall and a
   basis string.

## How to fix

- Gate `vernalizationReadout` on `stand.vernalizationIncluded === true` (or the catalog flag
  / winter-wheat id fallback) so only vernalizing stands are reported.
- Publish `chillingBandC`, `warmNightShare`, `hoursPerNight` from the current soil temperature
  and a short forecast-based chill projection with the requirement.
- Include `satisfied` in the shared readout and have both surfaces use it.
