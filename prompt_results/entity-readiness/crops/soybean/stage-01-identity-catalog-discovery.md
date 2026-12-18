# Stage 1 - Identity, catalog and discovery

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/catalog-domains.md` fixes 17 closed `CROP_IDS`; `lat.md/crops.md` makes the catalog the
data contract; `lat.md/tool-catalog.md` makes `get_crop_guide`/`get_field_status` the discovery
reads.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Catalog id | `soybean` is one of the closed 17 ids | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified |
| Loader | Globs `catalog/data/crops/*.json`, requires file name = id, validates through Ajv | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#parseCropCatalog` | source-verified |
| Lookup | Resolves the soybean row | `src/farmbench/catalog/crops.ts#findCropDefinition` | source-verified |
| Catalog data | id `soybean`, name `Soybeans`, GDD 10/30/1200 season (no vernalization), planting May 10-Jun 25 (optimal May 20-Jun 5), harvest Sep 25-Nov 15, ceiling 70 bu/ac, price 1,150 c/bu, N credit 40, N reference 30, pollination `light`, flags row/stubble/pollination_dependent/storage_sensitive | `src/farmbench/catalog/data/crops/soybean.json` | committed-artifact |
| Seed population | 140,000 seeds/ac; band 90k-220k planted; final stand fraction 0.875 | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#SEED_POPULATION_BANDS`, `#assertSeedPopulations` | source-verified |
| Test-weight metadata | 2,800 seeds/lb and soybeans 60 lb/bu (used only for lb/bu seed-rate conversion) | `#SEED_COUNT_ROWS`, `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS` | source-verified |
| Varieties | Two engine varieties: `soybean-2.0mg`, `soybean-2.8mg` | `src/farmbench/engine/varieties.ts#VARIETIES`, `#varietiesForCrop` | source-verified |
| Specialty programmes | `ip_soybean` (50 c/bu) and `high_oleic_soybean` (75 c/bu), both approved SKU `seed-soybean` | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified |
| Guide | Publishes window/optimal/harvest, finalPlantingDay 166, stages 0/180/600/840/1140 GDD, safe storage 13%, test weight 60, storageSensitive true, pollination effect light (0.25), both specialty programmes and both varieties | `src/farmbench/tools/registry/observability.ts#getCropGuide` | source-verified |
| Field status | Publishes crop id/stage/variety and predicted flowering | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Grain handling | Soybean profile is handling class **grain** (not oilseed): 60 lb/bu, ideal 13%, safe 11-13%, severe 18%, 3%/pt shrink, 72-120 h short-term holding | `src/farmbench/catalog/data/grain-handling.json` | committed-artifact |

## Evidence matrix

| Gate | Result |
|---|---|
| Exactly one registry entry, correct phase/domain | Yes for `get_crop_guide` (observe, order 7.5, phase `*`) and `get_field_status` (observe, 1.5, `*`) |
| Provider-visible | Yes - both are registered entries, not placeholders |
| Schema admits handler actions | Read-only tools; no required args |
| Reachable without hidden state | Yes - phase `*`, read-only |
| Values are the crop's own, not inherited defaults | GDD 10/30/1200, 70 bu/ac and 1,150 c/bu are soybean rows; `ZONE_GDD_TARGETS.soybean` repeats 1200 as a zone fallback |
| Specialty resolves to approved SKU | Yes - both programmes name `seed-soybean` (`SPECIALTY_PROGRAMME_TERMS`) |

## Findings

- **SOY-11 (Low)** - the engine variety table and the catalog variety table disagree
  (`soybean-2.0mg`/`soybean-2.8mg` vs `soybean_early_group_1`), and `get_crop_guide` publishes
  only the engine list. See [findings-and-fixes.md](findings-and-fixes.md#soy-11).
- Nuance, not a defect: the soybean handling profile is `handling_class: grain`, not `oilseed`.
  Its 60 lb/bu test weight is still the single basis, but oilseed-only branches (lb-denominated
  lots, oilseed storage-quality at harvest) do not apply to soybean.

## Verdict

Supported. Identity, loader, seed population, guide and field reads all resolve soybean; the
catalog `pollination_dependent`/`storage_sensitive` flags are cross-checked by the loader.
