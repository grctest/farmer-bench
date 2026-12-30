# Stage 01 — Identity and catalog

**Stage verdict: functional, with duplicated price authority (C-3).**
`compost` is a single catalogue-backed input product and a matching engine
amendment profile; price, unit and provenance are validated and the charge is
state-derived (no caller price). No caller-supplied price or quantity reaches
the amendment charge.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Engine profile `AMENDMENT_PROFILES.compost` exists with uptake 1.04 / water 0.08 / N 18 / 365 days | pass | source-verified | `src/farmbench/engine/soil-amendments.ts:28-37` |
| Catalog row `soil_amendment.json#compost` at 4,200¢ per `acre` | pass | source-verified | `src/farmbench/catalog/data/products/soil_amendment.json` |
| Catalog loading + validation of the row | pass | source-verified | `catalog/products.ts#ProductCatalogSchema` (`:177`), `#loadProductCatalog` (`:211`), `#parseProductCategoryFile`; category `soil_amendment` in `ProductCategorySchema` (`:9`) |
| Product manifest lists `soil_amendment` category and `coop_standard` offers it | pass | source-verified | `catalog/data/products/manifest.json` (`product_categories`, `supplier_policies`) |
| Provenance carried by the catalog row | pass (marked low confidence estimate) | source-verified | `soil_amendment.json#compost.provenance` |
| Registered exactly once as a provider-visible tool | pass | source-verified | `tools/registry/soil-amendments.ts#soilAmendmentToolEntries` (`apply_soil_amendment` 24.95, `get_amendment_status` 24.96), spread once at `registry.ts:158`; duplicate-name assertion in `registry.ts#TOOL_BY_NAME` |
| Charge uses one price authority | **fail** | source-verified | profile `costCentsPerAcre` and catalog differ as sources (C-3); the debit reads the imported JSON, the observation advertises the profile |
| Caller-supplied price/quantity cannot set the charge | pass (state-derived) | source-verified | handler reads only `fieldId` + `amendmentId`; charge = `round(field.acres × catalog price)` |
| Caller-supplied `priceCents`/`quantity` are echoed or rejected | **fail** | source-verified | admitted by the `field_work` validation schema, dropped without `ignoredArgs` (L-2) |

## End-to-end trace

- **Public tool:** `apply_soil_amendment`, domain `field_work`, action
  `apply_soil_amendment`, phase `M/A/E`, one registry entry
  (`src/farmbench/tools/registry/soil-amendments.ts:46-81`), no `available`
  predicate or `prerequisite` (`registry.ts#availableToolsForState` therefore
  always admits it in `M/A/E`).
- **Exported provider schema (closed, `additionalProperties: false`):** keys
  include `action`, `amendment_id`, `field_id`, `inventoryLotId`, and the
  domain-wide `field_work` alias set; `amendment_id` is the only product
  selector and there is no price or quantity argument.
- **Handler:** checks `isAmendmentId(amendmentId)` (`soil-amendments.ts:76`),
  then calls `applySoilAmendment(state, fieldId, amendmentId, state.clock)`
  (`registry/soil-amendments.ts:63-68`) with **no** `options.catalog` and no
  `requireInventory`.
- **Engine identity:** `AMENDMENT_PROFILES` (`soil-amendments.ts:28-64`) and
  `catalogAmendmentPriceCentsPerAcre` (`:90-100`) resolve the catalog row and
  require `base_price.unit === 'acre'`; missing profile or row returns
  `UNKNOWN_PRODUCT`.
- **Persisted state:** one `AmendmentRecord` on `FieldState.amendments`
  (`state/field-state.ts:226-227`) carrying `amendmentId`, applied day/year,
  `untilDay`, `durationDays` and `untilYearIndex`.
- **Ledger/NAV:** `postLedgerEntry` in `applySoilAmendment` (`:308-346`); NAV
  prices the inventory lot at book value (`scoring.ts:852-853`).
- **Observation:** `amendmentProfile` in `fieldDecisionProjection`
  (`observe-alerts.ts:4094-4149`) plus `get_amendment_status`
  (`registry/soil-amendments.ts:84-116`).

## Notes

- `CROP_IDS` (`catalog/schemas.ts`) is the closed 17-crop union and correctly
  does **not** contain `compost`; compost is an input product in the
  `soil_amendment` product category, not a crop.
- `isFertilizerProductId` / `fertilizerNutrientApplication`
  (`engine/fertilizer.ts:6-110`) accept only `fertilizer-n`, `fertilizer-p2o5`
  and `fertilizer-k2o`, so compost cannot be mis-routed through the synthetic
  fertilizer work-order path. This is correct separation.
- The catalog provenance for compost is `{ "source": "estimate", "confidence":
  "low" }`; that is disclosed, not hidden.
- **C-3** and **L-2** are recorded in [findings-and-fixes.md](findings-and-fixes.md).
- Runtime path not probed.

