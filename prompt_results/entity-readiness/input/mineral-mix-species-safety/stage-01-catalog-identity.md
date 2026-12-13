# Stage 1 - Catalog identity

Both mineral products must load with distinct copper levels and species scope, and a caller-declared composition must be rejected.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Both SKUs exist with distinct ids | Pass | source-verified | `src/farmbench/catalog/data/products/feed.json`: `mineral-mix` at 200c/kg and `sheep-mineral` at 240c/kg, both `coop_standard` |
| Rows validate through the product schema | Pass | source-verified | `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog` |
| Distinct copper levels | Engine-only | source-verified | `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG`: `mineral-mix.copperMgPerKg = 160`, `sheep-mineral.copperMgPerKg = 0`; `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL` reads that table |
| Species scope | Engine-only | source-verified | `FEED_COMPOSITION_CATALOG['mineral-mix'].speciesScope = ['beef_cow_calf','feedlot','dairy_cow']`; `['sheep-mineral'].speciesScope = ['sheep']`; also `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.sheep.forbidden = ['mineral-mix']` |
| Caller-declared composition rejected | Pass | source-verified | Neither the feed handler nor the minerals handler reads a caller copper/composition field; `evaluateRation` and `assessCopperPoisoning` take ids and kilograms only (`livestock-ration.ts:210-215`, `livestock-nutrition.ts:531-536`) |

## Full trace

- **Public tool:** `order_input` (purchase), `manage_livestock action=feed|minerals`.
- **Handler:** `src/farmbench/tools/registry/inputs.ts:165-455+`; `src/farmbench/tools/livestock/registry-livestock.ts:520-1148`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup:668-870`.
- **Mutation:** inventory lot on delivery (`src/farmbench/engine/input-market.ts:1097-1114`); minerals inventory and flags (`src/farmbench/engine/livestock-nutrition.ts#supplementMinerals:209-238`).
- **Night caller:** `applyNightlyCopperDose` from `src/farmbench/engine/livestock-tick.ts:1909-1923`; `applyMineralTick` on the herd tick.
- **Observation:** `assessCopperRisk`/`assess_mineral_status` (`src/farmbench/tools/registry/w3-read-tools.ts:573`), `mineralStatus` and `mineralBalanceReport` in the minerals result (`registry-livestock-followups.ts:814-815`).
- **Ledger effect:** none for composition; purchase posts the usual prepaid/cash chain.
- **Source symbols:** `FEED_COMPOSITION_CATALOG`, `COPPER_MG_PER_KG_CATTLE_MINERAL`, `SPECIES_RATIONS`.
- **Evidence class:** source-verified.

## Analysis

The catalog rows establish identity, price and supplier, but not composition. The 160 mg/kg copper level and the species scopes are hard-coded in an engine table, so a catalog edit cannot change toxicity and a catalog-only reader cannot tell the two minerals apart. That is disclosed in `assessCopperRisk` as `provisional: true` and is a provenance weakness rather than a caller-trust hole: no tool argument can declare composition.

## Stage findings

- **MIN-03 (Low):** copper composition and species scope are engine-only, not catalog-backed.
