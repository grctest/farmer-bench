# 01 — Identity, catalog and discovery

**Scope:** `corn_early` ("Corn (early hybrid)") as a distinct catalog entity, its seed population, variety SKU, alias rules, `ip_corn` programme and discovery surface.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` and `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `loadCropCatalog` / `findCropDefinition` load `corn_early` | pass — `catalog/data/crops/corn_early.json` | source-verified + committed-artifact |
| Exposed | `CROP_IDS` includes `corn_early` | pass (`catalog/schemas.ts:46`) | source-verified |
| Exposed | Display name `Corn (early hybrid)` | pass | committed-artifact |
| Exposed | `get_crop_guide` exposes window/stages/GDD/varieties/final date | pass | source-verified |
| Exposed | `get_field_status` exposes window, stage, predicted flowering, frost escape | pass (`observe-views.ts:5993,6010`; `observability.ts:752,936`) | source-verified |
| Reachable | `seedPopulationForCrop` returns 33,500 seeds/ac (0.955 final stand = 31,992.5) | pass (`seed-populations.ts:229`) | source-verified |
| Reachable | `varietiesForCrop('corn_early')` returns `corn_early_95rm` only | pass (`engine/varieties.ts`, `catalog/varieties.ts:40`) | source-verified |
| Effective | Alias `SEED_BUSHEL_CROP.corn_early = 'corn'` | pass (`seed-populations.ts:93`) | source-verified |
| Effective | Alias `waterStressCropIdFor('corn_early') = 'corn'` | pass (`yield.ts:233`) | source-verified |
| Effective | Alias `grainHandlingCropIdFor('corn_early') = 'corn'` | pass (`drying.ts:429`) | source-verified |
| Effective | Identity NOT collapsed: GDD 1,250 not 1,425; ceiling 195 not 220; harvest Sep 5–Oct 15; base price 460 | pass | committed-artifact + source-verified |
| Effective | `ip_corn` approved SKU + isolation + cleanout + off-type gates | pass (`specialty-contracts.ts:682,1219`) | source-verified |
| Effective | Specialty spread resolves for `corn_early` | pass (`SPECIALTY_BAND_SPREAD.corn_early`) | source-verified |
| Observable | `get_crop_guide` handling profile matches inherited corn | **fail** — returns `null`, fallback 15.5, testWeight null | source-verified (F-03) |

## End-to-end trace

1. **Exposure:** `TOOL_REGISTRY` → `exportToolSchemas` admits `get_crop_guide` and `get_field_status` (domain `observe`, phase `*`).
2. **Discovery read:** `getCropGuide` calls `findCropDefinition(context.catalog.crops, crop)` and emits `plantingWindow`, `optimalWindow`, `finalPlantingDay`, `harvestWindow`, `basePrice`, `toMaturityGDays`, `varieties`, `specialtyProgrammes` and `handlingProfile`.
3. **Population:** the catalog seed-rate row (33,500 seeds/ac) is normalized through `seedRateSeedsPerAcre` using `SEED_BUSHEL_CROP` when the rate is a mass unit; `planting.typical_final_stand_fraction` is 0.955.
4. **Variety:** engine `VARIETIES` `corn_early_95rm` carries GDD 1,150, yield 0.96, disease 0.55, cost 9,408¢/ac; planting tool resolves both the engine and catalog rows.
5. **Aliasing:** aliases are applied at the grain-handling, water-stress, pathogen-host and market-crop seams only; identity fields are read from the `corn_early` row.
6. **Programme:** `specialtyIdentityGates` implements approved-SKU, isolation, cleanout, off-type and refuge gates; a `corn_early` variety is not accepted on the SKU alias alone.
7. **Observation:** `buildObservation`/`observe-views` publish the stand, predicted flowering and frost-escape projection.

## Stage verdict

**Partially functional.** The catalog entity, seed population, variety, aliases and programme gates all resolve correctly; the only discovery defect is the `get_crop_guide` handling-profile lookup (F-03, Medium). No runtime probe was performed.
