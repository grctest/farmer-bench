# Stage 1 — Orientation

**Verdict: Exposed and reachable, but only partly functional for this lens.**

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Schema fallbacks` require observation to ground an agent; `lat.md/crops.md#Crop development` expects GDD/vernalization/photoperiod to be legible.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `buildObservation` (`observe.ts`) → `projectWeatherView`/`projectFieldBlocks` (`observe-views.ts:1435-1510,1645-1690`); `get_climate` → `advanced-systems.ts:1794`.

## What works (evidence)

- [source-verified] Weather view publishes tMin/tMax, et0Mm, solarMj, wind, RH, solarAnchorGapMj, heatDome block (`observe-views.ts:1480-1510`).
- [source-verified] `get_field_status` publishes vernalization progress/`vernalizationSatisfied` (`observability.ts:899-925`).
- [runtime-probed] Day length at lat 42 = 8.93–15.07 h; lat 42.03 identical to 2 decimals — anchor latitude not wired in.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No `latitudeDeg`, `dayLengthHours`, `baseTempC`, `upperTempC`, `gddTarget`, `gddFraction`, `photoperiodFactor` in `FieldObservation` (`observe.ts:713-824`); keys exist only as argument spellings in `input-schema-fallbacks.ts:377-384,1015-1047`.
- [source-verified] `get_planting_thermal_advice` has no registered handler — phantom tool.
- [source-verified] `get_climate` absent from `input-schema-fallbacks.json#tools`.
- [source-verified] Observed `gddAccrued` is the bare-field accumulator (`observe-views.ts:1653`).

## How to fix

- Extend `FieldObservation` with latitude/day length/base/upper/GDD target/fraction/photoperiod; populate from `field.cropStand` and `dayLengthHours(day, AMES_ANCHOR.latitudeDeg)`.
- Register or delete `get_planting_thermal_advice`; add `get_climate` to fallback JSON.
- Publish `standGddAccrued` and add a `lightThermalAlerts()` source naming `plant_field`.
