# Stage 1 — Identity and catalog (`lime`)

**Result: fully functional.** Evidence class: **source-verified** (current source and
current non-test `lat.md/`). No runtime probe.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | One catalog row `soil_amendment.json#lime`; one product domain, no duplicate id (`products.ts#parseProductCatalog` rejects duplicates). |
| Reachable | pass | `loadProductCatalog` loads all five soil-amendment rows into `LoadedCatalogBundle`; `order_input` resolves the product by catalog id. |
| Executed | pass | Catalog validation runs at load; `createLimeWorkOrder` re-resolves the product from `context.catalog` and checks category/unit. |
| Effective | pass | Catalog price `base_price.amount_cents: 3500`, `unit: 't'` is the only price authority used by `placeInputOrder`. |
| Observable/recoverable | pass | `get_inventory` exposes delivered lots; `recommend_lime` and the lime card expose state-derived rates. |
| Settled/durable | pass | Catalog bundle hash (`loader.ts#hashCatalogBundle`) records the row; inventory lots persist the product id and value. |
| Repeatable/economical | n/a | Identity stage; no season loop of its own. |

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| `lime` is one of five catalog soil amendments | `src/farmbench/catalog/data/products/soil_amendment.json` rows `lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment` | source-verified | confirmed |
| Catalog schema validates price + units + provenance | `src/farmbench/catalog/products.ts#InputProductSchema`, `#ProductCategoryFileSchema`, `#ProductCatalogSchema` (`base_price.amount_cents` integer ≥1, `unit` non-empty string, closed `additionalProperties:false`) | source-verified | confirmed |
| Catalog is actually loaded and cross-checked | `src/farmbench/catalog/products.ts#loadProductCatalog`, `#parseProductCatalog` (duplicate product ids rejected; supplier `coop_standard` resolved) | source-verified | confirmed |
| Price authority is state/catalog, not caller | `src/farmbench/engine/input-market.ts#placeInputOrder` uses `product.base_price.amount_cents`; `order_input` never reads a caller price key | source-verified | confirmed |
| Units are fixed to `t` | `soil_amendment.json#lime.base_price.unit = "t"`; `registry-work-order-lime.ts:50` requires `unit === 't'`; `input-market.ts:915` stamps `unit: product.base_price.unit` | source-verified | confirmed; see L-3 |
| Provenance is low-confidence and named | `soil_amendment.json#lime.provenance` `source: "13 §3 additional operational anchors"`, `confidence: "low"`, note `t` conversion unresolved | source-verified | confirmed; see L-3 |
| Design intent matches | `lat.md/catalog-domains.md` "Products, markets, and finance"; `lat.md/crops.md` "Soil amendments and biologicals" | source-verified (doc) | consistent |

## Complete trace

- **Public tool/action & schema:** `order_input` (`tools/registry/inputs.ts:155-488`,
  `order: 51`, phase `M/A/E`, domain `inputs`, closed `inputActionSchema('order_input')`);
  `apply_lime` (`tools/registry/field-work.ts:605-642`, `order: 16.5`, phase `M/A/E`,
  domain `field_work`, closed `schemaWithExtraArgs('apply_lime','field_work',…)`).
  Committed schema artifact: `docs/reference/tools/field-work-7.json#apply_lime`.
- **Registration / availability:** `tools/registry.ts#TOOL_BY_NAME` (frozen, throws on
  duplicate at module load), `#providerVisibleTools`, `#availableToolsForState` — neither
  hides `apply_lime`/`order_input`; no `placeholder: true` and no shadow entry.
- **Handler:** `inputs.ts` `invoke` → `engine/input-market.ts#placeInputOrder`;
  `createLimeWorkOrder` resolves `context.catalog.products.products` and refuses a
  product that is not a `soil_amendment` priced per `t` (`registry-work-order-lime.ts:42-60`).
- **Engine mutation:** none at identity stage; price/index/supplier ids enter the
  purchase posting (Stage 2).
- **Scheduler/Night caller:** n/a.
- **Persisted state & invariants:** `catalog/data/products/soil_amendment.json` is
  validated by `#parseProductCategoryFile` / `#parseProductCatalog`; bundle hash from
  `loader.ts#hashCatalogBundle`.
- **Observation/alert:** `get_inventory` lot rows carry `productId: 'lime'`;
  `recommend_lime` (`tools/registry/w3-read-tools.ts:264-347`) reads pH from state.
- **Ledger/NAV settlement:** n/a at this stage; NAV later sums `lot.valueCents`
  (`scoring.ts#collectRawSums:771-775`) and `prepaid_expenses` (`scoring.ts:812-814`).
- **Evidence class:** source-verified throughout; committed-artifact for the generated
  provider schema; historical prior claim "one of five" re-derived from current JSON.

## Notes / open items

- L-3 (Low): the catalog note says the intended ton conversion is unresolved, but no
  code converts between `t` and a short ton. The unit is consistently `t` from catalog
  → purchase → inventory filter → booking, so there is no silent conversion defect;
  the residual is a provenance/unit-authority documentation caveat.
