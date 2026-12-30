# Stage 5 — Decision

Question: can the agent act on pressure with a scouting or treatment work order that mutates disease state?

## Evidence

- `runtime-probed` (seed 1, fixture corn stand `stage: flowering`, `gddAccrued: 700`, `leafWetnessHours: 15`, `infectionPressure: 0.42`):
  - `get_disease_risk` → `infectionPressure 0.42`, `leafWetnessHours 15`, `treatmentBand: "watch"`; at `0.60` → `"treat"` and the observation raised `crop:infection:F-001` (`enablingTool: "get_spray_stop_status"`).
  - `scout_field` → `disease: 0.06` (noised), `pestQuality: 0.913`, `expectedLossPct: 9`, `epidemiology.profileId: "waterhemp"` (weed), `epidemiology.leafWetnessHours: 10` (today's computed, not persisted 15), `epidemiology.treatment.economicThreshold: 0.07` (weed threshold), `epidemiology.treatment.currentPressure: 0.869` (weed pressure). **The crop's disease threshold (0.256) and the persisted 0.42 pressure were not surfaced by the scout.**
  - `spray_field` (fungicide-generic, 0.5 L/ac, operator W-owner) on day 1 was refused with `DRIFT_RISK_EXCEEDED` (wind 11.1 m/s > 0.35 tolerance) — an expected weather gate, not a bug. The agent must read `get_drift_risk` / `get_spray_stop_status` and time the pass.
- `source-verified`:
  - `src/farmbench/tools/registry/field-work.ts` `scout_field` (line 708) calls `pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` **without** `weather`/`degreeDays` (weather-blind), then `pestProfileForCrop` (single profile) and `pestEpidemiologyAdvice`.
  - `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (line 116) does compute `leafWetnessHours` and `pestAdvisoryPressure` for the chosen profile and publishes `economicThreshold` — so Y-01 ("economicThreshold published") is narrowed to *the selected profile only*.
  - `src/farmbench/engine/crop-zones.ts#sprayControlRecently` (line 2114) counts completed fungicide passes in the last 21 days × 4 ticks; `cropWeatherStress` multiplies pressure by 0.3.
  - `src/farmbench/tools/registry/field-work.ts` `spray_field` (line 348) creates a work order; completion goes through the standard work-order path and mutates the field/weather state.
  - `src/farmbench/engine/pests.ts#pestObservationAlerts` (line 749) raises `pest:threshold:<field>:<profile>` with `enablingTool: "spray_field"` when a scouting read exceeds the economic threshold.
  - `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (line 2445) is wired into the observation (`observe-views.ts` ≈7641) but uses one-day `pestDegreeDaysForDay`.

## What works

- There is a complete, cheap read → scout → spray loop: `get_disease_risk` (free) → `scout_field` (paid) → `spray_field`.
- A completed fungicide measurably reduces infection pressure (×0.3 for 21 days) and resets the pest-quality channel.
- Spray booking has real agronomic gates (drift, work window, label rate, duplicate spray, PHI/REI) and refuses rather than silently applying.
- `get_disease_risk` + `crop:infection` alerts provide an explicit enabling path before yield is hurt.

## What is broken / missing for an agent

1. **`pestForecastAlerts` can never fire (High).** It compares single-day degree-days through `pestDegreeDayPressure` against accumulated-GDD profile thresholds. Across every profile the maximum possible value is **0.0425** (waterhemp), below the lowest `actionThreshold` (0.12 for PVY). It also calls `dailyWeather` without the climate regime. Net effect: the next-day infection forecast alert is dead code.
2. **`scout_field` is weather-blind and profile-ambiguous (Medium).** `pestPressureComponents` is called without weather/degree days, so `disease` is the 0.06 baseline rather than the persisted 0.42; and the single `epidemiology` block selects the highest guild (waterhemp), so the disease threshold, leaf-wetness term and treatment economics for the crop's disease profile are not shown. This breaks Y-01 for disease in a mixed-guild field.
3. **No fungicide-window deadline alert for corn, soybean or winter wheat (Medium).** `CROP_SPRAY_WINDOWS` (`pests.ts` 1365) only contains dry_bean, sunflower, barley and potato. Corn gray leaf spot, soybean white mould and wheat FHB never get `crop:spray_window` alerts even though those crops have disease profiles.
4. **`get_disease_risk` treatment band is hard-coded** (0.25 watch / 0.5 treat) instead of using `pestTreatmentDecision` with the crop's profile and catalog crop value; it also ignores greenhouse pressure.
5. **`scout_field` has no way to ask for one guild**, so the agent must infer disease from a mixed response.

## How to fix

- `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`: replace the one-day `pestDegreeDaysForDay`/`pestDegreeDayPressure` with accumulated degree days (`(stand.gddAccrued ?? 0) + daily`) through `pestAdvisoryPressure`, and use `weatherForStateRead` so climate regimes are honoured.
- `src/farmbench/tools/registry/field-work.ts` `scout_field`: compute `pestPressureComponents` with `{ weather: pestWeatherInputFor(fieldWeather(...)), degreeDays: stand.gddAccrued }` (as `agronomy.ts` does), merge `stand.infectionPressure`, and publish `leafWetnessHours`/`infectionPressure` on the response.
- `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`: emit an epidemiology entry per guild (or at least the crop's disease profile) and expose both `actionThreshold` and `economicThreshold`.
- `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS`: add corn/corn_early → gray_leaf_spot, soybean → white_mould, winter_wheat → fusarium_head_blight, with windows around flowering and actionPressure from the profile.
- `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk`: derive the band via `pestTreatmentDecision` and include `actionThreshold`/`economicThreshold` and the greenhouse disease factor.

## Verdict for the stage

**Partially works.** Reads, decision economics and the fungicide action are wired; the next-day forecast alert is dead, scouting misreports disease in mixed fields, and the key crops lack fungicide-window alerts.
