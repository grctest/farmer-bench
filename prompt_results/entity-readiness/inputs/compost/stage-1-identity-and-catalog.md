# Stage 1: Identity and catalog

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Engine profile | `AMENDMENT_PROFILES.compost` publishes `costCentsPerAcre: 4200`, `uptakeFactor: 1.04`, `waterHoldingUplift: 0.08`, `nitrogenCreditKgHa: 18`, `persistenceDays: 365` (`src/farmbench/engine/soil-amendments.ts:28-37`). | source-verified |
| Catalog SKU | `compost` is also a catalog product: category `soil_amendment`, `base_price {4200, acre}`, supplier `coop_standard`, provenance `estimate … confidence low` (`src/farmbench/catalog/data/products/soil_amendment.json:20-31`). The prompt's "engine profile, not catalog product" framing is incomplete: both authorities exist. | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`). | source-verified |
| Price authority | Settlement prices from the **catalog** row via `catalogAmendmentPriceCentsPerAcre` (`src/farmbench/engine/soil-amendments.ts:91-100, 239-278`); the profile's `costCentsPerAcre` is not read by settlement (F-01 duplicate authority). | source-verified |
| Reachable | `apply_soil_amendment` is one `field_work` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`); `order_input` supplies the SKU (`src/farmbench/tools/registry/inputs.ts:158-165`). | source-verified |
| Executed | The handler validates the amendment id and calls `applySoilAmendment(state, fieldId, amendmentId, state.clock)` with no options (`src/farmbench/tools/registry/soil-amendments.ts:52-79`). | source-verified |
| Effective | Active records multiply uptake in agronomy (`src/farmbench/engine/agronomy.ts:1795`), water holding (`:1969`) and per-tick N (`:1391`; `src/farmbench/engine/crop-nutrients.ts:42-59`). | source-verified |

## Trace

- Public tools/schemas: `apply_soil_amendment`, `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:43-117`); `order_input`.
- Handler: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`).
- Engine mutation: an `AmendmentRecord` appended to `field.amendments` plus a balanced ledger posting (`:308-375`).
- Scheduler/Night caller: agronomy per-tick pass reads the records (`src/farmbench/engine/agronomy.ts:1391, 1795, 1969`).
- Persisted state: `AmendmentRecord { id, amendmentId, appliedYearIndex, appliedDay, untilDay, durationDays, untilYearIndex, overApplicationPenaltyCents? }` (`src/farmbench/engine/soil-amendments.ts:308-317`).
- Observation: `get_amendment_status` returns records, uptake factor, water factor and N credit (`src/farmbench/tools/registry/soil-amendments.ts:103-114`).

## Findings

- **C-3 (Low):** duplicated price authority. The catalog and the profile both publish 4,200 ¢/acre, but settlement reads only the catalog while `AMENDMENT_PROFILES[*].costCentsPerAcre` remains as a second, unread source (`src/farmbench/engine/soil-amendments.ts:32, 91-100`). A catalog edit would silently desynchronise the two.

## Stage verdict

**Pass** (identity and pricing are catalog-backed; the dual authority is a Low drift).
