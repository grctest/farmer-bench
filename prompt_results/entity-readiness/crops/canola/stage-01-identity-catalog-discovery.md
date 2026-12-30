# 1. Identity, catalog and discovery

## Scope

Catalog ID `canola`, display name `Canola/rapeseed (spring type)`, GDD 5/30/1,100, 60 bu/ac ceiling, 1,050¢/bu spot, 5.5 lb/ac seed, 0.65 final-stand fraction, `pollination_dependent` (`fs25_boosted`) and `storage_sensitive`, and the `canola_oil` specialty programme.

## Run identity

Fixed seed `1`, ruleset `standard`, opening `buildStartingState` (40-acre `F-001`, no stand, no history), 365 days. Evidence class: source-verified; no runtime probe.

## Evidence matrix

| Gate | Public tool / schema | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog load | `crops.ts#loadCropCatalog` → `CropDefinition` | catalog bundle only | reads `catalog/data/crops/canola.json` | `CropDefinition.id='canola'`, name, GDD, windows | n/a | source-verified |
| `CROP_IDS` | `catalog/schemas.ts#CROP_IDS` | compile-time | includes `canola` (line 52) | schema union | n/a | source-verified |
| Seed population | `seed-populations.ts#seedPopulationForCrop` | called by planting/validation | 5.5 lb/ac × 110,000 seeds/lb = 605,000 planted; ×0.65 = 393,250 final stand | band 300k–1.2M accepted | n/a | source-verified |
| Guide discovery | `get_crop_guide` (`registry=observe`, phase `*`) | provider-visible | `observability.ts#getCropGuide` → `findCropDefinition` | returns planting/harvest windows, stages, GDD, `basePriceCentsPerUnit:1050`, `typicalFinalStandFraction:0.65`, flags, `pollinationEffect:'fs25_boosted'`, `specialtyProgrammes` (`canola_oil`), handling profile, varieties | n/a | source-verified |
| Field discovery | `get_field_status` (`registry=observe`) | provider-visible | `observability.ts` field view | publishes stage, `gddAccrued`, `predictedFloweringDay`, `floweringProjection` (advisory), `frostRisk`, `pollination`/`pollinationDeficit` with `requiredHivesPerAcre:0.5` and `enablingTool:'manage_bees'` | n/a | source-verified |
| Varieties | `varieties.ts#VARIETIES` / `varietiesForCrop` | planting `variety` arg | `canola-early-1000gdd`, `canola-full-1100gdd` | `resolveVarietyTraits` accepts only known ids | n/a | source-verified |
| Specialty programme | `SPECIALTY_PROGRAMME_TERMS` | `get_crop_guide`, `settle_specialty_contract` | `canola_oil`: docs `approved_seed_sku, isolation_record, cleanout_log, off_type_sample, oil_quality_spec`; SKU `seed-canola`; +120¢/bu; stewardship audit | `specialtyIdentity` on lot; identity gates validated from persisted evidence | failed identity → failed-lot price; no caller label | source-verified |

## Trace

`plant_field` resolves the crop via `findCropDefinition`; the catalog row is the single authority for the 5.5 lb/ac rate, 0.65 final stand, 1,100 GDD and 1,050¢/bu. `get_crop_guide` exposes windows, stages (`STAGE_GDD_FRACTIONS`), the 0.65 stand fraction, the 1,050 base price, the `fs25_boosted` pollination flag and its `0.5` sensitivity, the `canola_oil` programme, the oilseed handling profile and the named varieties. `get_field_status` exposes the stand observation, predicted flowering/maturity, frost risk and the hive requirement/enabling tool. No spring/winter confusion exists: only spring rows are catalogued for `canola` and `vernalization_included` is false.

## Findings

- CAN-A01 (High) touches discovery: `sclerotiniaAffectsCrop('canola')` is false, so `get_field_status.sclerotiniaPressure` is `null` even though the crop has a Sclerotinia host-group row.
- CAN-A08 (Low): `canola` is missing from `CONTRACT_DISCOUNTED_CROPS`, so the field status publishes no contract fallback block.

## Verdict

**Partially functional.** Identity, seed population, basis, price, flags, specialty programme and discovery are source-verified. No runtime probe; economic result not verified.
