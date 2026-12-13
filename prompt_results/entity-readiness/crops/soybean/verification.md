# Verification - `soybean`

## Method

- **Tree:** `/workspace/farmer-bench` at the time of the run (git repo not present in this workspace; the tree is the authority).
- **Mode:** source-only. I read the design docs listed by the prompt (`lat.md/crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `marketing-channels.md`, plus the sibling docs as needed), then re-derived every claim from source. Prior audit folders were not used to establish status.
- **No runtime:** no `bun test`, no full check chain, no dispatcher probe, no live model provider. The fixed-seed context for a future probe is recorded in the README.
- **Evidence labels:** source-verified (read in current source), committed-artifact (checked-in JSON/docs), runtime-probed (none), historical (prior report claims that I re-checked).

## Evidence classes used

| Claim | Label |
|---|---|
| Catalog values (window, GDD, seed, ceiling, price, N, flags) | source-verified / committed-artifact (`src/farmbench/catalog/data/crops/soybean.json`, `grain-handling.json`, `markets.json`, `seed.json`) |
| Live settlement symbols (`settledLotPriceCents`, `applyHarvestCompletion`, `grainNightShrinkLoss`, ...) | source-verified (definition + non-test caller) |
| Zoned-path differences (`plantZone`, `settleZonedHarvest`) | source-verified (read both functions) |
| Economic arithmetic | source-verified arithmetic, not a run result |
| Whether a seed-1 season actually finishes cleanly | **not verified** - runtime not permitted |

## Verified corrections to the prompt / prior history

- The prompt's "Current implementation notes" say caller-controlled pricing, mulch bonus and grain-handling defaults are resolved: confirmed in source (`settledLotPriceCents`, `MULCH_BONUS_CROPS` includes soybean, profile lookup by `crop_id`).
- A historical zoned-harvest claim that the zone path bypassed settlement is no longer true: `settleZonedHarvest` now settles moisture, test weight, combine loss, disease, sprout, nutrient export and the legume credit. The residual zoned gaps are narrower (shatter, soil class, seedbed/downforce).
- A historical non-unique zone lot-id claim is no longer true: `harvestZone` builds `L-<field>-<zone>-<crop>-Y<year>` (`src/farmbench/engine/crop-zones.ts`, line 1407).
- The prompt calls soybean's handling profile an oilseed; the catalog class is `grain` with a 60 lb/bu test weight. The 60 lb/bu value is correct.

## Findings not established

- No source-level proof that a second soybean season crashes; the opposite is indicated by the year-suffixed zone lot id and bounded field history.
- No runtime proof of any path; all "Pass" rows are source-level gates, not observed success.
- Profitability: not established (no run); the seed SKU arithmetic is negative at the ceiling.

## Reproduction pointers for a future authorized probe

1. Seed `farmbench`, ruleset `standard`, `buildStartingState(catalog)`, 365 days.
2. Plant soybean in the opening window on the 40-acre field via `plant_field` (whole field) and via `plant_field` with `zones[]` (zoned), harvest at 8% and 13% estimated moisture, and compare lot bushels and grades.
3. Store the lot at 16% and 25 C for 10 days, then sell, and compare cash to a dry, cool control.
4. Buy `seed-soybean` for 40 acres and compare the debit to the 70 bu/ac ceiling revenue.
