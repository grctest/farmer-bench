# Stage 1 — Identity, catalog and discovery (river surface right)

Verdict: **Fully functional** [source-verified].

- `water.json`: surface source, 420 LPM, 80 ML/year, 75% reliability, 0.9 kWh/ML; `loadWaterCatalog` with duplicate-id guard; `waterSourceById`; `waterSourceReliableFlowLpm` = 0.75 × 420; `get_water_status` exposes it.
- The surface cutoff is `0.35 + (1 − 0.75) × 0.5 = 0.475`.
- Trace: `src/farmbench/catalog/water.ts`, `catalog/data/water/water.json`.
