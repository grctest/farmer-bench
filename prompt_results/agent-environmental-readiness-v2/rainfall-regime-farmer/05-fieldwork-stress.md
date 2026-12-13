# Stage 5 - Fieldwork and stress effects

Do rain-driven trafficability and crop water stress change real daily
decisions?

## What works

- Trafficability is judged by `isTrafficable`/`soilTrafficabilityReason`
  from frozen ground (< 2 C) and two wet ceilings (plant-available water
  fraction 0.85 or WFPS 0.75), and is published per field in the observation
  (`src/farmbench/engine/soil.ts:402-474`, `676-678`;
  `src/farmbench/engine/observe-views.ts:1902-1919`). `source-verified`.
- Planting and harvest refuse an untrafficable field unless the caller passes
  `trafficOverride`, and the override is priced in mud wear/fuel settlement
  (`src/farmbench/tools/registry/field-work.ts:191-195`; planting at
  `registry-work-order-planting.ts:832-842`). `source-verified`.
- Water stress is settled through stage-specific ET deficits, not a single
  scalar: `WATER_STRESS_KY` and `etDeficitYieldFactor`
  (`lat.md/crops.md#Yield and harvest`; `src/farmbench/engine/yield.ts`), fed
  in the agronomy tick by `etWaterQualityFactor`
  (`src/farmbench/engine/agronomy.ts:1891-1908`). `source-verified`.
- Soil water updates from rain and et0 at quarter-day scale through
  `updateSoilWithFlux` (`lat.md/weather.md#Field weather and soil settlement`;
  `src/farmbench/engine/soil.ts#updateSoilWithFlux`). `source-verified`.

## Gaps

- Work windows gate on smoke, lightning and trafficability, not on rain
  forecast (`lat.md/weather.md#Work windows`;
  `src/farmbench/engine/work-windows.ts#assessWorkWindow`). A spray or plant
  can be booked into a forecast rain band; only `get_spray_stop_status`
  surfaces a stop-rule breach as an advisory
  (`src/farmbench/tools/registry/observability.ts:2825-2879`).
  `source-verified`.
- Because wet days are over-frequent (stage 4), trafficability blocks and
  waterlogging stress fire more often than the Ames anchor implies, though the
  lighter wet-day amounts offset total water. `source-verified` direction;
  magnitude `not re-probed`.

## Agent consequence

Rain changes real decisions through trafficability and ET deficit. The regime
calibration error shifts how often those decisions bind, but the mechanics are
live.
