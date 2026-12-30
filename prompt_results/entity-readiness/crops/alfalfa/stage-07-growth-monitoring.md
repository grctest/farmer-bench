# Stage 7 — Growth and monitoring

**Stage verdict:** Partially functional. The perennial stand advances, persists across cuts and
years, ages at −8%/yr, and is observable; but the published four-cut/forage-stage narrative is
not the live model (F-02, F-12) and the 0.65 age floor is unreachable (F-10).

## Public tools and schema

| Tool | Read-back |
|---|---|
| `get_field_status` | `crop.stage`, `gddAccrued`, `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex`, `forageStage`, `waterStressKyDiagnostics`, `predictedFloweringDay` |
| `get_crop_guide` | gdd, months, stages, handling profile |
| `get_field_forecast` / `get_forecast` | weather forecast |
| `get_advice` | (outside alfalfa growth loop) |

## Closed loop trace

| Step | Symbol | Evidence |
|---|---|---|
| Stand creation | `createCropStand` (`phenology.ts`) via `applyPlantCompletion` / `plantZone` | source-verified |
| GDD accrual | `gddForDay` → `effectiveGddForDay` (photoperiod/solar) → `advanceCropStandTick` in `agronomy.ts` | source-verified |
| Live authority | `advanceCropStandTick` (`phenology.ts:751`) — the prompt-named `advanceStandDayWithClimate` has a test-only caller (F-14) | source-verified |
| Stage ladder | `stageForStandGdd` → `stageForGdd`: planted → emergence → vegetative → flowering → grain_fill → mature (mature at 95% of target) | source-verified |
| Published forage stage | `alfalfaForageStageForGdd` (establishment/vegetative/bud/bloom/dormancy) — read-only display; `dormant` when `day >= 330` | source-verified |
| Daily quality | `dailyQualityProduct` at Night, geometric product of stress channels | source-verified |
| Cut reset | `applyHarvestFieldChanges`: perennial branch resets GDD/dailyQuality/cumulativeQuality, increments `cutIndex`, keeps stand | source-verified |
| Zoned cut reset | `harvestZone`/`settleZonedHarvest` keeps `standStatus: 'active'`, resets GDD, increments `cutIndex` | source-verified |
| Age decay | `alfalfaStandAgeFactor(yearIndex - plantingYear + 1)` applied in `agronomy.ts:2080` and `:2331` (and in the harvest quality overlay) | source-verified |
| Stand expiry | `advanceFieldCrop` removes a perennial stand at end of year when age ≥ `standLifeYears` (4) | source-verified |
| Prediction | `predictedFloweringDayFor` (CALIBRATED_DAILY_GDD, advisory) refreshed each tick | source-verified |
| Water stress | `waterStressKyDiagnostics` from `etDeficitYieldFactor` | source-verified |

## Observation completeness

`get_field_status` publishes the alfalfa block exactly as the prompt expects (`standAgeYears`,
`standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex`, `forageStage`) plus
`gddAccrued`, `crop.stage`, ET water-stress diagnostics, and the next enabling actions.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Stand created, GDD advances, stage changes | pass | source-verified |
| `dailyQualityProduct` stage-gated | pass | source-verified |
| Stand persists after cut (perennial) | pass | source-verified |
| `cutIndex` increments per cut | pass | committed-artifact (ALF-12) |
| Stand age published and applied | pass | source-verified |
| −8%/yr decay to 0.65 floor | partial — floor unreachable live (F-10) | source-verified |
| `alfalfaEstablishmentFactor` in year 1 | pass (whole-field only — F-07) | source-verified |
| `alfalfaForageStageForGdd` stages bud/bloom/dormancy | partial — display only (F-12) | source-verified |
| Cut count = 4 per year | **fail (F-02)** | committed-artifact + source-verified |
| `predictedFloweringDay` published | pass | source-verified |
| Water stress published | pass | source-verified |

## Notes

- `advanceCropStandTick` enforces that a stand's daily quality day is closed at Night before the
  next day begins; a skipped Night throws rather than silently resetting.
- `gddTarget` is 1,000 °C-days per cut (catalog), so `yieldPotentialPerAcre` is 6 / 4 = 1.5 t/ac
  per cut on both whole-field and zoned stands.
