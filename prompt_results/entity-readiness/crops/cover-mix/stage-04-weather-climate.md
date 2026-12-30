# Stage 4 — Weather and climate: good and bad

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| GDD base 0 / upper 25 / 750 °C-days, no vernalization | `cover_mix.json#gdd`; `phenology.ts#gddForDay` (base/upper), `#createCropStand` | source-verified |
| GDD is Celsius; °F input is scaled ×1.8 (never ±32) | `src/farmbench/core/units.ts` °F-days convention (`fahrenheitDaysToCelsiusDays`); `core-primitives` docs | source-verified |
| Frost hardiness −8 °C (hardy winter cover) | `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C.cover_mix = -8`; used by kill gates | source-verified |
| Crusting after hard rain | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`, telemetry `crustLossPct` in `agronomy.ts` | source-verified |
| Waterlogging stress | `yield.ts#waterloggingStressFactor`, `WATERLOGGING_ONSET_WFPS`; `agronomy.ts` `waterChannel` | source-verified |
| Water stress via legacy soil channel | `yield.ts#waterStress` / `agronomy.ts` `1 - waterStress(cropNutrients.soil)` | source-verified |
| ET-deficit / gain-stress via `WATER_STRESS_KY` | `yield.ts#WATER_STRESS_KY` — **no cover_mix entry**; `waterStressCropIdFor('cover_mix') === undefined`; `etWaterQualityCounterfactual` returns legacy factor, `waterStressKyDiagnostics` returns ky 0 | source-verified |
| Heat / hail / wind / humidity | `crop-kill-gates.ts#evaluateCropKillGates`, `weather.ts#FROST_CROP_HARDINESS_C`; `agronomy.ts` thermal/pest channels | source-verified |
| Biomass / termination forecast | `get_field_status` whole-field `coverMix` (forage, N-credit potential, stage, termination window, frost threshold/risk); not zoned | source-verified |
| Weather observation | `get_observation`, `get_forecast_calibration`, `weather.ts#dailyWeather`, `#weatherYearFor` | source-verified |

## Trace

- **Engine:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` runs per-tick; `advanceCropStandTick` advances GDD; `phenology.ts#stageForStandGdd`/`stageForGdd` sets stage; `coverMixStageForStand` overlays dormancy/regrowth; `coverMixBiomassKgHa` derives biomass from GDD fraction × planting fitness.
- **Observation:** `waterStressKyDiagnostics` is consumed by `observe-alerts.ts`, `observe-views.ts` and `registry/observability.ts`, but for cover_mix it reports `ky: 0`.
- **Persisted state:** `stand.gddAccrued`, `stand.stage`, `field.forageKgHa` (whole-field), `stand.crustLossPct`, `stand.frostDamagePct`.
- **Ledger/NAV:** none.

## Gaps

- No `WATER_STRESS_KY` entry for cover_mix → ET-deficit overlay neutral (F6). Only legacy soil-water stress applies.
- `ZONE_GDD_BASE_C.cover_mix = 5` fallback disagrees with catalog base 0 (F10).
- No zoned biomass/forecast for a zoned cover_mix stand (F5).

**Verdict: Partially functional.** Weather, frost, crusting and GDD are live; the calibrated ET-deficit path is not.
