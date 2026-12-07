# Stage 1 — Identity, catalog and discovery

**Verdict: Fully functional.** The `domestic_well` source is catalog-backed, validated, uniquely identified and visible to the agent.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Catalog row | well, 150 LPM, 25 ML/yr, 1.8 kWh/ML, 12¢/kWh, 92% reliability | `catalog/data/water/water.json:5-12` | source-verified |
| Loader | bundled JSON → typed catalog | `catalog/water.ts:10` | source-verified |
| Validator + duplicate-id guard | schema validate then Set-based duplicate rejection | `catalog/water.ts:17` | source-verified |
| Lookup | `waterSourceById` | `catalog/water.ts:41` | source-verified |
| Reliable flow | `clamp(reliability,0,1) × max_flow_lpm` = 138 LPM | `catalog/water.ts:49` | source-verified |
| Drought availability | well: `1 − 0.25·severity` | `catalog/water.ts:63`, `:74` | source-verified |
| Cost/ML | `volume × kWh/ML × ¢/kWh` | `catalog/water.ts:82` | source-verified |
| Daily capacity | reliable flow × drought availability, rounded | `catalog/water.ts:101` | source-verified |
| snake_case → `WaterSourceLike` | every field mapped | `tools/registry/water.ts:87-103` | source-verified |
| Public read | `get_water_status` lists sources with reliability, availability, capacity and cost | `tools/registry/water.ts:111-241` | source-verified |

## Trace

Registration: `get_water_status` (order 103, domain `water`, phase `*`) in `waterToolEntries` (`tools/registry/water.ts:107`). Availability: core water domain, always provider-visible. Handler: reads persisted rights and the catalog, computes crop demand × stage weight, calls `selectWaterSource`, and returns per-source `reliabilityPct`, `droughtSeverity`, `availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `recommended`. No state mutation. Persisted state: `state.water` echoed verbatim. Observation: source rows + recommendation/blocked reason. Ledger/NAV: none.

## Notes

- The 92% reliability is applied once when computing `reliableFlowLpm` (138) and once more via `capacityLpm`; both are the documented "reliable flow" basis, not a double-charge.
- The full `IRRIGATION_STAGE_WEIGHTS` table is not returned here (DW-09); only the current stand's weight and peak stages.
