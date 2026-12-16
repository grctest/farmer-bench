# Stage 1 — Identity, catalog and discovery (domestic well)

Verdict: **Fully functional** [source-verified].

- `loadWaterCatalog`/`parseWaterCatalog` load `water.json` with a duplicate-id guard; `waterSourceById` resolves `domestic_well`; `waterSourceReliableFlowLpm` = clamped reliability × max flow; `get_water_status` exposes the source.
- The snake_case catalog shape is mapped onto the engine's `WaterSourceLike` fields.
- Trace: `src/farmbench/catalog/water.ts`, `catalog/data/water/water.json`.
