# Stage 1: Identity and catalog

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `lime` is a catalog product, `base_price {3500, t}`, supplier `coop_standard`, with the note "The source writes t; its intended ton conversion is unresolved." ([[../../../src/farmbench/catalog/data/products/soil_amendment.json]]:5-20). | source-verified |
| Premise check | The catalog `soil_amendment` category has **five** products: lime, compost, biochar, mycorrhizal inoculant, seed treatment (soil_amendment.json:5-60). The prompt's "only catalog soil amendment" is stale. | source-verified |
| Tool | `apply_lime` is registered in `M/A/E` with a hand-written schema ([[../../../src/farmbench/tools/registry/field-work.ts]]:587-623). | source-verified |
| Product gate | The handler requires a catalog `soil_amendment` product priced per `t` ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:38-56). | source-verified |
| Price authority | Purchase prices from the catalog; caller price args are ignored ([[../../../src/farmbench/engine/input-market.ts]]:661; [[../../../src/farmbench/tools/registry-work-orders.ts]]:1196-1214). | source-verified |

## Trace

- Public action: `apply_lime` (field-work.ts:590).
- Handler: `createLimeWorkOrder` (registry-work-order-lime.ts:27).
- Engine constants: `LIME_HOPPER_CAPACITY_KG = 400`, `LIME_PH_CEILING = 7`, `LIME_VRA_TARGET_PH = 6.8` (registry-work-order-lime.ts:21-23).

## Findings

- **L-3 (Low):** the "only soil amendment" premise in the prompt/prior docs is stale, and the lime ton conversion is explicitly unresolved in the catalog note (soil_amendment.json:15).

## Stage verdict

**Pass** for identity/price authority; the premise caveat is recorded as L-3.
