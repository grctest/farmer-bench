# Stage 1 — Identity and catalog (`compost`)

Result: **fully functional** (one Low drift finding, F-05). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | One engine profile `AMENDMENT_PROFILES.compost`; one catalog row `soil_amendment.json#compost`; no duplicate id (loader rejects duplicates). |
| Reachable | pass | Catalog loaded at run creation via `loadProductCatalog`; no domain prerequisite for the amendment tool. |
| Executed | pass | Price lookup `catalogAmendmentPriceCentsPerAcre` reads catalog row before posting. |
| Effective | pass | Profile supplies uptake/water/N/persistence to downstream consumers (stage 3/5). |
| Observable | pass | `get_amendment_status` returns records + derived factors. |
| Settled/durable | pass | Price is catalog-derived; no caller price path. |
| Repeatable/economical | pass | Catalog validation is deterministic. |

## Complete trace

- **Public tool/action + schema:** no identity tool; identity is an engine/catalog seam. The applicable
  mutation is `apply_soil_amendment` (`field_work`, order 24.95, phase `M/A/E`) and read
  `get_amendment_status` (`field_work`, order 24.96, phase `*`, readOnly). Generated schemas;
  `input-schema-fallbacks.json#apply_soil_amendment` advertises `amendmentId`/`amendment_id`.
- **Registration / availability:** `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`;
  assembled once by `tools/registry.ts#TOOL_REGISTRY` (duplicate name throws at construction);
  provider-visible (`placeholder !== true`); `availableToolsForState` applies no extra gate to these entries.
- **Handler:** `tools/registry/soil-amendments.ts` validates `isAmendmentId(amendmentId)` before calling
  `applySoilAmendment`.
- **Engine mutation:** none at identity; the profile is read-only.
- **Scheduler/Night caller:** none; catalog loaded at startup by `catalog/products.ts#loadProductCatalog`.
- **Persisted state / invariants:** `ProductCatalogSchema` (integer `amount_cents ≥ 1`, non-empty `unit`,
  closed provenance), `#parseProductCatalog` rejects duplicate product ids and dangling supplier/index
  references. Row `compost`: 4,200¢ / `acre`, `supplier_id coop_standard`, provenance `estimate/low`.
- **Observation/alert:** `get_amendment_status` echoes effective factors from active records.
- **Ledger/NAV settlement:** purchase price for `order_input` comes from `product.base_price.amount_cents`;
  application cost from `catalogAmendmentPriceCentsPerAcre` — both resolve to the 4,200¢ catalog row.
- **Exact symbols:** `engine/soil-amendments.ts#AMENDMENT_PROFILES.compost`,
  `#catalogAmendmentPriceCentsPerAcre`, `#isAmendmentId`; `catalog/data/products/soil_amendment.json#compost`;
  `catalog/products.ts#ProductCatalogSchema/#loadProductCatalog/#parseProductCatalog`;
  `catalog/schemas.ts#CROP_IDS` (closed 17-crop union — validates crop references, not compost itself).

## Caller-price check

A caller-supplied price is **not** trusted: `applySoilAmendment` has no price argument and reads only the
catalog (or injected `options.catalog`, which is not wired from tool args). `order_input` uses the
catalog bundle product, not any `priceCents` argument. **F-05 (Low):** the duplicated
`AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200` literal is never read and can drift from the catalog
row; single authority fix in [findings-and-fixes.md](findings-and-fixes.md).
