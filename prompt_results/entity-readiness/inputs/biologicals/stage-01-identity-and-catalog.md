# Stage 1 — Identity and catalog

**Stage verdict: fully functional.** Both biological ids are engine profiles and
catalog rows with validated, state-derived price and acre units. No caller price,
rate or quantity reaches the application path.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | Two engine profile ids; catalog rows; no placeholder/shadow registration. |
| Reachable | pass | Product is orderable via `order_input`; amendment tools are ungated in the opening state. |
| Executed | pass (catalog validation) | `loadProductCatalog` → `parseProductCatalog` Ajv validation and id/supplier/index cross-checks. |
| Effective | pass | Price and unit come from catalog, not the caller. |
| Observable and recoverable | pass | `get_amendment_status`; `observation.fields[].amendmentProfile.profiles` publishes both profiles. |
| Settled and durable | pass | Catalog bundle is deep-frozen and content-hashed at load. |
| Repeatable and economical | pass | Deterministic catalog identity; no caller-supplied economics. |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| `mycorrhizal_inoculant`: 2,600¢/acre, uptake 1.12, 120 d; `seed_treatment`: 1,500¢/acre, uptake 1.05, 60 d | `engine/soil-amendments.ts#AMENDMENT_PROFILES` (lines 47–65) | source-verified |
| Both ids have committed catalog rows with `base_price.unit = 'acre'` and matching cents | `catalog/data/products/soil_amendment.json` (lines 41–60) | committed-artifact |
| Product shape validated (positive integer cents, non-empty unit, closed provenance, no extra keys) | `catalog/products.ts#ProductCatalogSchema`, `#InputProductSchema`, `#ProvenanceSchema` (lines 30–103, 177–193) | source-verified |
| Catalog load enumerates category files against the manifest and rejects missing/unexpected files | `catalog/products.ts#loadProductCatalog` (lines 211–260) | source-verified |
| Duplicate product ids, unknown supplier and unknown price index are rejected | `catalog/products.ts#parseProductCatalog` (lines 288–353) | source-verified |
| Ajv is single, strict, and caches one guard per schema | `catalog/validate.ts#sharedAjv` / `#validateCatalogValue` (design doc `catalog-domains.md#Schema and validation`) | source-verified (design doc) |
| Price authority reads the catalog row, not tool arguments | `engine/soil-amendments.ts#catalogAmendmentPriceCentsPerAcre` (lines 91–100) | source-verified |
| Closed crop ids and distinct seed/variety/population path | `catalog/schemas.ts#CROP_IDS` (line 44); `engine/varieties.ts#varietiesForCrop` / `#rankVarieties` (lines 190, 198); `catalog/seed-populations.ts#seedRateSeedsPerAcre` / `#seedPopulationForCrop` (lines 203, 229) | source-verified |
| Stacking bounds | `engine/soil-amendments.ts#MAX_AMENDMENTS_PER_FIELD = 6`, `#MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (lines 71–74) | source-verified |

## Complete trace

- **Public tool/action.** The entity is not exposed as a "buy biological" tool.
  Purchase is the generic `order_input` (`inputsToolEntries`, order 51, domain
  `inputs`, phase `M/A/E`) whose handler resolves `product` against
  `context.catalog.products.products`; application is `apply_soil_amendment`
  (domain `field_work`, phase `M/A/E`, order 24.95). Neither tool declares a
  price, rate or quantity argument for the amendment application.
- **Registration / availability.** `soilAmendmentToolEntries` contributes both
  amendment tools at registry order 24.95/24.96. Neither entry sets `available`
  or `prerequisite`, so `availableToolsForState` (registry.ts lines 1054–1088)
  admits them on the canonical opening state in their declared phases. No
  duplicate registration was found; `TOOL_BY_NAME` throws on duplicates during
  registry construction (tools.md#Tool registry).
- **Handler / engine mutation.** No mutation in this stage. `AMENDMENT_PROFILES`
  is a `const` table; `catalogAmendmentPriceCentsPerAcre` resolves the catalog row
  by id and `unit === 'acre'`. The engine profile's `costCentsPerAcre` is used
  only for read-side disclosure (`observe-alerts.ts` line 3706), not settlement.
- **Scheduler / Night caller.** None; catalog load happens once at run creation
  via `loadCatalogBundle`.
- **Persisted state / invariants.** Catalog data is validated once, deep-frozen
  and hashed (`catalog-domains.md#Schema and validation`); the checked-in JSON is
  committed-artifact evidence, not a runtime probe.
- **Observation / alert.** `get_amendment_status` returns
  `field.amendments` plus factors; `buildObservation` publishes
  `amendmentProfile.profiles` with `costCentsPerAcre`, `uptakeFactor`,
  `waterHoldingUplift`, `nitrogenCreditKgHa`, `persistenceDays` for every profile
  (`observe-alerts.ts` lines 3703–3711).
- **Ledger / NAV settlement.** Price enters cash only through the purchase and
  application postings traced in stages 2 and 3; there is no separate NAV bucket
  for an amendment record (it is an expensed input).
- **Exact source symbols.** `soil-amendments.ts#AMENDMENT_PROFILES`,
  `#catalogAmendmentPriceCentsPerAcre`; `products.ts#ProductCatalogSchema`,
  `#loadProductCatalog`, `#parseProductCatalog`; `soil_amendment.json`.

## Findings

None in this stage. Note that the two profiles have `waterHoldingUplift: 0` and
`nitrogenCreditKgHa: 0`, so their only production effect is the uptake multiplier
(stage 5); this matches the published design for these two ids.
