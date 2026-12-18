# Stage 1 — Identity and catalog (`crop protection SKUs`)

Result: **fully functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass. Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Five crop-protection SKUs ship with per-litre base price, price index, supplier, notes and provenance | `src/farmbench/catalog/data/products/crop_protection.json` (read in full) | source-verified |
| Product catalog shape and parse guard | `src/farmbench/catalog/products.ts#ProductCatalogSchema` (line 177), `#loadProductCatalog` (211), `#parseProductCatalog` (288) | source-verified |
| Crop ids are a closed union; product bundle rejects dangling price-index/supplier references | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 44); `lat.md/catalog-domains.md#Schema and validation` | source-verified |
| Published label table is code-owned and readable without mutation | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (695), `#protectionProductLabel` (804), `#CROP_STAGE_LADDER` (794) | source-verified |
| Label read is provider-visible and phase `'*'` | `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label` (225–260), spread by `src/farmbench/tools/registry/observability.ts` (2922) | source-verified |
| No caller price or caller quantity enters identity | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (165–486) reads product from `context.catalog` only | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_crop_protection_label` (domain `observe`, phase `'*'`, `readOnly: true`), generated schema from `fallbackArgKeysFor` plus `productId`/`product_id`; optional `productId` scopes one row. `get_inventory` and `get_observation` are the companion reads. No mutation tool is involved at this stage.
- **Registration and availability:** `w3ReadToolEntries` is spread into `observabilityToolEntries` (`observability.ts` line 2922). `TOOL_REGISTRY` is assembled once; `TOOL_BY_NAME` throws on a duplicate at module load (`registry.ts` lines 908–912); `providerVisibleTools()` (968) and `availableToolsForState()` (1054) keep the read visible in all five phases. No placeholder/shadow registration for the product identity.
- **Handler:** `w3-read-tools.ts#get_crop_protection_label` resolves `CROP_PROTECTION_LABELS[id]`, returns `productLabel: protectionProductLabel(...)` plus `stageLadder`, `reiModes`, `basis` and `enablingTool: spray_field`; unknown id returns `UNKNOWN_ID`.
- **Engine mutation:** none (read-only tool).
- **Scheduler/Night caller:** none required.
- **Persisted state and invariants:** catalog bundle is validated and hashed at load (`catalog/loader.ts#buildCatalogBundle`, `#hashCatalogBundle` per `lat.md/catalog-domains.md`); engine label magnitudes live in code with a disclosed `basis` string. No state field is written.
- **Observation/alert:** the response itself is the observation; basis `'provisional engine label magnitudes in application-constraints.ts'` and `enablingTool: 'spray_field'` are explicit.
- **Ledger/NAV settlement:** none at this stage.
- **Exact source symbol:** `src/farmbench/catalog/data/products/crop_protection.json` + `src/farmbench/catalog/products.ts#ProductCatalogSchema` + `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`.
- **Evidence class:** source-verified.

## Notes

The catalog notes duplicate the code label magnitudes (for example `fungicide-blight`: 1.2 L/ac, 7-day PHI, 4 h rainfast, 20 m buffer in both places). They agree in current source; the duplication is disclosed rather than a live defect. Catalogue price and unit are the authority; no caller-supplied price or quantity is admitted.
