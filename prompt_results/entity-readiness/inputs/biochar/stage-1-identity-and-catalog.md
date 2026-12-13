# Stage 1: Identity and catalog

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Engine profile | `AMENDMENT_PROFILES.biochar` publishes `costCentsPerAcre: 9800`, `uptakeFactor: 1.07`, `waterHoldingUplift: 0.12`, `nitrogenCreditKgHa: 0`, `persistenceDays: 730` (`src/farmbench/engine/soil-amendments.ts:38-46`). | source-verified |
| Catalog SKU | `biochar` is also a catalog product: category `soil_amendment`, `base_price {9800, acre}`, supplier `coop_standard`, provenance `estimate … confidence low` (`src/farmbench/catalog/data/products/soil_amendment.json:32-43`). The prompt's "engine profile" framing is incomplete: both authorities exist. | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`). | source-verified |
| Price authority | Settlement reads the catalog row through `catalogAmendmentPriceCentsPerAcre` (`src/farmbench/engine/soil-amendments.ts:91-100, 239-278`); the profile's `costCentsPerAcre` is unread (F-01 duplicate authority). | source-verified |
| Reachable | `apply_soil_amendment` is one `field_work` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`); `order_input` supplies the SKU (`src/farmbench/tools/registry/inputs.ts:158-165`). | source-verified |
| Executed | The handler validates the id and calls `applySoilAmendment(state, fieldId, amendmentId, state.clock)` with no options (`src/farmbench/tools/registry/soil-amendments.ts:52-79`). | source-verified |
| Effective | Active records multiply uptake (`src/farmbench/engine/agronomy.ts:1795`) and the water channel (`:1969`); biochar's N credit is zero by profile. | source-verified |
| Duration | Authored `durationDays` 730 with a real `untilYearIndex`; `untilDay` capped at 730 (`src/farmbench/engine/soil-amendments.ts:179-209, 301-317`). | source-verified |

## Trace

- Public tools/schemas: `apply_soil_amendment`, `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:43-117`); `order_input`.
- Handler: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`).
- Engine mutation: `AmendmentRecord` appended plus a balanced ledger posting (`:308-375`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1795, 1969`).
- Persisted state: `AmendmentRecord { id, amendmentId, appliedYearIndex, appliedDay, untilDay, durationDays, untilYearIndex, overApplicationPenaltyCents? }` (`:308-317`); invariant checks cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`).
- Observation: `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:103-114`).

## Findings

- **B-4 (Low):** duplicated price authority. The catalog and the profile both publish 9,800 ¢/acre, but settlement reads only the catalog (`src/farmbench/engine/soil-amendments.ts:42, 91-100`).

## Stage verdict

**Pass** (identity and pricing are catalog-backed; the dual authority is a Low drift).
