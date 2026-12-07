# Stage 3: Application mechanics

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `fertilise_field` schema via `schemaWithExtraArgs` ([[../../../src/farmbench/tools/registry/field-work.ts]]:568-585). | source-verified |
| Executed | Completion routes `fertilize_soil` to `applyFertilizerWorkOrder` ([[../../../src/farmbench/engine/crop-operations.ts]]:448). | source-verified |
| Conversion | P branch `p2o5KgHaToElementalPKgHa(rateKgHa)` ([[../../../src/farmbench/engine/fertilizer.ts]]:80-82); K branch likewise (fertilizer.ts:83-84); P/K ignore the N retention factor by design (fertilizer.ts:74-84). | source-verified |
| Pool mutation | `applyNutrients` → `applyNutrientFlux` adds to `phosphorusKgHa`/`potassiumKgHa` ([[../../../src/farmbench/engine/soil.ts]]:683-692, 747-788). | source-verified |
| Runoff thresholds | `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90` (soil.ts:1355, 1357); loss above the band is 2% of excess × transport (soil.ts:1420-1456). | source-verified |
| Runoff caller | `runoffForField` is called in the agronomy weather pass ([[../../../src/farmbench/engine/agronomy-field-weather.ts]]:358) and automation ([[../../../src/farmbench/engine/automation.ts]]:299). | source-verified |
| Inventory consumed | Completion consumes `rate × acres` lb and posts fertilizer/inventory (crop-operations.ts:474-480, 546-565). | source-verified |

## Trace

- Public action: `fertilise_field` (field-work.ts:571).
- Handler: `createFertilizerWorkOrder` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1190).
- Engine mutation: soil P/K pools (soil.ts:747-788); P stratification updated only for `fertilizer-p2o5` (crop-operations.ts:618-626).
- Scheduler/Night: activation or queue at registry-work-orders.ts:1676-1679; runoff settles in the agronomy pass.
- Observation: P/K runoff readout ([[../../../src/farmbench/engine/observe-views.ts]]:2197).

## Findings

- **PK-1 (Medium):** runoff is zero on an unmanaged field. `runoffForField` returns `{0,0}` unless the field has a crop stand, residue, or an erosion record (soil.ts:1392-1397). A pre-plant P/K application to a bare field therefore cannot exhibit the documented runoff loss until a stand or residue exists.

## Stage verdict

**Partial.** Application genuinely moves elemental P/K into the soil and the threshold runoff path is live, but its loss term is gated to managed fields.
