# Stage 1 — Identity and catalog

## Scope

Verify the input is `crop protection SKUs` (Crop protection, catalog price): `src/farmbench/catalog/data/products/crop_protection.json` supplies the SKUs, the catalog or engine profile loads it with state-derived price, units and provenance, and a caller-supplied price or quantity is a finding.

## Verdict

**Fully functional.** Identity, schema validation, units and provenance are complete for the five `crop_protection` SKUs. The catalog price is the only authority; caller price-like keys are declared read-only/ignored. Engine label constants (`CROP_PROTECTION_LABELS`) match the catalog SKU ids and units.

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | Product catalog validates a closed category union that includes `crop_protection` | `src/farmbench/catalog/products.ts#ProductCatalogSchema`; `#loadProductCatalog` | source-verified | Pass |
| Exposed | The crop-protection data file is loaded into the product catalog | `src/farmbench/catalog/data/products/crop_protection.json`; `src/farmbench/catalog/products.ts#loadProductCatalog` | source-verified | Pass (5 SKUs) |
| Exposed | Every SKU is unique and references a valid supplier/price index | `ProductCatalogSchema`/`parseProductCatalog` in `products.ts`; `supplier_id: chemical_dealer`, `price_index: chemical` | source-verified | Pass |
| Exposed | Valid crop ids for labelling | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified | Pass |
| Exposed | Label register keys match the five SKU ids | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (line 714) | source-verified | Pass (5 ids: `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`, `fungicide-blight`) |
| Reachable | Read-only label table exposed for any phase | `get_crop_protection_label` (`src/farmbench/tools/registry/w3-read-tools.ts:223`) | source-verified | Pass |
| Reachable | Catalog price is state-derived at purchase | `src/farmbench/engine/input-market.ts#placeInputOrder` (line 595); `#macroAdjustedUnitPriceCents` | source-verified | Pass |
| Executed | Caller price keys cannot alter quote | `src/farmbench/tools/registry/inputs.ts#order_input`; `src/farmbench/tools/input-schema-fallbacks.ts` price key rejection | source-verified | Pass |
| Effective | Units are per-litre (`base_price.unit: "L"`), matching the label register in L/ac | `crop_protection.json`; `CROP_PROTECTION_LABELS` | source-verified | Pass |
| Observable | Provenance is published (`source: estimate`, `confidence: low`) | `crop_protection.json` `provenance` field | source-verified | Pass |
| Settled | n/a (read/catalog stage) | — | — | — |

## Trace

- **Catalog identity.** `crop_protection.json` contains `schema_version: 1`, `category: crop_protection`, and five products: `herbicide-broadleaf` (1850 c/L), `herbicide-grass` (2200 c/L), `insecticide-generic` (3400 c/L, restricted-use), `fungicide-generic` (4100 c/L), `fungicide-blight` (4800 c/L, potato-only). Every row carries `base_price.unit: "L"`, `supplier_id: "chemical_dealer"`, `price_index: "chemical"`, and `provenance: { source: estimate, confidence: low }`.
- **Schema/publication.** `ProductCatalogSchema` (`src/farmbench/catalog/products.ts:177`) is the single validation authority; `loadProductCatalog` reads the JSON domain. The same loader backs `src/farmbench/catalog/data/products/*.json` for all input categories.
- **Label register.** `CROP_PROTECTION_LABELS` (`application-constraints.ts:714`) keys exactly the five SKU ids and publishes `maxRateLPerAcre`, `phiDays`, `maxWindMs`, `rainfastHours`, `bufferM`, `stageCutoffStage`, `plantBackDays`, `annualMaxRateLPerAcre`, `restrictedUse` and `crops`. `protectionProductLabel` (line 823) derives a 12h REI for every product.
- **Price authority.** `order_input` looks the product up in `context.catalog.products.products` and passes it to `placeInputOrder`; `placeInputOrder` computes `unitPriceCents` from `product.base_price.amount_cents` × shock × macro `price_index` × supplier-standing multiplier and applies bulk discount. No caller field can set the price (price-like keys are rejected/echoed by the schema boundary).
- **Discovery tools.** `get_crop_protection_label` is phase `*`, read-only, and returns the label table plus `stageLadder` and `reiModes`, with `enablingTool: spray_field`.

## Findings touching this stage

None critical. F-CP1 (Medium) affects the boundary rate check, not catalog identity; the label register itself is correct.

