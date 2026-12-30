# 1. Identity and catalog

## Scope

The input is `mycorrhizal_inoculant / seed_treatment` (Biologicals, 2,600¢ /
1,500¢ per acre). Verify `AMENDMENT_PROFILES` carries both profiles, that the
catalog or engine profile loads it with state-derived price, units and
provenance, and that a caller-supplied price or quantity is not trusted.

## Reality

- **Engine profiles.** `AMENDMENT_PROFILES`
  (`src/farmbench/engine/soil-amendments.ts:28`) carries both ids:
  - `mycorrhizal_inoculant`: `costCentsPerAcre: 2600`, `uptakeFactor: 1.12`,
    `persistenceDays: 120`, `waterHoldingUplift: 0`, `nitrogenCreditKgHa: 0`.
  - `seed_treatment`: `costCentsPerAcre: 1500`, `uptakeFactor: 1.05`,
    `persistenceDays: 60`, `waterHoldingUplift: 0`, `nitrogenCreditKgHa: 0`.
- **Catalog rows.** `src/farmbench/catalog/data/products/soil_amendment.json`
  publishes both products with `category: soil_amendment`, `base_price.unit:
  "acre"`, `base_price.amount_cents` 2600 / 1500, `supplier_id:
  "coop_standard"`, `price_index: null`, and `provenance: {source: "estimate",
  confidence: "low"}`. `manifest.json` registers `soil_amendment` as a product
  category, so `loadProductCatalog` (`src/farmbench/catalog/products.ts:211`)
  loads and validates the file through `ProductCatalogSchema`
  (`src/farmbench/catalog/products.ts:177`, whose `ProductCategorySchema` at line
  11 admits the `soil_amendment` literal).
- **Price authority.** `applySoilAmendment` reads
  `catalogAmendmentPriceCentsPerAcre` (same file, line ~84) over the imported
  `soil_amendment.json` products filtered to `base_price.unit === 'acre'`, and
  charges `max(1, round(field.acres * price))`. The engine profile's
  `costCentsPerAcre` is display-only; the catalog row is the charging authority.
- **No caller price/quantity.** The tool schema is closed
  (`additionalProperties: false`) and the handler reads only `fieldId` and
  `amendmentId`. There is no price/rate argument in the handler; a caller cannot
  supply either.
- **Units.** Inventory is bought in `acre` units (the catalog unit) and the
  application consumes `field.acres` acre-units; the unit is integer-safe for the
  catalog's `acre` basis.

## End-to-end trace (stage 1)

| Gate | Evidence |
|---|---|
| Exposed | `soilAmendmentToolEntries` (`src/farmbench/tools/registry/soil-amendments.ts:42`) registers `get_amendment_status` (`:85`) and `apply_soil_amendment` (`:46`); one registration each, no placeholder, provider-visible via `providerVisibleTools` (`src/farmbench/tools/registry.ts:1006`). |
| Reachable | `apply_soil_amendment` phase `M/A/E`, domain `field_work`, no `prerequisite`/`available` predicate; `get_amendment_status` phase `*`, read-only. |
| Executed | `isAmendmentId` guards the id; the handler calls `applySoilAmendment` with `state.clock` and no caller economics. |
| Effective | Profile is read at application and again per tick by `amendmentUptakeFactor` (see stage 5). |
| Observable | `get_amendment_status` returns the four active profile rows and the active caps (`src/farmbench/tools/registry/soil-amendments.ts:100`); observation publishes `amendmentProfile` (see stage 6). |
| Settled | Catalog price → ledger `fertilizer` debit + `cash` or `inventory` credit (see stage 2/3). |
| Repeatable | Records carry `appliedYearIndex`, `appliedDay`, `durationDays`, `untilYearIndex`; idempotency is per same-day stamp. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Both amendment profiles publish the expected uptake/persistence | `source-verified` | `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` |
| Both catalog rows are validated at load | `source-verified` | `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog` |
| Price is taken from the catalog, not the caller | `source-verified` | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` (`catalogAmendmentPriceCentsPerAcre`) |
| Unit is `acre` and quantity is not caller-supplied at apply time | `source-verified` | `soil_amendment.json`, `soil-amendments.ts:113` (`consumeAmendmentInventory`) |

## Findings

- **BIO-14 (Low):** `soil-amendments.ts` imports the baked
  `soil_amendment.json` directly instead of reading the run's catalog bundle
  (`context.catalog`), so a per-run catalog override would not change the
  amendment price or unit. The shipped catalog file is still validated at load
  by `loadProductCatalog`.

## Verdict (stage 1)

**Fully functional** for identity, catalog price and units (source-verified).
