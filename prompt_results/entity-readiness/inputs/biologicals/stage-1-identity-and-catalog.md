# Stage 1: Identity and catalog

Entities `mycorrhizal_inoculant` / `seed_treatment`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Engine profiles | `AMENDMENT_PROFILES.mycorrhizal_inoculant` (`uptakeFactor 1.12`, `persistenceDays 120`, 2,600 ¢/acre) and `.seed_treatment` (`uptakeFactor 1.05`, `persistenceDays 60`, 1,500 ¢/acre) (`src/farmbench/engine/soil-amendments.ts:47-64`). | source-verified |
| Catalog SKUs | Both are catalog products priced per `acre` with `estimate`/low provenance (`src/farmbench/catalog/data/products/soil_amendment.json:44-67`). | source-verified |
| Validated | `parseProductCatalog` validates the manifest against `ProductCatalogSchema` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`). | source-verified |
| Price authority | Settlement reads the catalog through `catalogAmendmentPriceCentsPerAcre` (`src/farmbench/engine/soil-amendments.ts:91-100, 239-278`); the profile `costCentsPerAcre` is unread (F-01 duplicate authority). | source-verified |
| Reachable | `apply_soil_amendment` is one `field_work` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`); `order_input` supplies the SKUs; `seed_treatment` is also consumed at planting from a treated seed lot (`src/farmbench/engine/crop-completion.ts:1239-1253`). | source-verified |
| Effective | Active records multiply uptake in agronomy (`src/farmbench/engine/agronomy.ts:1795`), capped by `MAX_AMENDMENT_UPTAKE_FACTOR` 1.2 (`src/farmbench/engine/soil-amendments.ts:74`). | source-verified |

## Trace

- Public tools/schemas: `apply_soil_amendment`, `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:43-117`); `order_input`.
- Handler: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`); planting path `recordPrepaidAmendment` (`:439`).
- Engine mutation: record append plus a balanced ledger posting (`:308-375`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1795`).
- Persisted state: `AmendmentRecord` (`:308-317`); invariant cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`).
- Observation: `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:103-114`).

## Findings

- **BIO-5 (Low):** duplicated price authority; the catalog is the only read source (`src/farmbench/engine/soil-amendments.ts:47-64, 91-100`).

## Stage verdict

**Pass.**
