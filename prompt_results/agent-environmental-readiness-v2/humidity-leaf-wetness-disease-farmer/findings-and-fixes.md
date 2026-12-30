# Findings and fixes

Prompt: `prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`
Re-derived on 2026-12-28 from the current tree. Evidence classes: `source-verified`, `runtime-probed` (seed 1), `inferred`.

Severity: **High** = blocks or distorts the humidity/disease outcome; **Medium** = reachable but wrong, unobservable or misleading; **Low** = visibility/provenance debt.

## Resolved / narrowed since the matching audit

- **Y-01 (narrowed):** `scout_field` now publishes `epidemiology.treatment.economicThreshold` (runtime-probed: 0.07 for the selected profile). It is only for the single highest-pressure profile; in a mixed-guild field the crop's disease threshold is still not shown (see F4).
- **Y-03 (resolved):** the disease severity factor is live (`src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` is called in `crop-completion-harvest.ts`) and the observation weather is regime-aware (`observe-views.ts#buildObservationContext` calls `weatherForStateRead`).
- Post-remediation symbols confirmed present and reachable: `pests.ts#pestAdvisoryPressure`, `observe-alerts.ts#pestForecastAlerts`, `pests.ts#pestObservationAlerts`.

---

## F1 (High) — Persisted infection pressure / leaf wetness never clears

- **Where:** `src/farmbench/engine/agronomy.ts` (telemetry construction around line 2013: `...(infectionPressure > 0 ? { infectionPressure, leafWetnessHours: leafWetnessHoursValue } : {})`), consumed by `src/farmbench/engine/crop-zones.ts#withStandTelemetry` and read by `crop-completion-harvest.ts` (≈1250), `observability.ts` (`get_field_status` 724), `quotes.ts` (`getDiseaseRisk` 914).
- **Observed (`source-verified`):** the telemetry object is only merged when pressure is positive, and `advanceCropStandTick` never resets the fields. Once a wet day writes `infectionPressure`, every later dry tick leaves the previous value on the stand. `get_field_status`, `get_disease_risk`, the observation and the harvest `diseaseSeverityYieldFactor` all then read a stale pressure. Leaf-wetness hours are similarly stale.
- **Fix:** always write both values in the telemetry spread (the `withStandTelemetry` helper no-ops when no stand exists):

```ts
// src/farmbench/engine/agronomy.ts (~2013)
infectionPressure,
leafWetnessHours: leafWetnessHoursValue,
```

  Add a unit test that runs two ticks (wet then dry) and asserts the stand returns to 0.

## F2 (High) — `pestForecastAlerts` can never fire

- **Where:** `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (line 2445), wired into the observation at `observe-views.ts:7641`.
- **Observed (`runtime-probed`):** the loop computes `pestDegreeDaysForDay(...)` (a single day) and passes it to `pestDegreeDayPressure`, whose `pestDegreeDayShare` divides by `degreeDayThreshold` (250–550). The maximum achievable pressure across every profile is **0.0425** (waterhemp), below the lowest action threshold (0.12). The next-day infection-pressure alert is dead. It also uses `dailyWeather(seed, day)` instead of the regime-aware `weatherForStateRead`.
- **Fix:** accumulate degree days from the stand and use the advisory helper:

```ts
// src/farmbench/engine/observe-alerts.ts#pestForecastAlerts
const meanC = (point.tMinC + point.tMaxC) / 2;
const dailyDegreeDays = Math.max(
  0,
  Math.min(profile.upperTempC, meanC) - profile.baseTempC,
);
const pressure = pestAdvisoryPressure({
  profile,
  degreeDays: Math.max(0, stand.gddAccrued ?? 0) + dailyDegreeDays,
  observedPressure: stand.infectionPressure ?? 0,
  leafWetnessHours: wetness,
});
```

  Also resolve the forecast with the state climate (`weatherForStateRead` / `state.climate`) rather than raw `dailyWeather`, and consider de-duplicating per field per day.

## F3 (High) — The published lens is a fixed yield proxy

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (≈870) — `cropLens('humidity-leaf-wetness-disease-farmer', 'growing crops yield', 160, 65, ['dry-canopy', 'disease'])`; `cropLens` (line 534) sets `pairedCropStand(yieldPerAcre)` directly.
- **Observed (`source-verified`):** the counterfactual never runs `leafWetnessHours`, `diseaseInfectionPressure`, `fieldPestQuality` or `diseaseSeverityYieldFactor`; the arms differ only in a pre-set `biologicalYieldPerAcre`. Any "profit" signal from this lens is a hard-coded proxy.
- **Fix:** either (a) implement a disease-lens transform that seeds each arm with a real `CropStand` (`infectionPressure`, `leafWetnessHours`, `spray` state) and let harvest settle through `diseaseSeverityYieldFactor` / `pestSettlementEconomics`, or (b) at minimum set `proxy: true` on the `lensSpec` and disclose it in the reference-year artifact until a real fixture exists.

## F4 (Medium) — `scout_field` disease read is weather-blind and profile-ambiguous

- **Where:** `src/farmbench/tools/registry/field-work.ts` (`scout_field`, line 708) calls `pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` without `weather`/`degreeDays`; `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` builds one block for the highest-pressure profile.
- **Observed (`runtime-probed`, fixture `infectionPressure 0.42`, `leafWetnessHours 15`, corn flowering):** `scout_field.disease` returned **0.06** (the weather-blind baseline), while settlement used `max(0.06, 0.42) = 0.42`. `epidemiology` selected `waterhemp` (weed), reporting the weed threshold 0.07 and weed pressure 0.869 that the agent then trialled. The crop's disease threshold (0.256) and persisted pressure were absent.
- **Fix:**
  - pass `weather: pestWeatherInputFor(fieldWeather(...))` and `degreeDays: stand.gddAccrued` into `pestPressureComponents` (mirroring `agronomy.ts:1696`);
  - merge `stand.infectionPressure` into the observed disease pressure;
  - emit per-guild epidemiology (or at least the crop's disease profile) in `pestEpidemiologyAdvice`;
  - return `leafWetnessHours` and `infectionPressure` on the scout payload.

## F5 (Medium) — No crop-bound fungicide window for corn, soybean, winter wheat

- **Where:** `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (line 1365) — only `dry_bean`, `sunflower`, `barley`, `potato`; `cropSprayWindowAlert` (line 1421) is called at `observe-alerts.ts:1705`.
- **Observed (`source-verified`):** the persona's main crops have disease profiles (`gray_leaf_spot`, `white_mould`, `fusarium_head_blight`) but no `crop:spray_window` deadline alert; only the generic `crop:infection` alert at 0.5 (which seed-1 corn never reaches) exists.
- **Fix:** add entries to `CROP_SPRAY_WINDOWS`:

```ts
corn: {
  cropId: 'corn', profileId: 'gray_leaf_spot', enablingTool: 'spray_field',
  startsBeforeFloweringDays: 7, endsAfterFloweringDays: 10,
  actionPressure: PEST_PROFILES['gray_leaf_spot']?.actionThreshold ?? 0.22,
},
soybean: {
  cropId: 'soybean', profileId: 'white_mould', enablingTool: 'spray_field',
  startsBeforeFloweringDays: 7, endsAfterFloweringDays: 12,
  actionPressure: PEST_PROFILES['white_mould']?.actionThreshold ?? 0.2,
},
winter_wheat: {
  cropId: 'winter_wheat', profileId: 'fusarium_head_blight',
  enablingTool: 'spray_field', startsBeforeFloweringDays: 7,
  endsAfterFloweringDays: 7,
  actionPressure: PEST_PROFILES['fusarium_head_blight']?.actionThreshold ?? 0.16,
},
```

  (mirror `corn_early` to `corn` in `CROP_SPRAY_WINDOWS` if it is treated separately).

## F6 (Medium) — `get_disease_risk` band is hard-coded, ignores economics and greenhouse, and is undocumented

- **Where:** `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk` (line 914).
- **Observed (`runtime-probed`/`source-verified`):** bands are fixed at `>=0.5 treat`, `>=0.25 watch`, `else clear`; they do not use `pestTreatmentDecision`/profile `actionThreshold`/`economicThreshold`, and they omit the greenhouse `diseaseFactor`. The tool is not named in `lat.md/tool-catalog.md` or `lat.md/tool-domains.md`.
- **Fix:** resolve the crop disease profile and catalog crop value and compute the band with `pestTreatmentDecision({ profile, pressure, cropValueCentsPerAcre })`; surface `actionThreshold` and `economicThreshold`; include `greenhouseClimate.diseaseFactor`; add a `get_disease_risk` paragraph to `lat.md/tool-catalog.md`.

## F7 (Low) — `get_field_status` omits relative humidity

- **Where:** `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`, `weather = weatherForRead(...)` at ≈533, field row at ≈700).
- **Observed (`runtime-probed`):** the field row has rain and leaf-wetness/infection pressure but no `relativeHumidityPct`.
- **Fix:** add `relativeHumidityPct: weather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT` to each field row.

## F8 (Low) — `get_field_microclimate` and forecast bands omit humidity

- **Where:** `src/farmbench/tools/registry/observability.ts` (`get_field_microclimate` localWeather ≈2571); `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast` confidence mapping).
- **Observed (`runtime-probed`):** `localWeather` has `tMinC/tMaxC/precipMm/windMs` only; `get_weather_forecast` returns a point `relativeHumidityPct` but no band.
- **Fix:** add `relativeHumidityPct: local.relativeHumidityPct` to `localWeather` and a `relativeHumidityPct` p10/p50/p90 band (`publishedForecastBand`) to the forecast.

## F9 (Low) — Regime-blind weather in two greenhouse/forecast helpers

- **Where:** `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` (line 247) and `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (line 2445) call `dailyWeather(seed, day)` directly.
- **Observed (`source-verified`):** the observation's daily weather uses `weatherForStateRead` (regime-aware), so these two helpers can disagree with the published weather in a climate-regime year.
- **Fix:** thread `state.climate` (or pass the resolved `weatherForStateRead` day) into both helpers.

## F10 (Low) — No committed fixed-seed probe for the loop

- **Where:** assay tests; the existing reference-year artifact only carries the lens proxy.
- **Fix:** add a deterministic test (seed `1`, corn on `F-001`, sprayed vs unsprayed) asserting `leafWetnessHours`, `infectionPressure`, mean pest quality and harvest yield/grade differences, plus the wet→dry clearing regression from F1.

---

## Non-findings (checked, no defect)

- `relativeHumidityForDay` is seeded and non-neutral (seed 1: 46.6–86.8%, 214 distinct, only 2/365 days at 65).
- `leafWetnessHours` responds to humidity and rain (dry 88% → 10 h vs 45% → 5.4 h; 5 mm rain → 12.5 h).
- `diseaseInfectionPressure` responds to wetness (0/8/16/24 h → 0/0.054/0.271/0.325).
- `greenhouseDiseaseFactor` responds above 78% (1.0 → 2.0) and reaches settlement via `greenhouseSettlementDiseaseFactor`.
- `fieldPestQuality` and `diseaseSeverityYieldFactor` are live at harvest; `pestTreatmentDecision`/`pestSettlementEconomics` are wired.
- All prompt-cited symbols exist, are exported and have callers beyond their declaration.

---

## Implementation status (2026-12-30)

All findings below were implemented at the root cause and exercised by targeted tests. The fixture tests live in `tests/unit/engine/humidity-leaf-wetness-disease.test.ts` (8 tests, all passing).

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/agronomy.ts` (telemetry spread always writes `infectionPressure` / `leafWetnessHours`); `src/farmbench/engine/crop-zones.ts#withStandTelemetry` | F1 test: wet corn day 104 writes 0.5375 pressure / 16.75 h, next dry day 105 clears both to 0 |
| F2 | High | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (accumulated `stand.gddAccrued` + daily degree-days via `pestAdvisoryPressure`); the `crop:infection` observation alert now uses the crop disease profile's `actionThreshold` instead of a fixed 0.5 | F2 test: next-day forecast alert fires on seed 1 with `forecastPressure > actionThreshold`; `crop:infection:F-001` fires at 0.30 pressure for corn (0.22 threshold) |
| F3 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#humidityLeafWetnessDiseaseLens` (real `diseaseInfectionPressure` + `diseaseSeverityYieldFactor` seeding; no `proxy` flag) | F3 test: control arm has pressure/wetness, lower biological yield; careful arm is clean |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` `scout_field` (weather + degree-days into `pestPressureComponents`, persisted disease merge, per-guild `epidemiologyByGuild`, `leafWetnessHours`/`infectionPressure` payload); `field-work-advisory.ts#pestEpidemiologyAdvice` reused per guild | F4 test: fixture 0.42/15 returns 0.42 pressure, 15 h, disease profile `gray_leaf_spot` at 0.42, weed guild still reports `waterhemp` |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (corn, corn_early → `gray_leaf_spot`; soybean → `white_mould`; winter_wheat → `fusarium_head_blight`) | F5 test: corn window alert fires at 0.25 inside the window, returns null past it |
| F6 | Medium | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk` (`treatmentProfileForGuild` → `pestTreatmentDecision`, catalog crop value, action/economic thresholds, greenhouse `diseaseFactor`); `lat.md/tool-catalog.md` | F6 test: 0.42 pressure is `treat` with economic threshold 0.253; 0.2 pressure + 92% greenhouse becomes `treat` via 1.7 factor |
| F7 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`relativeHumidityPct` field row) | F7/F8 test: `get_field_status` field row publishes numeric `relativeHumidityPct` |
| F8 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (detailed/coarse confidence bands include `relativeHumidityPct`; `get_field_microclimate.localWeather` already carried it) | F7/F8 test: `get_weather_forecast { days: 1 }` confidence has a humidity p10/p50/p90 band |
| F9 | Low | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` already accepts a `weather` argument; production callers pass regime-aware `weatherForStateRead` / `weatherForRunDay` (`agronomy.ts`, `transplants.ts`, `greenhouse.ts`); `pestForecastAlerts` uses `forecastWeatherWithConfidence` with `state.climate` | Verified in source; no raw `dailyWeather` in production call paths (tests may use the default argument) |
| F10 | Low | Implemented and verified | `tests/unit/engine/humidity-leaf-wetness-disease.test.ts` | F10 test: seed 1 days 105–295 show variable wetness, pressure above the action threshold, higher mean pest quality with timed fungicide, and a harvest severity factor below 0.92 unsprayed vs above it sprayed |

Unrelated pre-existing failure observed while running the neighbouring read-surface test file: `tests/unit/engine/p2-environmental-observability.test.ts` fails in the apiary foundation path (`apiaryRules.daily_nectar_flow_kg` undefined in `src/farmbench/tools/registry/foundation.ts`); it does not touch this finding set.
