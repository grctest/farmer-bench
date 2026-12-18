# Stage 1 — Identity and catalog (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class for this stage: **source-verified** (static reads only; runtime not re-probed).

**Stage result: Partially functional** — the 17+2 seed/plug SKUs and 13 catalog
variety ids are catalog-backed with validated price, unit and provenance, and the
engine derives population from the same catalog; the realism seed-SKU table is a
stub (S-2), so SKU coverage in that domain is unproven.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One `order_input` registration, one `get_seed_population_guide`, one `get_variety_ranking`; provider-visible, `observe` reads phase `'*'`, `inputs` in `M/A/E`. |
| Reachable | Pass | No domain prerequisite or hidden state for catalog reads; order input needs cash at order time. |
| Executed | Pass | Dispatcher admits only `isAgentAdmitted` tools; handler resolves ids against `context.catalog`. |
| Effective | Pass | Catalog price/unit/provenance and population bands are the authority; no caller price is read. |
| Observable/recoverable | Pass | Guides and crop guide publish bands, ids and maturity; unknown ids get `UNKNOWN_ID` / `UNKNOWN_CROP`. |
| Settled/durable | Pass | Price reaches `placeInputOrder` ledger posting and inventory lot value. |
| Repeatable/economical | Pass (support) | Same catalog on every tick; economics not proven here (Stage 8). |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `order_input` (`inputs`, `M/A/E`, `inputActionSchema('order_input')` = closed schema from `fallbackArgKeysFor` + ignored read keys); `get_seed_population_guide` (`observe`, `'*'`, readOnly); `get_variety_ranking` (`observe`, `'*'`); `get_crop_guide` (`observe`, `'*'`). | source-verified |
| Registration + availability | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51); `w3-read-tools.ts#seedPopulationGuideTool` (1.99); `observe.ts#observeToolEntries` (70); each name appears exactly once under `src/farmbench/tools`; `inputsToolEntries` and `fieldWorkToolEntries` spread into `registry.ts#TOOL_REGISTRY`; `availableToolsForState` filters by `isAgentAdmitted`, `available`, `prerequisite`, phase. | source-verified |
| Handler | `inputs.ts#inputsToolEntries` resolves `product` against `context.catalog.products.products`; unknown → `UNKNOWN_ID`; `ProductCatalogSchema`/`parseProductCatalog` validate ids, price currency integer ≥1, unit, supplier and provenance. | source-verified |
| Engine mutation | `catalog/products.ts#loadProductCatalog` → `parseProductCatalog`; `catalog/schemas.ts#CROP_IDS` (closed 17-id union) and `isCatalogCropId`; `catalog/varieties.ts#parseVarietyCatalog` rejects duplicate catalog ids. | source-verified |
| Scheduler/Night caller | Catalog bundle assembled by `catalog/loader.ts#buildCatalogBundle` and hashed by `hashCatalogBundle`; no seed-specific Night writer for identity. | source-verified |
| Persisted state + invariants | Price/unit are stamped on the scheduled delivery (`productId`, `quantity`, `unit`, `inventoryLotId`, `specialtyIdentity`) and on the delivered lot; `assertStateInvariants` → `assertUniqueIds` covers inventory lots, `assertLedger` reconciles cash to the ledger. | source-verified |
| Observation/alert | `get_seed_population_guide` publishes `SEED_POPULATION_BANDS` through `seedPopulationForCrop`; `get_variety_ranking` calls `rankVarietiesCanonical` with catalog and engine rows; `get_crop_guide` publishes engine variety ids/GDD. | source-verified |
| Ledger/NAV settlement | `placeInputOrder` posts `prepaid_expenses` debit / `cash` credit at the catalog-derived gross; NAV reads `inventory` and `prepaidExpenses` in `scoring.ts#computeNav`. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| `seed.json` has 17 `seed-*` SKUs and 2 `plug-*` trays, each with `base_price` + `unit` + provenance | `catalog/data/products/seed.json` (rows 5–309); `catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog` | source-verified | Pass |
| Catalog has 13 variety ids | `catalog/data/varieties/varieties.json` (13 rows); `catalog/varieties.ts#parseVarietyCatalog` | source-verified | Pass |
| `CROP_IDS` is a closed 17-id union | `catalog/schemas.ts#CROP_IDS`, `#isCatalogCropId` | source-verified | Pass |
| Population is catalog-derived, not caller-supplied | `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `#seedPopulationForCrop`, `#SEED_POPULATION_BANDS`; `assertSeedPopulations` | source-verified | Pass |
| Realism SKU table is a stub with one placeholder rule and no consumer | `catalog/data/realism/seed_skus.json` (`seed_skus_rule_1`, `value: true`); no source reference outside its own README/loader scan | source-verified | **S-2 (Low)** |
| Engine and catalog variety sources overlap in id space | `engine/varieties.ts#VARIETIES` vs `catalog/data/varieties/varieties.json`; `engine/varieties.ts#rankVarietiesCanonical` | source-verified | **S-3 (Low)** |

## Findings touching this stage

S-2 (Low), S-3 (Low). Exact fixes and regressions in [findings-and-fixes.md](findings-and-fixes.md).
