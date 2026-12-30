# Stage 4 — Infection pressure

Question: do wetness hours convert into disease infection pressure on the stand?

## Evidence

- `runtime-probed` (gray leaf spot profile, corn; `degreeDays 400`, canopy 0.65, inoculum 0):
  `leafWetnessHours 0 → 0.000`, `8 → 0.054`, `16 → 0.271`, `24 → 0.325`.
- `runtime-probed` (seed 1 corn season, days 105–295, accumulated GDD from `dailyWeather`):
  max pressure **0.48**, mean **0.093**; **26** days above the 0.22 action threshold; **0** days above the 0.5 alert threshold; leaf-wetness ≥ 12 h on 28 of 191 days.
- `source-verified`:
  - `src/farmbench/engine/pests.ts#diseaseInfectionPressure` (line 1002):
    `thermal (GDD / degreeDayThreshold) × clamp((LWH − 0.5·wetThreshold)/wetThreshold) × canopy × (0.6 + 0.4·inoculum)`, clamped 0..1.
  - `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (line 2000): picks the crop's disease profile (`profileForCropState`), computes pressure at lines 2083–2104 using `stand.gddAccrued`, `CANOPY_SUSCEPTIBILITY_BY_STAGE`, rotation inoculum, and applies `×0.3` when `sprayControlRecently(..., 'disease')` (21 calendar days).
  - `src/farmbench/engine/agronomy.ts`: `pestPressureComponents` (line 915) is now weather-aware (`pestWeatherInputFor(localWeather)` at 1696) and `fieldPestQuality` (line 1047) receives `diseaseFactor = greenhouseDiseaseSettlementFactor × (1 + 0.5·infectionPressure)` (line 1785). The same `infectionPressure` is merged into the profile-selection components (lines 1705, 1762).
  - `src/farmbench/engine/agronomy.ts` persists `{ infectionPressure, leafWetnessHours }` to the stand at line 2013.
- `source-verified` docs: `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/weather.md#Daily weather` describe the wetness/GDD/inoculum model.

## What works

- Infection pressure is a real, weather-driven number: it responds strongly to leaf-wetness hours and accumulated degree-days, is stage-gated, and uses prior crop history as inoculum.
- Pressure flows into settlement twice: through the daily `pestQuality` product (`1/(1+0.5p)`) and through `pestPressureComponents`/profile choice.
- A recent completed fungicide cuts the computed pressure to 30% for 21 days.
- The persisted value is published by `get_field_status`, `get_observation` (on the field), and `get_disease_risk`.

## What is broken / missing for an agent

1. **Stale pressure (High).** `agronomy.ts` only publishes `{ infectionPressure, leafWetnessHours }` when `infectionPressure > 0`, and `advanceCropStandTick` never clears those fields. A wet-day pressure therefore sticks indefinitely; a dry spell cannot zero it. This stale value is what `get_field_status`, `get_disease_risk` and (critically) the harvest branch in `crop-completion-harvest.ts` read.
2. **The 0.5 observation alert is barely reachable.** In the seed 1 corn model the maximum was 0.48, so `crop:infection` (threshold 0.5) never fired. `get_disease_risk`'s hard-coded `treat` band is also 0.5.
3. **No multi-day accumulation** in pressure beyond the growing-season GDD term; a single 16-hour wet day after enough GDD jumps from 0 to 0.27.
4. **Inoculum is only history-derived** (crops in `fieldHistory`/3); a first-year field has zero inoculum, capping pressure at 0.6× the thermal/wetness product.

## How to fix

- `src/farmbench/engine/agronomy.ts` (≈2013): always include `infectionPressure` and `leafWetnessHours` in telemetry so the persisted fields track the tick (clearing to 0 on dry days).
- `src/farmbench/engine/pests.ts#cropWeatherStress` / `observe-alerts.ts`: base the alert threshold on the profile's `actionThreshold` (e.g. 0.22 for gray leaf spot), not a global 0.5.
- If the intent is continuous pressure, keep a short wetness lookback in `diseaseInfectionPressure` and price it in the settlement; otherwise document the single-day semantics.

## Verdict for the stage

**Works, but the persisted read is sticky.** The pressure model is live and well-connected; the telemetry clearing bug and the hard-coded 0.5 threshold are real agent-facing defects.
