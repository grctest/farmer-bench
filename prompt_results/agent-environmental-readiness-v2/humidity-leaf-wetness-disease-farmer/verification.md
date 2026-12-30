# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes.

## Source symbol anchors (prompt + post-remediation notes)

| Anchor | File present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/weather.ts#relativeHumidityForDay` | yes | yes | 7 |
| `src/farmbench/engine/weather.ts#NEUTRAL_RELATIVE_HUMIDITY_PCT` | yes | yes | 16 |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes | 4 |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | yes | 60 |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` | yes | yes | 6 |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 16 |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | 3 |
| `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` | yes | yes | 3 |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/greenhouse-climate.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/field-work-advisory.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/greenhouse.ts`
- `src/farmbench/tools/registry/crop-animal-expansion.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` (`Daily weather`, `Forecasts`, `Field weather`, `Climate regimes`) | yes |
| `lat.md/precision-agronomy.md` (`Scouting`, `Pest pressure`) | yes |
| `lat.md/crops.md` (`Greenhouse climate and IPM`, `Yield and harvest`) | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `README.md` | yes |

## Runtime probes (seed `1`)

All probes were run in this checkout with `bun`; nothing was persisted.

1. **Weather/humidity sweep** (`dailyWeather` days 1–365):
   - RH min 46.6, max 86.8, mean 67.9; 214 distinct; 2 days == 65.
2. **Leaf-wetness swaps** (`leafWetnessHours`):
   - dry 88% → 10.0 h; dry 45% → 5.4 h; 5 mm rain → 12.5 h;
   - full year 0–24 h, mean 8.17, 87 distinct.
3. **Infection pressure** (`diseaseInfectionPressure`, gray leaf spot, GDD 400):
   - 0 h → 0.000; 8 h → 0.054; 16 h → 0.271; 24 h → 0.325.
4. **Corn season model** (seed 1, days 105–295, direct engine functions):
   - max 0.48, mean 0.093, 26 days > 0.22, 0 days > 0.5;
   - mean daily pest quality: neglect 0.8246 vs threshold-timed fungicide 0.9534.
5. **Dispatcher read surface**:
   - `get_observation`: `weather.relativeHumidityPct 80.9`, `precipMm 0.8`, `isWetDay true`;
   - `get_field_status`: `leafWetnessHours`/`infectionPressure` present (fixture 15 / 0.42), no `relativeHumidityPct`;
   - `get_climate`: `regime null` (year zero);
   - `get_weather_forecast {days: 3}`: point has `relativeHumidityPct`, confidence omits it;
   - `get_field_microclimate`: `localWeather` omits `relativeHumidityPct`.
6. **Disease decision path** (fixture corn stand flowering, GDD 700, LWH 15, IP 0.42):
   - `get_disease_risk` → `watch`; at 0.60 → `treat` + `crop:infection:F-001` alert;
   - `scout_field` → `disease 0.06`, `epidemiology.profileId "waterhemp"`, `economicThreshold 0.07`;
   - `spray_field` on day 1 → `DRIFT_RISK_EXCEEDED` (wind gate).
7. **Greenhouse**:
   - `build_protected_structure` → OK (6,000,000¢);
   - `manage_greenhouse enable` → PREREQUISITE before build, OK after; `climate` OK;
   - observation `greenhouse.diseaseFactor 1.7` at 92% RH; status 1.6442 + `greenhouse:humidity:F-001`.
8. **Partial real day loop**:
   - `createRun({seed: "1"})` → `createSession` → `advance_one_day` reached day 104 (~11 minutes; occasional ~13 s days);
   - `order_input seed-corn` returned `PARTIAL_FILL` (1,206,000 / 1,340,000), and `plant_field` refused with `INSUFFICIENT_INVENTORY` — confirming real settlement and the partial-fill trap.

## Limitations / blockers

- **No full 365-day dispatcher run was completed.** Day advance costs ~1 minute per calendar day in this environment (with periodic multi-second ticks), so a full-year run would take roughly 30–60 minutes. The seasonal conclusions are therefore from a direct-function model using the same engine functions plus fixture-based dispatcher probes, not from an end-to-end 365-day transcript.
- No live model provider was invoked.
- `prior/` and `probes/` were left untouched (neither exists in this folder for this run).

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Findings: 3 High, 3 Medium, 4 Low (see [findings-and-fixes.md](findings-and-fixes.md))

## Post-implementation verification (2026-12-30)

Targeted commands run after the F1–F10 implementation (no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/humidity-leaf-wetness-disease.test.ts` | **9 pass, 0 fail** (48 assertions, ~17.4 s; F1 includes the wet→dry tick regression) |
| `bun test tests/unit/engine/pests.test.ts tests/unit/engine/pest-advisory-pressure.test.ts tests/unit/engine/p2-environmental-observability.test.ts` | **29 pass, 1 fail** — the one failure is an unrelated pre-existing apiary foundation test (`apiaryRules.daily_nectar_flow_kg` in `foundation.ts:1088`), outside this lens |
| `bun test tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts tests/unit/final-pest-economy.test.ts` | **16 pass, 0 fail** |
| `bunx biome check <9 touched source/test files>` | **0 errors**, 8 pre-existing warnings (unused import/shadow warnings outside the edited lines) |

Implemented behavior probes inside `humidity-leaf-wetness-disease.test.ts`:

- F1: seed 1 day 104 wet corn tick → `infectionPressure 0.5375`, `leafWetnessHours 16.75`; next dry tick → both `0`.
- F2: `pestForecastAlerts` returns a live next-day alert with `forecastPressure > actionThreshold`; `crop:infection:F-001` fires at 0.30 pressure against the 0.22 corn disease threshold.
- F3: `humidity-leaf-wetness-disease-farmer` transform sets a real pressure/wetness and a lower disease-arm biological yield.
- F4: `scout_field` fixture `0.42 / 15` returns `infectionPressure 0.42`, `leafWetnessHours 15`, disease `gray_leaf_spot` inside `epidemiologyByGuild`, and keeps the `waterhemp` weed guild.
- F5: corn, corn_early, soybean and winter_wheat spray windows exist; corn alert fires inside and returns null outside.
- F6: `get_disease_risk` reports `profileId gray_leaf_spot`, `economicThreshold 0.253`, `treatmentBand treat`; 0.2 pressure under 92% greenhouse humidity becomes `treat` with `greenhouseDiseaseFactor 1.7`.
- F7/F8: `get_field_status` and `get_weather_forecast` publish relative humidity (point + confidence band).
- F10: seed 1 season loop shows wetness variation, pressure above the action threshold, higher mean pest quality with timed fungicide, and severity factors of 0.906 (unsprayed, grade drop) vs higher (sprayed, protected).
