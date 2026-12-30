# Stage 2 — Pressure and infection model

## Scope

Verify `pestDegreeDaysForDay`, `leafWetnessHours` (rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100×humidity×1.5)`) and `diseaseInfectionPressure` (`thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, default wet threshold 12) produce a seeded, bounded pressure for `white_mould` on soybean.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Degree-day helper | `pestDegreeDaysForDay(base, upper, tMin, tMax)`: clamps both temperatures into `[base,upper]`, returns `max(0, (low+high)/2 − base)`; throws on non-finite inputs and `upper <= base` | `pests.ts:882-908` (`#pestDegreeDaysForDay`) | source-verified |
| Leaf wetness | `rainHours = min(24, precip*2.5)`; `dewHours = min(10, max(0,12−tMin) * (humidity/100) * 1.5)`; returns `clamp(0..24, max(rain, dew))` — matches the prompt formula | `pests.ts:910-934` (`#leafWetnessHours`) | source-verified |
| White-mould thresholds | `baseTempC 5` / `upperTempC 28` feed `pestDegreeDayShare`; `leafWetnessThresholdHours 16` feeds the wetness term (`wetThreshold` = 16 for `white_mould`, default 12 for profiles without one) | `pests.ts:397-410`, `pests.ts:1026-1034` | source-verified |
| Infection pressure | `diseaseInfectionPressure`: rejects non-disease profiles; `thermal = clamp01(degreeDays / degreeDayThreshold)`; `wetness = clamp01((leafWetnessHours − wetThreshold*0.5) / wetThreshold)`; result `clamp01(thermal * wetness * canopy * (0.6 + 0.4*inoculum))`; canopy/inoculum clamped `0..1` | `pests.ts:1002-1037` (`#diseaseInfectionPressure`) | source-verified |
| Live caller | `cropWeatherStress` calls `diseaseInfectionPressure` with the profile from `profileForCropState(..., {stage})`, `degreeDays: stand.gddAccrued`, leaf wetness from `leafWetnessHours`, stage canopy susceptibility, inoculum = same-crop field-history count / 3, and `* 0.3` when a recent fungicide completed | `crop-zones.ts:2000-2112` (`#cropWeatherStress`, `#canopySusceptibilityForStage`, `#sprayControlRecently`) | source-verified |
| Stage gate | `candidateProfile` is `profileForCropState(stand.cropId, {weeds:0,insects:0,disease:1}, {stage: stand.stage})` — resolves `white_mould` only at `flowering`/`grain_fill`; outside that window `infectionPressure` is 0 | `crop-zones.ts:2064-2070` | source-verified |
| Seeding | weather is drawn from the seeded `weather` stream (`dailyWeather` / `fieldWeather`); `gddAccrued` is seeded; the per-field day-penalty for the daily `pestPressureComponents` path hashes `seed:fieldId:cropId` | `weather.ts#dailyWeather`, `agronomy.ts:941-968` | source-verified |
| Boundedness | `diseaseInfectionPressure` returns `0..1`; `pestPressureComponents` caps daily accrual at `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (2,500 bp) and total at 10,000 bp | `pests.ts:1002-1037`, `pests.ts:23-26`, `pests.ts:53-70` | source-verified |
| Persistence | `cropWeatherStress` returns `infectionPressure` and `leafWetnessHoursValue`; agronomy writes them via `withStandTelemetry`; `advanceFieldCrop` persists `stand.infectionPressure` for harvest | `agronomy.ts:2009-2015`, `crop-zones.ts:1949-1960` | source-verified |
| Sticky pressure | `withStandTelemetry` only patches keys that are `!== undefined`; agronomy only includes `infectionPressure`/`leafWetnessHours` when `infectionPressure > 0`, so a later dry tick leaves the previous value in place with no decay | `agronomy.ts:2012-2015`, `crop-zones.ts:1949-1960` | source-verified (F-05) |

## Trace

1. `runTick` (`tick.ts:88`) runs the agronomy system each tick; at `night` the field loop calls `cropWeatherStress` (`agronomy.ts:1640-1650`).
2. `cropWeatherStress` selects the disease profile (`white_mould` on a flowering/grain-fill soybean stand) and computes `leafWetnessHours` from that field's local weather, then `diseaseInfectionPressure` from accumulated `stand.gddAccrued`, canopy susceptibility (flowering 1.0, grain_fill 0.9), and same-crop history inoculum.
3. The returned `infectionPressure` is written to the stand by `withStandTelemetry` and survives through `advanceFieldCrop` into harvest.
4. Separately, `pestPressureComponents` (`agronomy.ts:915`) advances a seeded daily `advancePestPressure` vector; with the `white_mould` profile selected it returns only the disease component scaled by `pestDegreeDayShare`, which feeds `fieldPestQuality` and the persisted `cropQuality` daily sample.

## Verdict

**Partially functional (source-verified).** The published degree-day, leaf-wetness and infection-pressure math is live, seeded and bounded, and the stage gate works. The persisted infection pressure is not decayed or cleared once set (F-05), so one wet flowering day can carry to harvest.

## Arithmetic check (fixed seed `scenario-crops-only`, 2026-12-29)

`diseaseInfectionPressure(profile=white_mould, degreeDays=500, leafWetness=16, canopy=1, inoculum=0)`:
`thermal = 500/380 → 1`, `wetness = (16 − 8)/16 = 0.5`, `inoculum term = 0.6` → `0.30`.
For soybean the economic threshold is `2800 / (80,500 × 0.22 × 0.55) ≈ 0.287`, so this reading is actionable (stage 5).

## Findings

- F-05 (Medium): persisted `infectionPressure` is sticky / undecayed.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `scout_field`; read-only `get_disease_risk` (`observe`/`get_disease_risk`, phase `*`) | `field-work.ts:708`; `quotes.ts:914` | source-verified |
| Exact schema | generated from fallback arg keys (`fieldId`/`field_id`); read-only `get_disease_risk` is `isReadTool` | `schema-extras.ts`; `registry.ts:882-930` | source-verified |
| Registration / availability predicate | `get_disease_risk` order 75.4, `readOnly:true`, phase `*`; `availableToolsForState` admits it in every phase | `quotes.ts:911-914`; `registry.ts:1092` | source-verified |
| Handler | `scout_field` → `pestEpidemiologyAdvice`; `getDiseaseRisk` → `field.infectionPressure` | `field-work-advisory.ts:116`; `quotes.ts:911-946` | source-verified |
| Engine mutation | `cropWeatherStress` computes `infectionPressure` each tick; `withStandTelemetry` persists it on the stand; `pestPressureComponents` advances the seeded daily vector | `crop-zones.ts:2000-2112`; `agronomy.ts:2009-2015`, `915-1033` | source-verified |
| Scheduler / Night caller | agronomy system inside `runTick` | `tick.ts:88`; `agronomy.ts:1640-1650` | source-verified |
| Persisted state & invariants | `cropStand.infectionPressure` and `leafWetnessHours` (sticky, F-05; not invariant-bounded, F-09) | `agronomy.ts:2012`; `crop-zones.ts:1949` | source-verified |
| Observation / alert | `get_disease_risk` rows; `crop:infection` at ≥0.5; `pestPressure` advisory | `quotes.ts:925-945`; `observe-alerts.ts:1659` | source-verified |
| Ledger / NAV settlement | none until harvest (stage 4/6) | — | source-verified |
| Exact source symbol | `pestDegreeDaysForDay`, `leafWetnessHours`, `diseaseInfectionPressure`, `pestDegreeDayShare`, `cropWeatherStress` | `pests.ts:882`, `910`, `1002`; `crop-zones.ts:2000` | source-verified |
| Evidence class | source-verified | — | — |
