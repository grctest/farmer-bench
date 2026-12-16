# Stage 1 - Identity, catalog and discovery

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_crop_guide` / `get_field_status` observe entries; catalog id closed |
| Reachable | pass | `CROP_IDS` includes `corn`; catalog row loads from `data/crops/corn.json` |
| Executed | pass | `findCropDefinition` resolves the row; planting tool accepts the id |
| Effective | pass | GDD, window, ceiling and price read from the row, not a default |
| Observable | pass | field status publishes stage, GDD, window and forecast |
| Settled | pass | lot identity and price flow through the shared sale paths |
| Repeatable | pass | rotation/history paths accept corn every season |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| `corn` is a closed catalog id | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified |
| Row loads with display name "Corn (field)" | `src/farmbench/catalog/crops.ts#loadCropCatalog` | source-verified |
| 33,500 seeds/ac, 0.955 stand | `corn.json` planting block; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| `corn_early` is a distinct id, not an alias | `src/farmbench/catalog/data/crops/corn_early.json`; `src/farmbench/engine/yield.ts#waterStressCropIdFor` | source-verified |
| Three corn seed varieties plus early SKU | `src/farmbench/engine/varieties.ts#VARIETIES` (`corn-95rm`, `corn-105rm`, `corn-115rm`, `corn_early_95rm`) | source-verified |
| `ip_corn` approves `seed-corn` and blocks the early hybrid | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified |

## Findings

- CR-01 (Low): all corn catalog provenance is `estimate` or `fs25_reference` at
  `confidence: low`; magnitudes must be presented as provisional.
