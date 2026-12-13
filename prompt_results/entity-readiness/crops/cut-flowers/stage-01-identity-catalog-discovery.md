# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `cut_flowers` a distinct catalog crop with a seed SKU, a bunch unit, a per-cut GDD basis, four cuts and maturity at `flowering`, discoverable by the agent?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial (guide omits cut plan) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Catalog row with flower category | `src/farmbench/catalog/data/crops/cut_flowers.json` (`category: "flowers"`) | source-verified | confirmed |
| Canonic id in `CROP_IDS` | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 59) | source-verified | confirmed |
| Flower id set | `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`, `#isFlowerCropId` | source-verified | confirmed |
| Per-cut GDD basis, Celsius 5/30, 650 °C-days | `cut_flowers.json` `gdd` | source-verified | confirmed |
| Four cut windows, maturity `flowering` | `cut_flowers.json` `cutting` | source-verified | confirmed |
| Bunch yield ceiling and bunch price | `cut_flowers.json` (`12,000 bunch/ac`, `650¢/bunch`) | source-verified | confirmed |
| Seed SKU | `src/farmbench/catalog/data/products/seed.json` `seed-cut_flowers` (8¢/seed, 45,000 seeds/ac reference) | source-verified | confirmed |
| Seed population row | `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS.cut_flowers` (30k–80k planted) | source-verified | confirmed |
| Catalog reloads by filename=id | `src/farmbench/catalog/crops.ts#loadCropCatalog` | source-verified | confirmed |
| Field status publishes cut counter, GDD-to-next-cut | `src/farmbench/tools/registry/observability.ts` ~725-740 | source-verified | confirmed |
| Guide omits the cut plan | `src/farmbench/tools/registry/observability.ts` crop-guide block (~1633-1860) | source-verified | **CF-06 (Low)** |
| No alias to oilseed sunflower logic | `SEED_BUSHEL_CROP` and `waterStressCropIdFor` have no cut_flowers entry; handling class is `flowers` | source-verified | confirmed |

## Trace

`loadCropCatalog` → `CROP_IDS` → `findCropDefinition` → `plant_crop{cut_flowers}` creates a stand with `flowerCutting` from `createFlowerCuttingState` → `get_field_status.flowerCutting` exposes `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, `enablingTool: 'harvest_field'`. `get_crop_guide` shows window, stages and harvest months but not the cut plan.

## Gaps

- CF-06: cut plan absent from the guide (Low). No Critical absence: the prompt's "does not yet exist" premise is historical and false in current source.
