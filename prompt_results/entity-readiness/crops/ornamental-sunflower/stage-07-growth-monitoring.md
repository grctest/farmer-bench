# Stage 7 — Growth and monitoring

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P (O partial).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_crop_guide`, `get_observation` |
| Reachable | pass | M/A/E read tools; no hidden prerequisite |
| Executed | pass | stand advances to `flowering` via pest/timing phenology |
| Effective | pass | daily/cumulative quality, GDD, stage move |
| Observable/recoverable | partial | most fields published; `predictedFloweringDay` goes stale after a cut (OS-06); no explicit stem-quality outlook field |
| Settled/durable | pass | quality history/cut ledger survive ticks/year |
| Repeatable/economical | pass (static) | repeated cut resets stand and quality to 1 |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Stand creation | `phenology.ts#createCropStand` (stage planted, predicted flowering, GDD target 720 °C·d) | source-verified |
| Daily GDD & stage | `phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS` | source-verified |
| Night advance with climate | `phenology.ts#advanceStandDayWithClimate`, `#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#advanceCropStandTick` | source-verified |
| Accumulated quality | `phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`, `#addQualitySample` | source-verified |
| Field status: population/stage | `observe-views.ts` stand block (`emergedPlantsPerAcre`, `stage`, `gddAccrued`, `gddTarget`) | source-verified |
| Field status: bloom/pollination | `observe-views.ts` `predictedFloweringDay`, `floweringHotDays`, `waterStressKy`, pollination limiter | source-verified |
| Field status: cut ledger | `observe-views.ts#flowerCutting` (`cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, `enablingTool: harvest_field`) | source-verified |
| Stale next-bloom after cut | `crop-completion.ts#applyFlowerHarvestCompletion` reset keeps `plantingDay`; `phenology.ts#advanceCropStandTick` re-derives from it | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status`, `get_observation`, `get_crop_guide`, `get_grid_status`, `get_advice`, `get_replant_advice`.
- **Registration & availability:** registered once; M/A/E; optional `include_zones`.
- **Handler:** `buildObservation` assembles stand/weather/soil/flower-enterprise views from persisted state; `flowerEnterpriseObservation` publishes grade ladder and budget.
- **Engine mutation:** none for read tools; agronomy tick mutates `gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityHistory`, `biologicalYieldPerAcre`.
- **Scheduler/Night caller:** Night closes the daily quality accumulator and stamps `DailyQualityRecord` (including pollination factor and growth GDD).
- **Persisted state & invariants:** quality accumulator and history validated by `assertStateInvariants` (pollination factor 0.85–1.15, accumulator bounds).
- **Observation/alert:** thin stand, crust/replant, flowering day, heat, water stress, flower expiry notices (`advanceFlowerEnterpriseNight`).
- **Ledger/NAV settlement:** growing-crop mark via `crop-valuation.ts#growingCropValueCents` (repeat-cut stands multiply by remaining cuts).
- **Exact source symbols:** `phenology.ts#advanceCropStandTick`, `#stageForStandGdd`; `observe-views.ts#flowerCutting` block; `observe.ts#buildObservation`.

## Findings

- OS-06 (Low): `predictedFloweringDay` not recomputed after a cut, so the second/third cycle's published bloom date is stale.
- OS-08 (Low): guide omits the exact cut windows (field status still shows GDD to next cut); no named "stem-quality outlook" field — stem length/bloom count are only stamped at harvest in `flowerQuality`, not published as a live outlook.

**Stage verdict: partially functional** (stand/growth observation is live; post-cut forecast and explicit stem-quality outlook are incomplete).
