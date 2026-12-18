# Stage 2 — Site and soil: best and worst ground

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | soil/trafficability/rotation facts published by `get_field_status`, `get_soil_report`, `get_drainage_risk` |
| Reachable | pass | available in M/A/E phases; no hidden gate |
| Executed | pass | soil-class ceiling, pH, compaction, stone, moisture are read by planting/harvest settlement |
| Effective | pass | yield potential, stand quality and Sclerotinia pressure move |
| Observable/recoverable | pass | field status publishes compromised, crust, water, frost and enabling tools |
| Settled/durable | pass | soil amendments/compaction/residue persist through the year |
| Repeatable/economical | pass (static) | `typical_final_stand_fraction` 0.86 now reaches yield |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil-class multiplier prices the stand | `crop-completion.ts#applyPlantCompletion` → `soilClassYieldMultiplier(field.soilClass)`; `engine/soil.ts#soilClassYieldMultiplier` | source-verified |
| pH/lime quality factor | `engine/soil-grading.ts#soilGradingQualityFactor` (uses `field.lime`, soil test) | source-verified |
| Trafficability gate and reason | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; used by work-order/planting paths | source-verified |
| Compaction / stone penalties | `crop-completion.ts#applyPlantCompletion` (`compactionAfterPass`), `crop-quality.ts#harvestQualityOverlay` (stone bruise for lifted roots only) | source-verified |
| Wet/crusted seedbed loses GDD/stand | `lat.md/crops.md` (GDD accrues only while trafficable); `timing-curves.ts#crustingStandFactor`, `calibratedPlantingYieldFactor` | source-verified |
| Rotation interval & pathogen pressure | `crop-quality.ts#ROTATION_INTERVAL_YEARS`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure` | source-verified |
| Shared Sclerotinia seam is live | `ROTATION_PATHOGEN_HOST_GROUPS`: `sunflower`, `dry_bean`, `sunflower_flowers`, `cut_flowers` → `sclerotinia`; consumer `crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| Hive option shown to agent | `engine/bees.ts#requiredHivesPerAcre` (0.5/ac for `sunflower_flowers`); observation limiter `observe-views.ts` pollination row | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status` (`fieldId`/`fieldIds`), `get_soil_report`, `get_drainage_risk`, `get_grid_status`, `get_replant_advice`, `manage_work_windows`.
- **Registration & availability:** registered once; M/A/E availability; no flower-specific hidden field prerequisite.
- **Handler:** field-status view derives `soilClass`, `compaction`, `WFPS`, `saturation`, `stoneLoad`, lime status, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `waterStressKy`.
- **Engine mutation:** `applyPlantCompletion` folds `soilClassMultiplier`, `plantingSeedbedFactor`, planter/down-force and final-stand fraction into `yieldPotentialPerAcre` and `soilCeiling`; compaction and weed seedbank are written to the field.
- **Scheduler/Night caller:** agronomy tick consumes trafficability/GDD gates; `advanceStoredCropQuality`/Night pass persists soil state across the year via `withFieldHistoryOncePerCropYear`.
- **Persisted state & invariants:** field history and soil state survive phase/year boundary; `assertStateInvariants` validates stand valuation and cut ledger.
- **Observation/alert:** crust alert (`observe-alerts.ts#canolaCrustAlertDeadlineRunDay` plus generic stand alerts), pollination limiter, drought/water-stress diagnostics (`waterStressKyDiagnostics`, resolved).
- **Ledger/NAV settlement:** lime/fertilizer postings via their work orders; no direct cash at site stage.
- **Exact source symbols:** `soil.ts#soilClassYieldMultiplier`/`#isTrafficable`; `crop-quality.ts#rotationPathogenPressure`/`#ROTATION_PATHOGEN_HOST_GROUPS`/`#ROTATION_INTERVAL_YEARS`.

## Findings

- OS-05 (Low): no `ROTATION_INTERVAL_YEARS` row for `sunflower_flowers`, so the Sclerotinia interval defaults to 1 instead of the oilseed's 2; host pressure itself is live.

**Stage verdict: fully functional** (soil/trafficability/pH/rotation reads are live and observable; interval drift is Low).
