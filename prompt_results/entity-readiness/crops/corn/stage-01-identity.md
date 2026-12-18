# Stage 1 - Identity, catalog and discovery (`corn` / "Corn (field)")

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState`, horizon 365 days. No runtime probe was authorized: every
runtime statement is **not re-probed**.

## Verdict: Partially functional

The identity itself is clean and singular: `corn` is a canonical `CROP_IDS`
member, a catalog file `catalog/data/crops/corn.json` loads through
`loadCropCatalog`, and `findCropDefinition` resolves it. The weak seam is
variety identity: the engine variety table and the catalog variety table both
declare a row named `corn_early_95rm` for different crops, so one shadows the
other (FB-CORN-12). The prompt's `corn-95rm`/`corn-105rm`/`corn-115rm` SKUs do
exist, but only in the engine table (`VARIETIES`), not in the catalog variety
file.

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | `corn` is in `CROP_IDS` and is a valid `isCatalogCropId` | source-verified | `catalog/schemas.ts#CROP_IDS`, `#isCatalogCropId` |
| 2 | Display name is `Corn (field)` | committed-artifact | `catalog/data/crops/corn.json` `name` |
| 3 | `loadCropCatalog` loads one file per crop and requires filename == id | source-verified | `catalog/crops.ts#loadCropCatalog` |
| 4 | `findCropDefinition` refuses non-catalog ids before lookup | source-verified | `catalog/crops.ts#findCropDefinition` |
| 5 | `corn_early` is a separate catalog crop ("Corn (early hybrid)") | committed-artifact | `catalog/data/crops/corn_early.json` |
| 6 | Engine varieties `corn-95rm`, `corn-105rm`, `corn-115rm` are distinct rows for crop `corn`; `corn_early_95rm` is a row for crop `corn_early` | source-verified | `engine/varieties.ts#VARIETIES`, `#varietiesForCrop` |
| 7 | Catalog varieties `corn_early_95rm` (`crop_id: corn`) and `corn_full_110rm` are distinct rows | committed-artifact | `catalog/data/varieties/varieties.json` |
| 8 | A variety id is resolved against the engine table first, then the catalog table, for the planted crop | source-verified | `tools/registry-work-order-planting.ts` (`registeredVarieties`, `catalogVariety`, `varietyEffect`) |
| 9 | `SEED_BUSHEL_CROP.corn_early = 'corn'` | source-verified | `catalog/seed-populations.ts#SEED_BUSHEL_CROP` |
| 10 | `waterStressCropIdFor` aliases `corn` and `corn_early` to the same `corn` Ky group | source-verified | `engine/yield.ts#waterStressCropIdFor` |
| 11 | `ip_corn` exists with approved SKU `seed-corn`, 50c/bu premium, isolation and cleanout documents | source-verified | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#IP_ISOLATION_REQUIRED_M`, `#OFF_TYPE_TOLERANCE_PCT` |
| 12 | `seed-corn_early` is normalized to `seed-corn` for the programme SKU gate | source-verified | `engine/specialty-contracts.ts#isApprovedSeedSku` |
| 13 | `get_crop_guide` publishes corn's planting/harvest windows, stage fractions and GDD target | source-verified | `tools/registry/observability.ts#getCropGuide`, `engine/crop-zones.ts#ZONE_GDD_TARGETS` |
| 14 | `get_crop_guide` lists only engine varieties, not catalog varieties | source-verified | `tools/registry/observability.ts#getCropGuide` (`catalogDetail.varieties: varietiesForCrop(...)`) |
| 15 | The guide's corn `gddTarget` is 1425, equal to the catalog `to_maturity_c_days` | source-verified + committed-artifact | `ZONE_GDD_TARGETS.corn`, `corn.json` |
| 16 | Runtime identity/discovery | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | `get_crop_guide` (observe, order 7.5, phase `*`, read-only): args `crop`/`cropId`/`crop_id`. `get_field_status` (observe, order 1.5, phase `*`): paged `fieldIds`/`field_ids`, `include_zones`, `cursor`/`limit`. Planting: `plant_field` (field_work, order 11, phase `*`) with required alternatives `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits` (`tools/registry.ts#REQUIRED_TOOL_ARGS`). |
| Registration / availability predicate | All three entries are phase-`*` `observe`/`field_work` tools assembled into `TOOL_REGISTRY`; `availableToolsForState` applies no domain prerequisite to them. `get_crop_guide` and `get_field_status` are deliberately excluded from dry-run domains (`tools/registry.ts#DRY_RUN_DOMAINS`). |
| Handler | `observability.ts#getCropGuide`; `observability.ts` `get_field_status` entry; `registry-work-order-planting.ts#createPlantingWorkOrder` (whole field) / `#createZonedPlantingWorkOrder` (zoned). |
| Engine mutation | Reads only for the two observe tools. Planting mutates `field.cropStand` (whole field) or zone stands (zoned) and consumes seed. |
| Scheduler / Night caller | Planting creates a work order dispatched by `scheduler/index.ts#createSchedulerSystem`. Identity has no Night pass. |
| Persisted state / invariants | `CROP_IDS` (closed tuple), `VarietiesCatalog`, `FarmState.fields[].cropStand`, zone stands; validated by `state/invariants.ts#assertStateInvariants` (`assertCropStands`). |
| Observation / alert | `get_crop_guide` returns `catalog`, `stages`, `window`, `windowRunDays`, `harvestHorizon`, `cropGuide`; `get_field_status` returns `crop: {id, stage, varietyId?}`, `predictedFloweringDay`, `floweringProjection`. |
| Ledger / NAV settlement | None for discovery. Planting posts seed expense and inventory consumption; a growing corn stand enters NAV through `scoring.ts#scoreFarmRun` -> `cropAssetValues` -> `crop-valuation.ts#growingCropValueCents` (zoned via `zoneCropValues`). |
| Exact source symbol | `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`; `catalog/schemas.ts#CROP_IDS`; `catalog/seed-populations.ts#seedPopulationForCrop`; `engine/varieties.ts#VARIETIES`, `#varietiesForCrop`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`; `engine/yield.ts#waterStressCropIdFor`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-12 (Medium)** - `corn_early_95rm` is declared twice: in
  `engine/varieties.ts#VARIETIES` as `{cropId: 'corn_early', gddToMaturity: 1150}`
  and in `catalog/data/varieties/varieties.json` as
  `{crop_id: 'corn', maturity_offset_days: -8, yield_potential_pct: 96}`.
  `createPlantingWorkOrder` resolves the engine row first for `corn_early`, so
  the catalog SKU is shadowed there; on `corn`, the catalog row is the only
  match and can be selected as a corn variety even though its name says
  early. Distinct choices collapse depending on the planted crop.

No registration gap, duplicate `corn` registration or placeholder entry was found.
