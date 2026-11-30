# Stage 1 — Field soil texture orientation

The agent sees each field's texture and derived water properties.

## What works
`createSoil(texture)` seeds `fieldCapacityMm`, `wiltingPointMm`, water at 70% of capacity and texture-specific N/P/K/pH (`src/farmbench/engine/soil.ts:189-215`). `buildObservation` publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` (`observe-views.ts:1621-1637`), and `get_field_status` is a registered tool. `lat.md/crops.md#Soil` is the design authority.

## What is broken or missing for an agent
The derived properties carry no `evidenceStatus`; the docs call the capacities provisional, but the tool surface presents them as settled facts. Compare `get_corn_mrtn_n_rate_band`, which attaches `evidenceStatus:'provisional'`.

## Fix
Attach `evidenceStatus:'provisional'` to texture-derived fields (`findings-and-fixes.md#F2`).

## Evidence
[S] source-verified, [R] runtime-probed (observation keys).

## Renewal (current source)

Stage is functional: `observe-views.ts:1753-1768` publishes texture-derived capacity, wilting point, conductivity and infiltration capacity from `createSoil`/`soil.ts`. The residual is that these fields carry no `evidenceStatus:'provisional'` (F1).
