# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe or live model provider was invoked. Every behavioral
  statement is read from source. The warm-vs-cold winter chill arithmetic is computed from
  the published constants (24 h below 7 C, 3.6 h above, 600 h requirement), not from a run.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Chill is a Night credit from soil temperature | `agronomy.ts#advanceFieldCrop` (`vernalizationHoursDelta: nightChillHoursForSoilTemp(updated.soil.temperatureC)`) |
| Cold band and warm share | `chill-photoperiod.ts#CHILLING_SOIL_TEMP_C` (7), `#WARM_NIGHT_CHILL_SHARE` (0.15), `#nightChillHoursForSoilTemp` |
| Requirement is 600 h | `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`; `agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` |
| Chill scales GDD | `phenology.ts#effectiveGddForDay` -> `#vernalizationProgress` |
| Stage gate blocks heading/maturity | `phenology.ts#stageForStandGdd` |
| Persisted counter credited only at Night | `phenology.ts#advanceCropStandTick` |
| Legacy estimate is retrospective | `agronomy.ts#chillingHoursSincePlanting` |
| Zoned path uses air midpoint | `crop-zones.ts#advanceAllZones` |
| Haircut reaches planting fitness | `crop-completion.ts#applyPlantCompletion` -> `timing-curves.ts#calibratedPlantingYieldFactor` |
| Status exposes hours/progress/satisfied | `tools/registry/observability.ts` (`derivedForField`, vernalizing block) |
| Observation carries the readout | `observe-views.ts#projectFieldBlocks`, `#projectEnvironmentalDerived` |
| Winter wheat harvest is year-offset | `catalog/data/crops/winter_wheat.json` (`year_offset: 1`); `run-config.ts#requiredHarvestHorizonDays`; `registry-work-order-harvest.ts` (`OUTSIDE_HARVEST_WINDOW`) |
| No vernalization counterfactual lens | `runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` |

## Prompt-note reconciliation

- "The suspected dead/advisory seam is resolved: Night chill credit gates GDD and reaches
  yield" - reproduced (V1 is a horizon issue, not a dead seam).
- "Field status omits accumulated hours/requirement" - **not reproduced**: `get_field_status`
  publishes `hours`, `requiredHours` and `shortfallHours` through `derivedForField`.
- "`buildObservation` has no vernalization fields" - **not reproduced**: the per-field
  `vernalization` readout is part of the observation context/fields.
- "No lens exists" - reproduced (V8).

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- No profit figure is claimed; the 365-day outcome is inferred from windows, locks and gates.
