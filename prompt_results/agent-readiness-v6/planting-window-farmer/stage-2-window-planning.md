# Stage 2 — Window planning (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Per-crop planting slopes, calibrated soil-temperature gates, frost-tender overrides, final-planting dates and remaining GDD are all source-present with production callers. The partial result is driven by the caller-supplied override that erases the final-date consequence (V28-01).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Calibrated planting yield slope | `timing-curves.ts#calibratedPlantingYieldFactor` | source-verified |
| Soil-temperature gate | `timing-curves.ts#calibratedPlantingSoilTempGate` | source-verified |
| Final-planting coverage | `timing-curves.ts#finalPlantingCoverage:969-979` / `#FINAL_PLANTING_VOID_FACTOR:982` | source-verified |
| Frost gate / tender crops | `water-rights.ts#frostPlantingGate` / `#FROST_TENDER_CROPS` | source-verified |
| Warning suppression | `registry-work-order-planting.ts#collectPlantingWarnings:255-267` | source-verified |
| Jan-vs-March day conversion | `janDayOfYearFromRunDay` used at `registry-work-order-planting.ts:258`, `crop-completion.ts:756` | source-verified |

## Complete trace

- **Public tool/action & schema:** window planning is advisory through `get_crop_guide`/`get_weather_forecast`/`get_field_microclimate`; the priced commitment is `plant_field` (stage 3).
- **Registration & availability:** planning reads are `phase:'*'`; `plant_field` is field-work/M/A/E via `field-work.ts#fieldWorkToolEntries`.
- **Handler:** `collectPlantingWarnings` computes `plantingJanDay = janDayOfYearFromRunDay(state.clock.day)` (`:258`) and pushes `past_final_planting:...:uninsured` only when `finalPlantingOverride !== true` (`:259-267`).
- **Engine mutation:** none at planning time; curves are pure functions consumed at planting completion.
- **Scheduler/Night caller:** curves consumed by `applyCropWorkOrderCompletion` (`crop-completion.ts:758-775`).
- **Persisted state/invariants:** `effectData.finalPlantingOverride` persisted at `registry-work-order-planting.ts:1068`; validated boolean in `invariants-foundation.ts:828-829`.
- **Observation/alert:** past-final warning is suppressed by the override (V28-01).
- **Ledger/NAV settlement:** late fitness factor 0.7 applied at settlement only when coverage is `void_uninsured` (`crop-completion.ts:768-775`).
- **Exact source symbols:** `timing-curves.ts#calibratedPlantingYieldFactor/#calibratedPlantingSoilTempGate/#finalPlantingCoverage`, `water-rights.ts#frostPlantingGate`, `registry-work-order-planting.ts#collectPlantingWarnings`.

**Finding:** V28-01 (High) — a caller override converts a hard final-planting consequence into `covered`. Warnings, hard gates and override consequences are otherwise distinct and dates are converted correctly.
