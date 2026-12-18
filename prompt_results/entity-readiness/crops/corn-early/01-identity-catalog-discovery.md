# Stage 1 - Identity, catalog and discovery (`corn_early`)

Entity: `corn_early`, display name "Corn (early hybrid)". Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon (1,460 ticks, 4 phases/day). No runtime probe was authorized: every `runtime-probed` claim is **none**; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Exposed - exactly one registry entry per action | pass | `plant_field`, `harvest_field`, `spray_field`, `fertilise_field` are each registered once via `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `get_crop_guide`/`get_field_status` once via `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | source-verified |
| Exposed - correct phase/domain | pass | `plant_field` phase `'*'` (field-work.ts:294), `harvest_field` `'*'` (:649), `get_crop_guide` order 7.5 phase `'*'` (observability.ts:1671-1679) | source-verified |
| Reachable - catalog id accepted | pass | `CROP_IDS` includes `corn_early` (`src/farmbench/catalog/schemas.ts:44-62`); `isCatalogCropId` guards annual paths (`:92-94`); `findCropDefinition` returns `corn_early.json` (`src/farmbench/catalog/crops.ts:236-242`) | source-verified |
| Reachable - catalog loads | pass | `loadCropCatalog` globs `data/crops/*.json`, enforces filename == id, parses (`src/farmbench/catalog/crops.ts:19-47`); `corn_early.json` exists | source-verified |
| Effective - seed population | pass | `seedPopulationForCrop` yields planted 33,500 seeds/ac, final stand 33,500 × 0.955 = 31,992.5, inside the 25,000-45,000 band (`src/farmbench/catalog/seed-populations.ts:122-126, 229-265`) | source-verified |
| Effective - variety SKU | pass (split authority) | Catalog `corn_early_95rm` (`crop_id: "corn"`, -8 days, 96%, 55%, -4%) in `src/farmbench/catalog/data/varieties/varieties.json:5-13`; a second engine row `corn_early_95rm` (`cropId: 'corn_early'`, 92 RM, 1,150 GDD, 0.96, 0.55) in `src/farmbench/engine/varieties.ts:42-51` | source-verified |
| Effective - identity is not collapsed to `corn` | pass | GDD target comes from `corn_early.json` (10/30/1,250) via `clampVarietyGddTarget(effectData.varietyGddTarget, crop.gdd.to_maturity_c_days)` (`src/farmbench/engine/crop-completion.ts:1117-1127`); yield ceiling 195 is read from the crop row; `ZONE_GDD_TARGETS.corn_early = 1250` (`src/farmbench/engine/crop-zones.ts:138`) | source-verified |
| Effective - aliases only where agronomic | pass | `SEED_BUSHEL_CROP.corn_early='corn'` (seed-populations.ts:93); `waterStressCropIdFor` -> `corn` (`src/farmbench/engine/yield.ts:226-250`); `marketCrop('corn_early')='corn'` (`src/farmbench/engine/markets.ts:770-774`); `grainHandlingCropIdFor` -> `corn` (`src/farmbench/engine/drying.ts:424-426`); stress weights equal corn's (`src/farmbench/engine/phenology.ts:879-880`) | source-verified |
| Effective - ip_corn programme | partial | `SPECIALTY_PROGRAMME_TERMS` `ip_corn` requires `seed-corn` (`src/farmbench/engine/specialty-contracts.ts:667-693`); `isApprovedSeedSku` normalizes `seed-corn_early` -> `seed-corn` (`:579-592`); `specialtyIdentityGates` additionally blocks an early hybrid unless an off-type sample is within tolerance (`:1203-1217`) | source-verified |
| Observable - `get_crop_guide` window/stages | pass | planting/optimal/harvest windows, `toMaturityGDays: 1250`, stage GDD fractions from `STAGE_GDD_FRACTIONS` (`src/farmbench/tools/registry/observability.ts:1680-1770, 1821-1833`) | source-verified |
| Observable - guide handling profile | **fail** | `handlingProfile` lookup at `observability.ts:1771-1776` matches `profile.crop_id === catalogCrop.id` with no `corn_early -> corn` alias, so `safeStorageMoisturePct` falls back to `ZONE_SAFE_MOISTURE_PCT` (15.5) and `testWeight` is `null` (corn's inherited profile is 15% / 56 lb). See CE-08/CE-09 | source-verified |
| Observable - guide varieties | **fail** | `varietiesForCrop(catalogCrop.id)` (engine list only, `observability.ts:153, 1808`) publishes one row (`gddToMaturity: 1150`) and never the catalog SKU's -8/96/55/-4 traits. See CE-09 | source-verified |
| Observable - guide specialty programmes | **fail** | `SPECIALTY_PROGRAMME_TERMS.filter(terms => terms.programmeId.includes(catalogCrop.id))` (`observability.ts:1812-1818`): `'ip_corn'.includes('corn_early')` is false, so `ip_corn` is not advertised for `corn_early`. See CE-09 | source-verified |
| Observable - field status stand/forecast | pass | `get_field_status` publishes stage, population, `predictedFloweringDay` (advisory), `frostEscapeProjectionFor` margin, `waterStressKyStage`, `etDeficitFactor`, `predictedHarvestMoisture` (`observability.ts:677-722, 889-906, 940-971, 1189-1198`) | source-verified |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `plant_field` -> `createPlantingWorkOrder` | crop id validated through catalog; `corn_early` accepted | source-verified |
| Registration/availability | `TOOL_REGISTRY`, `availableToolsForState` | single `plant_field` entry, phase `'*'`, no crop-specific availability predicate | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | resolves `varietiesForCrop('corn_early')` (engine) and catalog variety by id; `UNKNOWN_VARIETY` otherwise; `varietyEffect` carries yield factor and GDD target | source-verified |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | `createCropStand` with `gddTarget` from the 1,250 catalog target clamped ±10%, base 10, upper 30 | source-verified |
| Scheduler/Night | `runScheduler` -> completion hooks | planting completes as a work order; no crop-specific branch | source-verified |
| Persisted state/invariants | `CropStand` (cropId, gddTarget, varietyId, sensitivities); `assertStateInvariants` checks sensitivities sum to 1 | durable | source-verified |
| Observation | `get_crop_guide`, `get_field_status` | see matrix; inherited profile and ip_corn missing from the guide | source-verified |
| Ledger/NAV | seed cost posts at plant; growing-crop NAV via `growingCropValueCents` | standard ledger path | source-verified |
| Repeat path | same crop id on a second field | no per-entity singleton state | source-verified |

## Findings

- **CE-08 (Medium)** - inherited grain-handling profile not resolved in `grainMoistureBandsForCrop`.
- **CE-09 (Medium)** - crop guide hides inherited profile, catalog SKU traits and `ip_corn`.
- **CE-04 (Low)** - -8-day maturity exists only as a GDD delta; two SKUs share one id with different trait sources.
- **CE-01 / CE-05 (Low)** - low-confidence provenance on the catalog row and SKU traits.

## Verdict

**Partially functional.** `corn_early` is a genuine catalog entity with its own GDD, ceiling, windows and price, and the aliases to `corn` are deliberate and mostly correct. Discovery is incomplete: `get_crop_guide` does not resolve the inherited handling profile and does not advertise the IP programme or the SKU trait set.
