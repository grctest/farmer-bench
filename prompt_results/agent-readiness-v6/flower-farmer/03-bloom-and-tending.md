# Stage 3 — Bloom and tending

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, and `release_beneficials`; trace `stageForGdd`, `FLOWERING_GDD_FRACTION`, `floweringHeatGroup`, label/REI gates, and weather windows into live quality instead of advisory notes.

## Verdict

**Partially functional.** The bloom hold and flowering-heat group are live and reach the daily quality product. Two gates do not bite as documented: the persisted hot-day counter never resets (FF-07), and the persisted counter is never passed into the harvest grade (FF-08).

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — tending tools | scout/spray/irrigate/greenhouse/beneficials | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` | registry groups (`fieldWorkToolEntries`, `greenhouseToolEntries`, `cropAnimalExpansionToolEntries`) | `applyFieldOperationCompletion` / greenhouse handlers | `runScheduler`, `runNightDomainPasses` | work-order effects, greenhouse seam | `get_field_status`, `get_greenhouse_status` | input/energy debits | `tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Bloom stage | `flowering` held during cut window | `get_field_status` → `stand.stage` | agronomy tick | `stageForStandGdd` holds flower stands at `flowering` once `gdd >= target * STAGE_GDD_FRACTIONS.flowering` (0.5 = 325 GDD) | `createAgronomySystem` | `CropStand.stage` | `get_field_status` stage + `flowerCutting.gddToNextCut` | — | `engine/phenology.ts#stageForStandGdd` (line 654), `FLOWERING_GDD_FRACTION` (line 202) | source-verified | Pass |
| Flowering heat group | both flower ids routed into calibrated heat rule | — | — | `floweringHeatGroup(isFlowerCropId)` → `{crop: cropId, stage: 'flowering'}`; `FLOWERING_HEAT_RULES.cut_flowers` (30 °C, 2–4%/day, kill 38 °C) | agronomy tick | `stand.floweringHotDays` | `crop:flowering_heat:<field>` alert | — | `engine/crop-zones.ts#floweringHeatGroup` (line 1890), `engine/timing-curves.ts#FLOWERING_HEAT_RULES` (line 585) | source-verified | Pass |
| Heat → live quality | heat loss changes settled quality | — | — | `floweringHeatFactor` multiplied into `physicalQuality` on the agronomy tick | `createAgronomySystem` | `qualityHistory` / `cumulativeQuality` | heat alert | — | `engine/agronomy.ts` line 2062; `engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified | Pass |
| Consecutive hot-day reset | counter resets on cool day | — | — | `evaluateCropKillGates` computes 0 on cool day, but the telemetry patch omits the key when 0 and `withStandTelemetry` merges only defined keys | agronomy tick | `CropStand.floweringHotDays` stays at prior value | heat alert overstates streak | — | `engine/agronomy.ts` line 2006; `engine/crop-zones.ts#withStandTelemetry` (1949–1960) | source-verified | **Fail — FF-07** |
| Heat band in harvest grade | `flowerHarvestGrade` uses persisted hot days | — | — | heat grade term is implemented but never fed | — | — | — | — | `engine/crop-quality.ts#harvestQualityOverlay` lines 970–981; `engine/flower-quality.ts#flowerHarvestGrade` | source-verified | **Fail — FF-08** |
| Spray/REI label gates | live gates, not advisory | `spray_field` | label table | `applySprayLabelChecks` / `sprayThresholdBlock` | `runScheduler` | spray history, REI day | `get_crop_protection_label` | chemical cost | `engine/application-constraints.ts`, `tools/work-order-label-checks.ts` | source-verified | Pass (generic path; no cut-flower-specific label rows) |
| Weather windows | field weather gates work | `get_field_status`, `spray_field` | `weatherForStateRead` | trafficability + work window gates | scheduler | `field.trafficable` | `get_weather`/field alerts | — | `engine/weather.ts` | source-verified | Pass |

## Trace notes

- `cut_flowers` has `water_sensitivity_peak: 'flowering'`; `waterStressStageFor` maps the flowering stage to the calibrated Ky entry, so the ET-deficit path is genuinely live in the bloom stage.
- `stageForStandGdd` is the single stage authority for both the whole-field and zone agronomy paths; after a non-final cut the reset stand holds at `planted` until 325 GDD re-accumulate (~27 days at the calibrated 12 GDD/day).
- `withStandTelemetry` copies `floweringHotDays` only when the patch carries it; there is no other writer, so a stale value survives both cool days and the non-final cut reset in `applyFlowerHarvestCompletion`.
- No flower-only `scout_field`/`spray_field` gap was found; the crop relies on the generic pest/label path (the flower crop has no dedicated pest profile, so `sprayThresholdBlock` skips the scout requirement where no pest profile exists).

