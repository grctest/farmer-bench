# Stage 1 — Field soil texture orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` in each field row (`src/farmbench/engine/observe-views.ts:1846-1862`), plus live `waterFilledPoreSpace` (`:1751-1752`) and `trafficabilityReason` (`:1761`).
- These are derived from real state: `src/farmbench/engine/soil.ts#createSoil` (`:189-215`) seeds `fieldCapacityMm = fieldCapacityMmForTexture(texture)` and `wiltingPointMm = wiltingPointMmForTexture(texture)` (`:263-270`), with `waterMm = fieldCapacity × 0.7`.
- `hydraulicConductivityMmPerHour` (`:273-289`) and `infiltrationCapacityMm` (`:292-297`, = conductivity × 2) are computed from texture and organic matter; textures are the six in `SOIL_TEXTURES` (`:26-36`).
- `lat.md/crops.md#Soil` labels the capacity/wilting values "provisional"; the observation does not carry an `evidenceStatus` flag, so an agent cannot tell calibrated from provisional values.

Design intent: `lat.md/crops.md#Soil` ("Texture drives fieldCapacityMmForTexture, wiltingPointMmForTexture, infiltrationCapacityMm and hydraulicConductivityMmPerHour").
