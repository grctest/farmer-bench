# Stage 1 — Identity, catalog and discovery

**Result: fully functional** (one Low catalog-text finding, CF-A8). Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `get_crop_guide` (`tools/registry/observability.ts#getCropGuide`, order 7.5, domain `observe`, phase `*`), `get_field_status` (`#498`, phase `*`), `get_seed_population_guide` (w3 read fragment). |
| Exposed / schema | Registered once; `providerVisibleTools` admits it (not a placeholder); read-tool schema keeps only `crop`/`cropId`/`crop_id`, `detail`, paging — no caller can supply a crop identity or GDD basis. `TOOL_BY_NAME` duplicate guard at registry construction. |
| Reachable | `catalogCrop = findCropDefinition(context.catalog.crops, 'cut_flowers')` resolves; `loadCropCatalog` loads the row from `catalog/data/crops/cut_flowers.json`. `availableToolsForState` keeps observe tools in all phases. |
| Handler / engine | `get_crop_guide` builds `catalog.gdd` (base 5, upper 30, 650 C-days, `basis:'per_cut'`), `catalog.harvestMonths=[6,7,8,9]`, `catalog.basePriceCentsPerUnit=650`, `catalog.basePriceUnit='bunch'`, `stages` (GDD-fraction targets) and `advisoryEconomics` via `specialtyCropEconomicsBand`. |
| Mutation / persisted state | Read-only. Identity truth lives in `catalog/schemas.ts#CROP_IDS` line 60 and `#FLOWER_CROP_IDS` line 69; `isFlowerCropId` (`flower-contract.ts#67`) accepts `cut_flowers` and rejects oilseed `sunflower`. |
| Invariants | `catalog/schemas.ts` asserts `FLOWER_CROP_IDS` is a subset of `CROP_IDS`; `assertStateInvariants` requires a cut ledger on every flower stand (`state/invariants.ts#1141`). |
| Observation / alert | The guide's `stages` includes `flowering` (from `STAGE_GDD_FRACTIONS`); `get_field_status` publishes the canonical stand stage and cut ledger (stage 7). See CF-A4 for the conflicting `bulletin.stages` list. |
| Ledger / NAV | None (read-only). `crop-valuation.ts#growingCropValueCents` values flower stands by remaining cuts. |
| Evidence | **source-verified**; catalog JSON is **committed-artifact** corroboration. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| `cut_flowers` is a canonical crop id | `catalog/schemas.ts#CROP_IDS` (line 60) | source-verified |
| Closed ornamental subset | `catalog/schemas.ts#FLOWER_CROP_IDS` (line 69) | source-verified |
| Catalog row loads (4 cuts, flowering, 12,000 bunch/ac, 650 c/bunch) | `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`; `catalog/data/crops/cut_flowers.json` | source-verified |
| Bunch is the sale/yield unit | `engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_YIELD_UNIT`; `markets.ts#marketPriceUnit.cut_flowers` | source-verified |
| Seed/plug population row and SKU | `catalog/seed-populations.ts#cut_flowers` (line 168), `catalog/data/products/seed.json#seed-cut_flowers/#plug-cut_flowers`, `catalog/data/varieties/varieties.json#cut_flowers_mixed_early/#cut_flowers_mixed_full` | source-verified |
| Florist grade ladder | `engine/flower-contract.ts#FLOWER_GRADES` | source-verified |
| No caller-supplied identity/GDD | `get_crop_guide` handler (read-only, catalog-derived) | source-verified |

**Finding CF-A8 (Low)** — the catalog `name` is `"Annual cut flowers (mixed bedding)"`, not
the prompt's canonical display label. Identity (`id`) is correct; only the human-facing
string drifts. Exact fix and regressions in `findings-and-fixes.md`.

**Note (not a finding)** — `engine/varieties.ts#VARIETIES` has no code-level `cut_flowers`
row, so `varietiesForCrop('cut_flowers')` is empty; planting identity is nevertheless
provided by the catalog `varieties.json` rows and the `seed-cut_flowers`/`plug-cut_flowers`
SKUs, which are the live `order_input` path. No gap in the loop.
