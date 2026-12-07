# Stage 1 - Identity, catalog and discovery

## Stage question

Is `winter_wheat` a first-class catalog entity: id `winter_wheat`, display name `Winter wheat`, loaded by `loadCropCatalog`/`findCropDefinition`, present in `CROP_IDS`, with a 1.35M seeds/ac rate, stubble/storage/straw flags, GDD 0/25/1650, the unique `vernalization = TRUE` flag, an 80 bu/ac ceiling, a discoverable `year_offset = 1` harvest, and a straw byproduct registered as a distinct lot?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Generic crop tools (`get_crop_guide`, `get_field_status`, `plant_field`, `harvest_field`) are registered once; no dedicated placeholder tool for the crop. `TOOL_BY_NAME` rejects duplicate names (`src/farmbench/tools/registry.ts:643-649`). |
| Reachable | Pass | Catalog loads at run creation; `get_crop_guide` accepts `crop: "winter_wheat"` (`src/farmbench/tools/registry/observability.ts:1633-1646`). |
| Executed | Pass (identity) | Catalog row is read from disk by `loadCropCatalog` (`src/farmbench/catalog/crops.ts:18-46`). |
| Effective | Pass with caveat | All identity facts are live; the straw byproduct is minted only on the whole-field harvest path and has no sale channel (see Stage 9/10). |
| Observable & recoverable | Pass | Window, stages, horizon, vernalization flag, handling profile and flags are published by `get_crop_guide` (`observability.ts:1758-1940`). |
| Settled & durable | Pass | Catalog data is hashed into run provenance; no state mutation in this stage. |
| Repeatable & economical | N/A | Identity stage; economics are Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| `CROP_IDS` includes `winter_wheat` | `src/farmbench/catalog/schemas.ts:47` | source-verified | Confirmed |
| Catalog file is `catalog/data/crops/winter_wheat.json`, filename must equal id | `src/farmbench/catalog/crops.ts:29-44` | source-verified | Confirmed |
| Display name `Winter wheat` | `src/farmbench/catalog/data/crops/winter_wheat.json` (`"name"`) | source-verified | Confirmed |
| Lookup by id | `src/farmbench/catalog/crops.ts:231-236` (`findCropDefinition`) | source-verified | Confirmed |
| Seed rate 1,350,000 seeds/ac | `winter_wheat.json` `planting.seed_rates[0]`; `src/farmbench/catalog/seed-populations.ts:229-265` | source-verified | Confirmed: planted 1.35M, final stand 1,147,500 (0.85), band 800k-2.2M, accepted |
| Seed rate seed SKU | `src/farmbench/catalog/data/products/seed.json` (`seed-winter_wheat`); `src/farmbench/engine/input-market.ts:1371-1372` | source-verified | Confirmed (provisional 1 cent/seed floor) |
| `stubble_crop`, `storage_sensitive`, `straw_yielding` flags | `winter_wheat.json` `flags` | source-verified | Confirmed |
| `storage_sensitive` flag mirrors the engine set | `src/farmbench/catalog/crops.ts:133-140`, `250-266` | source-verified | Confirmed (`winter_wheat` in `STORAGE_SENSITIVE_CROP_IDS`) |
| GDD base 0 / upper 25 / 1,650 | `winter_wheat.json` `gdd`; `src/farmbench/engine/crop-zones.ts:140,159` | source-verified | Confirmed |
| `vernalization_included: true` is unique to this crop | `winter_wheat.json`; sweep over all 17 crop JSONs shows no other true row | source-verified | Confirmed |
| Yield ceiling 80 bu/ac | `winter_wheat.json` `yield_ceiling`; `src/farmbench/engine/yield.ts#yieldPotential` consumes `catalogMaxYield` | source-verified | Confirmed |
| Harvest is Jul 5-20 with `year_offset: 1` | `winter_wheat.json` `harvest` | source-verified | Confirmed |
| `year_offset` is discoverable to the agent | `get_crop_guide` `harvestHorizon` (`observability.ts:1852-1866`); `get_field_status` `yearOffset`/`requiresMultiYear` (`observability.ts:1012-1052`) | source-verified | Confirmed |
| Harvest horizon requirement is published as 730 days | `src/farmbench/engine/run-config.ts:103-115` (`HARVEST_HORIZON_REQUIREMENTS`) | source-verified | Confirmed |
| Straw byproduct is a distinct lot | `src/farmbench/engine/crop-completion-harvest.ts:343-354` mints `L-<order>-STRAW` | source-verified | Confirmed on whole-field path only |
| Straw lot has a sale path | No channel lists `straw-bedding`; `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` (`src/farmbench/engine/market-sale-paths.ts:245-253`) have no callers besides the price helper | source-verified | **Not confirmed** - see WW-H04 |
| Specialty buyer programme for wheat | `SPECIALTY_PROGRAMME_TERMS` has no `winter_wheat` row (`src/farmbench/engine/specialty-contracts.ts:684+`) | source-verified | Absent (prompt citation drift, Low) |

## End-to-end trace

1. Public tool: `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:1633`), `get_field_status` (`observability.ts:460`).
2. Schema/registration/availability: generic `observe` domain entries, phase `*`; registered once through `observabilityToolEntries` in `src/farmbench/tools/registry.ts:130-320`.
3. Handler: `get_crop_guide` reads `context.catalog.crops` with `findCropDefinition`; `get_field_status` reads each field's stand.
4. Engine mutation: none (read-only).
5. Scheduler/Night: none.
6. Observation: guide publishes `plantingWindow`, `optimalWindow`, `finalPlantingDay` (290), `harvestWindow`, `harvestHorizon` (`requiresMultiYear: true`, enabling tool `season --days 730`), `gdd` (0/25/1650), `vernalizationIncluded: true`, `yieldCeiling`, `flags`, `handlingProfile`, `varieties`.
7. Ledger/NAV: none.
8. Invariants: catalog cross-reference validation at load (`src/farmbench/catalog/loader.ts#buildCatalogBundle`).

## Source-verified specifics

- The catalog row is complete for this entity: GDD, planting window and optimum, harvest window + year offset, yield ceiling, spot reference 600c/bu, N reference 90 lb/ac, flags, provenance (all low confidence).
- `winter_wheat` maps to market commodity `wheat` (`src/farmbench/engine/markets.ts:698`) and to grain-handling profile `winter_wheat` (18-23% harvest moisture, 12-13.5% ideal/safe, 16% severe, 60 lb/bu; `src/farmbench/catalog/data/grain-handling.json`).
- `seedPopulationForCrop` returns `accepted: true`; the band check is enforced at catalog load (`src/farmbench/catalog/crops.ts:107-110`).
- Varieties: one row, `winter-wheat-early`, 1,650 GDD target (`src/farmbench/engine/varieties.ts:110-121`).

## Gaps

- The straw byproduct lot exists but is not sellable through any registered channel (WW-H04); `straw_yielding` therefore has no economic consequence beyond bedding supply.
- The prompt cites `SPECIALTY_PROGRAMME_TERMS` as a place where `winter_wheat` resolves; it does not appear there. There is no wheat premium programme (Low, prompt drift).
- All `winter_wheat` catalog magnitudes are `estimate`/`fs25_reference`/`usda_nass` at `low` confidence; nothing here is calibrated.
