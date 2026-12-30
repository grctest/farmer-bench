# Stage 1 — Identity, catalog and discovery

## Result

`river_surface_right` is catalog-backed, exposed exactly once and discoverable from the public
surface. **Mostly functional**; one observation mis-report is recorded in Stage 10.

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/water/water.json` | pass | `id: river_surface_right`, `source_type: surface`, `max_flow_lpm: 420`, `annual_limit_ml: 80`, `energy_kwh_per_ml: 0.9`, `energy_cost_cents_per_kwh: 11`, `reliability_pct: 75` |
| Loader | `catalog/water.ts#loadWaterCatalog` → `#parseWaterCatalog` | pass | Ajv-validated via `validateCatalogValue(WaterCatalogSchema)`; duplicate-id guard rejects a repeated `id` (`water.sources[i].id duplicates`) |
| Lookup | `catalog/water.ts#waterSourceById` | pass | linear find on `source.id` |
| Reliable flow | `catalog/water.ts#waterSourceReliableFlowLpm` | pass | clamps reliability factor to `[0,1]` and multiplies `max_flow_lpm`; 420 × 0.75 = 315 LPM |
| Drought availability | `catalog/water.ts#waterSourceDroughtAvailability` | pass | surface branch: cutoff `0.35 + (1 − reliability)·0.5` = **0.475**, returns `0` at `severity ≥ cutoff`, else `1 − severity/cutoff` |
| Daily capacity readout | `catalog/water.ts#waterSourceDailyCapacityLpm` | pass | `round(reliableFlow × availability)`, 1440 min/day convention |
| Catalog → engine mapping | `tools/registry/water.ts#sourceToEngine` | partial | maps `id/sourceType/maxFlowLpm/annualLimitMl/energyKwhPerMl/energyCostCentsPerKwh`; drops `reliability_pct` and `name/provenance` — operational fields preserved, see RS-09 |
| Exposure | `tools/registry/water.ts#waterToolEntries` | pass | `get_water_status` (order 103, phase `*`), `buy_water_right` (104, `M/A/E`), `test_well` (105), `set_field_setbacks` (105.2); no duplicate names (registry construction passed in a read-only `exportToolSchemas()` call) |
| Discovery | `tools/registry.ts#availableToolsForState` | pass | no `available`/`prerequisite` gate on the water entries; listed in `M/A/E` and, for `get_water_status`, `*` |
| Status readout | `get_water_status` | pass | returns `sources[]` with `id/sourceType/reliabilityPct/droughtSeverity/availabilityFactor/reliableFlowLpm/capacityLpm/costCentsPerMl/settledCostCentsPerMl/recommended`, plus `rights[].remainingLitres` and `fields[].wellCapacityMmAtAcres` |
| `get_water_status` id | — | pass | `get_water_status` is the single tool that exposes the drought cut (`availabilityFactor`, `droughtSeverity`) |

## End-to-end trace

1. `loadWaterCatalog()` reads `catalog/data/water/water.json` and validates it with
   `validateCatalogValue` (`WaterCatalogSchema`), then `parseWaterCatalog` rejects duplicate ids.
2. `waterSourceById(catalog, 'river_surface_right')` resolves the row for `buy_water_right`.
3. `waterSourceDroughtAvailability(source, severity)` computes the surface curve:
   cutoff `0.475`, `availability = severity >= 0.475 ? 0 : 1 − severity / 0.475`.
4. `waterSourceReliableFlowLpm(source, 0.75)` = 315 LPM; `waterSourceDailyCapacityLpm` =
   `round(315 × availability)`.
5. `get_water_status` recomputes `droughtSeverityForState(state)` (0 unless a `drought` event is
   active; a `drought` event is `severity: high → magnitude 1.0`, so the surface cut is 0 during any
   shipped drought event) and publishes each source row's `availabilityFactor`.

## Findings referenced

- RS-09 (Low): the engine's drought curve is resolved by source *type* from the bundled JSON rather
  than by the purchased source id.
- RS-03 (High, Stage 10): the observation `waterService` block mis-applies the well curve.
