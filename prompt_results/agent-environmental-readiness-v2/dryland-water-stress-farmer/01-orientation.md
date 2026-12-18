# Stage 1 - Orientation

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts` ~496)
  publishes `soilWaterMm`, soil texture and nutrient pools (~589-600), the
  resolved Ky stage and Ky with a fallback flag (~940-951), `etDeficitFactor`
  and a derived ET demand/actual/deficit block (~953-971). The full field
  observation adds field capacity, wilting point and hydraulic properties
  (`src/farmbench/engine/observe-views.ts` ~3641-3657).
- Rain is on the field record (`rainMmLast24h`, `rainMmLast48h`,
  `seasonPrecipMm`; written at Night from
  `src/farmbench/engine/agronomy.ts` ~1564-1566).
- `get_climate` reports the active multi-year regime and its catalog
  definition (`src/farmbench/tools/registry/advanced-systems.ts` ~2884).
- `get_weather_forecast` gives 1-7 day forecasts with bands; the detailed
  central-80% bands need a `weather_premium` subscription
  (`src/farmbench/tools/registry/observe.ts` ~500-560).
- `get_events` lists drought events, and `arm_disaster_campaign` with
  `eventId` publicly arms one on a future day
  (`src/farmbench/engine/events.ts#armCatalogEvent`).

## Gaps for an agent

- No joined decision view: soil water, Kc, forecast ET and stage Ky are never
  combined into "days until stress at this stage", and Kc is not published at
  all (Medium, **M3**).
- The ET numbers shown are derived, not settled: `etActualMm` is
  `et0 x etDeficitFactor`, `etDeficitFactor` is the pre-amendment
  `min(availability, Ky)`, and `waterStressKy` is a third number
  (Medium, **M4**).
- A declared drought is not reflected in the weather view or the rain record,
  even though the soil settlement zeroes rain and raises ET 1.5x
  (Medium, **M5**).
- The water-stress alert points at `get_soil_report` (soil tests) and advises
  irrigation on a no-irrigation lens (Medium, **M6**).
- In the canonical zoned opening there is no whole-field stand, so the Ky
  readout describes a stand that does not exist while zone stands carry
  waterQuality 1 (Critical, **C1**).

## Verdict

**Exposed and functional** for raw field/soil/weather/climate state. The
drought condition is visible and can be armed publicly, but the water numbers
are partly synthetic and the joined decision view is still missing.
