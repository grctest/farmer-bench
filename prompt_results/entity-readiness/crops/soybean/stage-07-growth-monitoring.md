# Stage 7 - Growth and monitoring

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crops.md#Crop development` makes growth GDD-driven, stage-gated and stress-limited;
`lat.md/weather.md#Field weather` makes pollination timing shared with harvest.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Stand creation | 1,200 GDD target, base 10, upper 30, no vernalization, predicted flowering stamped | `src/farmbench/engine/phenology.ts#createCropStand`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` |
| GDD | Quarterly thermal time, 4 ticks/day, upper cap, no solar for day-neutral soybean | `phenology.ts#gddForDay`; `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` |
| Effective GDD | Vernalization/photoperiod only for long-day stands; soybean passes through | `phenology.ts#effectiveGddForDay`, `#photoperiodFactor`; `agronomy.ts#photoperiodResponseClassForStand` |
| Stage | 0/0.15/0.5/0.7/0.95 fractions of target | `phenology.ts#stageForGdd`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS` |
| Advance | Per-tick accumulator closes at Night into one daily record | `phenology.ts#advanceCropStandTick`; `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` |
| Quality product | Weighted geometric mean of six channels; soybean weights 0.19/0.12/0.17/0.22/0.15/0.15 | `phenology.ts#dailyQualityProduct`, `#CROP_STRESS_WEIGHTS` |
| Biological yield | Grows by GDD x sufficiency, capped at stand potential | `phenology.ts#advanceCropStandTick` |
| Vernalization | Irrelevant for soybean (`vernalization_included: false`, no hours field) | `soybean.json`; `phenology.ts#vernalizationProgress` |
| Pollination at flowering | Factor recorded per day and applied to growth; visible in status | `agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/tools/registry/observability.ts#getFieldStatus` |
| Kill gates | Frost/drown/hail/drought/heat ordered verdict | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` |
| Monitoring | Stage, emerged plants, predicted flowering (advisory), Ky water stress, ET, pollination/hive need, predicted harvest moisture | `observability.ts#getFieldStatus`; `src/farmbench/engine/observe-views.ts#harvestExplainView` |

## Evidence matrix

| Gate | Result |
|---|---|
| Stand advances with the 1,200 GDD requirement | Yes - catalog target through `createCropStand`, quarterly accumulation |
| `advanceStandDayWithClimate` live | **No** - no caller; the live path is `advanceCropStandTick` (SOY-12) |
| Vernalization irrelevant | Yes - not included on the soybean stand |
| Daily quality stage-gated | Partially - the product itself is stage-independent, but pest susceptibility, heat rules and kill gates are stage-specific |
| `get_field_status` publishes population, stage, flowering, stress, next tool | Population/establishment, stage, flowering projection, Ky + ET deficit, pollination/hive need and predicted moisture yes; shatter and storage heating are not in this tool (SOY-09) |
| Pollination visible at flowering | Yes |

## Findings

- **SOY-09 (Low)** - standing shatter and the 11% threshold are not on `get_field_status`.
- **SOY-12 (Low)** - `advanceStandDayWithClimate` and `projectedAnthesisDayPercentiles` are orphan helpers.
- **SOY-15 (Low)** - harvest pollination value is recomputed from harvest-day weather and current hives instead of the flowering-window record.

## Verdict

Supported with gaps. The stand really advances and is stress-limited; monitoring covers the
soybean decisions except late-season shatter and storage state, which read elsewhere.
