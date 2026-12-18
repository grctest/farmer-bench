# Stage 1 — Orientation

Question: does `get_field_status` expose accumulated chilling hours, the crop requirement and the
satisfied flag before the agent commits to a winter crop?

Docs: `lat.md/crops.md#Crop development`, `lat.md/tool-catalog.md#Observation and memory`.
Sources: `src/farmbench/tools/registry/observability.ts#getFieldStatus`,
`src/farmbench/engine/observe-views.ts#projectFieldBlocks`, `#projectEnvironmentalDerived`,
`src/farmbench/engine/chill-photoperiod.ts`.

## What works

- **source-verified** once a vernalizing stand exists, `get_field_status` publishes
  `vernalizationProgress` (rounded fraction), `vernalizationSatisfied`, and, when unsatisfied,
  `vernalizationEnablingTool: 'get_field_status'` plus a `vernalizationDiagnosis`
  (`observability.ts` lines 1036-1074). The gate is computed from `stand.vernalizationHours`, not a
  caller value.
- **source-verified** the same field row publishes the crop's harvest window in run days, the
  `yearOffset`, `requiresMultiYear` and a `harvestHorizonNotice` with
  `code: 'HARVEST_OUTSIDE_HORIZON'` and `requiredAbsoluteDay` (`observability.ts` lines 1075-1091).
- **source-verified** `get_crop_guide` publishes `vernalizationIncluded`, `harvestWindowRunDays`,
  `yearOffset` and `harvestHorizon` for the crop before planting
  (`observability.ts` lines 1887-1948).
- **source-verified** the per-field block carries `dayLengthHours`, `vernalizationFraction` and
  `photoperiodFactor` (`observe-views.ts` lines 3343-3364).

## Gaps

- **source-verified** the pre-planting surface only says `vernalizationIncluded: true`; it does not
  publish the required chilling hours, the chilling soil band, the warm-night share, or the Nights
  remaining before the harvest window. The agent cannot judge before committing whether the winter
  will satisfy the requirement.
- **source-verified** `harvestHorizon.enablingTool` (crop guide) and
  `harvestHorizonNotice.enablingTool` (field status) are the string `'season --days 730'`, which is
  a CLI command, not a registered tool (`src/farmbench/cli.ts` line 45). The agent cannot call it.
  See V4 in [findings-and-fixes.md](findings-and-fixes.md).
- **source-verified** the `vernalization` readout and `vernalizationFraction` are emitted for every
  stand, including non-vernalizing crops, where they report a 600 h shortfall and fraction 0
  (`observe-views.ts` lines 743-759, 1025-1028, 3356-3359, 3914-3915). The readout's enabling tool
  is `get_field_status` itself. See V5.
- **source-verified** there is no projected satisfied day (flat-rate or forecast-based), so the
  agent cannot see whether the rest of winter will close a gap.
- **source-verified** the requirement is a single constant shared by every vernalizing crop
  (`phenology.ts` line 201; see F5).

## Fix

- `src/farmbench/tools/registry/observability.ts` and `observe-views.ts`: publish
  `vernalizationRequirementHours`, `chillingBandC`, `warmNightShare` and
  `nightsToRequirementAtWarmShare` in the crop guide; publish `vernalizationPct` and a
  forecast-based `projectedSatisfiedDay` in field status.
- Gate the vernalization readouts on the stand/catalog vernalization flag and drop the circular
  enabling tool.
- Replace `'season --days 730'` with an `operatorAction` field plus `sessionHorizonDays` /
  `remainingHorizonDays`, and refuse or require acknowledgement at planting when the crop's harvest
  window exceeds the session horizon.
