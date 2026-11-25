# Stage 5 — Photoperiod

**Wired but one-directional and single-crop.** Day length genuinely scales development, but only as a winter brake; no crop publishes photoperiod data, no short-day response exists, and the applied factor is invisible to the agent.

## Design intent

`lat.md/crops.md#Crop development` says thermal advance is gated by `photoperiodFactor`; the persona expects day length to accelerate or delay flowering for sensitive crops.

## What works

- `dayLengthHours` is real astronomy (declination + hour angle, validated inputs) at `agronomy.ts#dayLengthHours:466-483`, and is called on every gated tick (`agronomy.ts:538`).
- `photoperiodFactor` (`phenology.ts#photoperiodFactor:661-680`) computes `clamp(dayLength/critical, 0, 1+sensitivity)` and is consumed through `effectiveGddForDay` (`phenology.ts:721-732`), so short days do slow gated development — it is not dead code.
- `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12` and `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5` are published constants (`agronomy.ts:144-148`).

## What is broken / missing for an AI agent

- `effectiveGddForDay` applies `Math.min(1, photoperiodFactor(...))` (`phenology.ts:724-731`). With a 12 h critical day, any day longer than 12 h yields factor 1. Day length can only **delay**, never accelerate; the function's own `1+sensitivity` ceiling is unreachable. The persona cannot accelerate flowering into a favourable light window.
- The gate applies only when `vernalizationIncluded` is true (`agronomy.ts:523-525`), i.e. winter wheat only. No crop JSON carries `criticalDayLengthHours`, `photoperiodSensitivity` or a long/short/none response (`catalog/data/crops/*.json`), and the `CropStand` has no such fields (`phenology.ts:56-118`), so soybean short-day sensitivity cannot be modelled.
- Latitude is the hardcoded `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:141-142,538`), not `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:19`) or any field location. The anchor's solar value now drives generation (`weather.ts:314`) but its latitude has no live consumer.
- `daylightResponseFactor` is a dead alias (`phenology.ts:685`), and neither day length nor the applied factor appears in `FieldObservation` (`observe.ts:124-192`) or any alert (`observe-alerts.ts:738-880`).

## How to fix

Decide and document semantics: for long-day crops replace `Math.min(1, …)` with the function's bounded `1+sensitivity` ceiling; keep short-day crops as a ≤1 brake. Add `criticalDayLengthHours`, `photoperiodSensitivity` and a `response: 'long'|'short'|'none'` to the crop catalog GDD block/schema and to `CropStand`/`CropStandInput`, replacing the `cropId` hardcode in `quarterlyCropGdd`. Source latitude from `AMES_ANCHOR.latitudeDeg` (or field location), retire the duplicate constant, and expose `dayLengthHours` plus the applied `photoperiodFactor` through `FieldObservation` and an alert. Add seeded long-day-earlier / short-day-later tests.

Citations: [[lat.md/crops#Crop development]], [[lat.md/weather#Daily weather]], [[lat.md/validity#Calibration and performance]].
