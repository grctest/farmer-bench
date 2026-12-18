# Stage 7 — Growth and monitoring

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Stand creation carries valuation terms | `engine/phenology.ts#createCropStand` (stand fields + `predictedFloweringDay`) | source-verified |
| GDD with 10/38 ceiling | `phenology.ts#gddForDay`; `agronomy.ts:1173-1181` | source-verified |
| Stage ladder 0/0.15/0.5/0.7/0.95 of 1,300 | `phenology.ts#STAGE_GDD_FRACTIONS`, `#stageForGdd`, `#stageForStandGdd` (current authority) | source-verified |
| Live per-day stand authority | `phenology.ts#advanceCropStandTick` (the prompt-named `advanceStandDayWithClimate` is test-only per the prompt's implementation notes) | source-verified |
| Effective GDD / photoperiod | `agronomy.ts#gddForStandForDay`-equivalent at `:1163-1200`; `phenology.ts#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier`; `agronomy.ts#photoperiodResponseClassForStand` | source-verified |
| Vernalization irrelevant for sorghum | `sorghum.json#gdd.vernalization_included = false`; `createCropStand` omits `vernalizationHours`; `stageForStandGdd` only de-gates vernalizing stands | source-verified |
| Daily quality product is stage-gated and geometric | `phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`, `advanceCropStandTick` night branch at `:781-827` | source-verified |
| Observations published | `tools/registry/observability.ts#getFieldStatus` — `population/stage/predictedFloweringDay/waterStressKy/etDeficitFactor/daysBehind`; `observe.ts#buildObservation` | source-verified |

## Full trace

- **Public tools.** `get_field_status` (order 1.5, `*`), `get_observation` (order 0,
  `*`), `get_crop_guide` (order 7.5, `*`), `get_zone_status`/`get_grid_status`.
- **Registration/availability.** `tools/registry.ts#TOOL_REGISTRY`; all reads are
  phase `*` and admitted by `#providerVisibleTools`/`#availableToolsForState`.
- **Handler.** `observability.ts#getFieldStatus` projects the persisted stand into
  a bounded field row; `engine/observe-views.ts#harvestExplainView` publishes the
  limiter explain block from the same helpers harvest uses.
- **Engine mutation.** `agronomy.ts#createAgronomySystem` calls
  `advanceCropStandTick` each phase, accumulating `gddAccrued/4`, sampling six
  quality channels (water via Ky ET deficit, nutrient via Liebig, thermal via
  heat/frost/flowering heat, pest, physical, management/rotation), and at Night
  closing `qualityHistory`, `cumulativeQuality`, `dailyQuality`,
  `biologicalYieldPerAcre`, `shatterPct`.
- **Scheduler/Night caller.** `engine/tick.ts#CANONICAL_SYSTEM_ORDER` `agronomy`
  slot; `phase === 'night'` branch in `advanceCropStandTick` is the daily closer.
- **Persisted state/invariants.** `CropStand.qualityHistory` (bounded),
  `.qualityAccumulator`, `.cumulativeQuality`, `.gddAccrued`, `.stage`;
  `assertStateInvariants` rejects non-finite/negative values.
- **Observation/alert.** `observe-alerts.ts` emits thin-stand, water-stress (>0.85
  ET deficit), flower-heat and lodging alerts; `observability.ts:907-938` gives the
  sorghum-specific `waterStress`/`nitrogenStress`/`daysBehind` block with
  `nextEnablingTool`.
- **Ledger/NAV.** Growth posts no cash; `scoring.ts#growingCropValueCents` values
  the stand at `biologicalYield × gddAccrued/gddTarget` less provisional harvest cost.

## Note

A lagging stand is observable through `gddAccrued`, `daysBehind` (advisory rate) and
`stage`; an approaching drought/heat window is observable through `waterStressKy`,
`etDeficitFactor` and the forecast band. No missing observation was found for sorghum.
