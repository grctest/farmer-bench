# Stage 1: Identity and catalog

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| SKUs | Five catalog products, all category `crop_protection`, unit `L`, `coop_standard`, `low` provenance: herbicide-broadleaf 1,850, herbicide-grass 2,200, insecticide-generic 3,400, fungicide-generic 4,100, fungicide-blight 4,800 ¢/L (`src/farmbench/catalog/data/products/crop_protection.json`). | source-verified |
| Engine labels | Each SKU has a `ProtectionLabel` with max rate, PHI, wind, bloom restriction, rainfast, buffer, stage cutoff, plant-back, annual max and temperature band (`src/farmbench/engine/application-constraints.ts:696-769`). | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`). | source-verified |
| Price authority | Catalog base × state multipliers in `placeInputOrder` (`src/farmbench/engine/input-market.ts:661, 751-831`); caller price keys are never read. | source-verified |
| Reachable | `order_input` (`src/farmbench/tools/registry/inputs.ts:158-165`) and `spray_field` (`src/farmbench/tools/registry/field-work.ts:366-465`) are registered phase `M/A/E`. | source-verified |

## Trace

- Public tools: `order_input`, `spray_field`, `get_crop_protection_label` (`src/farmbench/tools/registry/w3-read-tools.ts:224`).
- Loaders: product manifest (`src/farmbench/catalog/products.ts`); labels are engine constants (`src/farmbench/engine/application-constraints.ts:696-769`).
- Persisted state: inventory lots in litres; label data is code-level.

## Findings

None at this stage.

## Stage verdict

**Pass.**
