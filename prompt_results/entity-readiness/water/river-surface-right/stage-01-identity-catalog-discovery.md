# Stage 1 — Identity, catalog and discovery

**Verdict: Fully functional.** `river_surface_right` is a catalog-backed, validated, uniquely identified source visible to the agent.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Catalog row | surface, 420 LPM, 80 ML/yr, 0.9 kWh/ML, 11¢/kWh, 75% reliability | `catalog/data/water/water.json:16-23` | source-verified |
| Loader / validator / dup guard | bundled JSON, schema, Set duplicate rejection | `catalog/water.ts:10`, `:17` | source-verified |
| Lookup | `waterSourceById` | `catalog/water.ts:41` | source-verified |
| Reliable flow | `0.75 × 420 = 315` LPM | `catalog/water.ts:49` | source-verified |
| Drought availability | surface cutoff `0.475`; `1 − severity/0.475`, 0 at/above | `catalog/water.ts:76-78` | source-verified |
| Cost/ML | `1 × 0.9 × 11 = 9.9 → 10¢` | `catalog/water.ts:82` | source-verified |
| Daily capacity | `315 × availability`, rounded | `catalog/water.ts:101` | source-verified |
| snake_case → engine | all fields mapped | `tools/registry/water.ts:87-103` | source-verified |
| Public read | per-source reliability, availability, capacity, cost, recommended | `tools/registry/water.ts:152-171` | source-verified |

## Trace

`get_water_status` (order 103, `water`, `*`) exposes the surface source with `reliabilityPct: 75`, the current `droughtSeverity`, `availabilityFactor` (the cutoff formula), `reliableFlowLpm: 315`, `capacityLpm` and `costCentsPerMl`. Pure read; no mutation. The stage-weight table is not fully exposed (RS-11).
