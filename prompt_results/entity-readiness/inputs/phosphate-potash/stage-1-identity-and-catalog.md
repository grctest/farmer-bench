# Stage 1: Identity and catalog

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | Two catalog products: `fertilizer-p2o5` {60, lb} and `fertilizer-k2o` {55, lb}, both `coop_standard`, low-confidence provenance ([[../../../src/farmbench/catalog/data/products/fertilizer.json]]:17-40). | source-verified |
| Exposed | Both are engine keys: `FERTILIZER_PRODUCTS` maps them to `phosphorus`/`potassium` ([[../../../src/farmbench/engine/fertilizer.ts]]:6-10); `isFertilizerProductId` accepts them (fertilizer.ts:17-21). | source-verified |
| Reachable | `fertilise_field` and `order_input` are registered in `M/A/E` ([[../../../src/farmbench/tools/registry/field-work.ts]]:568-585; [[../../../src/farmbench/tools/registry/inputs.ts]]:155-165). | source-verified |
| Executed | Handler requires category `fertilizer`, unit `lb`, and a supported nutrient-basis product ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1232-1246). | source-verified |
| Price authority | Caller price args are ignored (registry-work-orders.ts:1196-1214); purchase prices from `product.base_price` ([[../../../src/farmbench/engine/input-market.ts]]:661, 756-812). | source-verified |

## Trace

- Conversion: P₂O₅→elemental P (×0.4364) at fertilizer.ts:81 / soil.ts:829-832; K₂O→elemental K (×0.8302) at fertilizer.ts:83 / soil.ts:834-837.
- Units: catalog `lb` is the P₂O₅/K₂O basis; the soil pool is elemental kg/ha.

## Stage verdict

**Pass.** Both products are catalog-backed and single-registered, with catalog price authority.
