# Verification

Re-verification on 2026-12-30 against the current `src/`, `lat.md/` and
catalog tree, with fixed-seed dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Live callers in `src/` (non-test) | Status |
|---|---|---|---|---|
| `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | yes | yes | 22 | ok |
| `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel` | yes | yes | 19 | ok |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 12 | ok |
| `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` | yes | yes | 11 | ok |
| `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS` | yes | yes | 3 | ok |
| `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | yes | yes | 12 | ok |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 | ok |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | 7 | ok |
| `src/farmbench/engine/direct-channels.ts#directSalePriceCents` | yes | yes | 6 | ok |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | yes | yes | 11 | ok |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 24 | ok |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | 3 | ok |
| `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` | yes | yes | **0** | dead (F6) |

## Source files cited

- `src/farmbench/catalog/data/crops/sunflower.json` — present
- `src/farmbench/catalog/data/crops/sunflower_flowers.json` — present
- `src/farmbench/catalog/data/grain-handling.json` — present
- `src/farmbench/catalog/data/markets/markets.json` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/direct-channels.ts` — present
- `src/farmbench/engine/flower-enterprise.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` | yes |
| `lat.md/marketing-channels.md#Marketing channels#Direct channels` | yes |
| `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` | yes |

## Runtime probes

- `probes/probe-oilseed-sunflower.seed1.ts` executed on seed `1` and seed `2`;
  outputs in `probes/probe-oilseed-sunflower.seed1.output.jsonl` and
  `.seed2.output.jsonl` (18 records each).
- Seed 1 and seed 2 outputs are identical apart from `stateHash` / `navCents`
  (direction stable).
- Verified at runtime: harvest lb lot, 30 lb/bu, `oil_crush` sale at 26 c/lb
  (`cash +50,800 c`), `US No. 2` at 25 c/lb, harvested `high moisture` at
  23 c/lb, three unit-leakage rejections, ignored price/grade aliases, stale
  channel readout, standing −2.

## Summary

- Anchors checked: 13
- Missing anchors: 0
- Dead anchors: 1 (`flowerLotMassPathRefusal`)
- Unexported anchors: 0
- lat.md references unresolved: 0
- Fixed-seed probes: passed (seed 1 and 2)
- 365-day season loop: not run (gap F10)
