# Stage 1 — Identity, catalog and discovery, distinct from oilseed `sunflower`

**Stage question:** Does `sunflower_flowers` resolve as its own crop with a seed/plug row and a stem/bunch unit, and is no alias collapsing it into the oilseed `sunflower`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Distinct catalog row | `src/farmbench/catalog/data/crops/sunflower_flowers.json` (`category: "flowers"`) | source-verified | confirmed |
| Canonical id | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS` | source-verified | confirmed |
| Seed SKU | `src/farmbench/catalog/data/products/seed.json` `seed-sunflower_flowers` | source-verified | confirmed |
| Plug SKU | same file, `plug-sunflower_flowers` (50-cell tray) | source-verified | confirmed |
| Seed population row | `src/farmbench/catalog/seed-populations.ts` (`sunflower_flowers`, line 173) | source-verified | confirmed |
| Bunch unit | `src/farmbench/engine/markets.ts#MARKET_PRICE_UNITS` | source-verified | confirmed |
| Own stress id (no oilseed collapse) | `src/farmbench/engine/yield.ts#waterStressCropIdFor` (line 235) | source-verified | confirmed |
| No bushel weight | `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` | source-verified | confirmed |
| Ornamental handling class | `src/farmbench/catalog/data/grain-handling.json` | source-verified | confirmed |
| Guide omits cut plan | `src/farmbench/tools/registry/observability.ts` | source-verified | OS-07 (Low) |

## Trace

`loadCropCatalog` → `CROP_IDS` → `findCropDefinition` → planting creates a flower stand with `flowerCutting`; market rows quote bunches; `waterStressCropIdFor` keeps the ornamental separate from the oilseed.
