# Stage 1 — Field soil texture orientation

**Question:** does the agent see each field's texture and its derived water properties? **Verdict: partial — texture label and water state are visible; derived properties are not.**

## Design intent
`lat.md/crops.md#Soil` says `createSoil` seeds texture-based properties and lists `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm` and `hydraulicConductivityMmPerHour`. `lat.md/tool-domains.md#Schema fallbacks` requires expressible read tools; `lat.md/tool-catalog.md#Observation and memory` covers observation tools.

## What works
- `createSoil(texture)` derives field capacity, wilting point, saturation, bulk density and initial N pools from a six-texture table (`src/farmbench/engine/soil.ts:26-36,157-215`; `:263-269`).
- `get_field_status` returns `soil.texture`, `soilWaterMm`, `soilTempC`, N/P/K and pH, plus `waterFilledPoreSpace` and `trafficabilityReason` (`src/farmbench/tools/registry/observability.ts:250-268`). `buildObservation`'s `FieldObservation` mirrors this (`src/farmbench/engine/observe-views.ts:1173-1183`).
- `get_soil_report` provides a texture prior from soil-test history (`src/farmbench/tools/registry/observability.ts:941-950`).
- Fallback schemas expose `fieldId`/`field_id` for all these reads (`src/farmbench/tools/input-schema-fallbacks.json`).

## What is broken for an AI agent
- `fieldCapacityMm`, `wiltingPointMm`, infiltration capacity and hydraulic conductivity are **not returned by any tool**. The agent sees a texture string (e.g. `loam`) but not the numeric water-holding bounds the persona is supposed to reason about; it must memorize an out-of-band table.
- `waterFilledPoreSpace` is shown, but with seed-1 WFPS ≤ 0.348 it gives no texture-discriminating signal in practice.

## How to fix
1. Add a `waterProperties` block to `get_field_status`/`FieldObservation` with `fieldCapacityMm`, `wiltingPointMm`, `saturationMm`, `infiltrationCapacityMmPerHour`, `hydraulicConductivityMmPerHour` and `plantAvailableWaterMm` computed from the live `field.soil`, plus the texture label. Cite `src/farmbench/engine/soil.ts:263-297` as the single source.
2. Add a seeded test that two fields with different textures produce distinct, observable water properties before any crop is planted.
