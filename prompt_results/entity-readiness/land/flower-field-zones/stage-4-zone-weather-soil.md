# Stage 4 — Zone weather, soil and trafficability (flower field zones)

Verdict: **Partially functional** [source-verified].

- `dynamicWaterFilledPoreSpace`, `floweringHeatGroup`, `HAIL_EVENT_INTENSITY` and `fieldZonesYieldFactor` reach zone outcomes; a wet or frozen field blocks work.
- **Gap FFZ-03 (High)**: `microclimateForField(field)` returns one location-based profile for the whole field; every zone shares one `tMin`/`tMax`/hail reading, so zone heterogeneity in weather is not simulated.
- Trace: `crop-zones.ts#microclimateForField` (1704-1713), `rollupZoneScalars`.
