# Consequence audit — cover mix

Fresh source audit of `cover_mix` (rye/clover/radish interseed and whole-field cover), replacing the older `cover-mix/` run. Runtime behavior was **not re-probed** (no dispatcher, tests, providers or `lat check` were run); every material claim below is **source-verified** against current source unless labelled otherwise.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3 for any replay claim; not re-probed) |
| Ruleset | `standard` |
| Opening scenario | default farm scenario; observability `full`, livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for weed-seedbank and year-boundary legacy claims |
| Realism seam | `realism_v1` only where zone/frost seams are named |
| Evidence classes | `source-verified` (read in source), `committed-artifact` (lat.md/CHANGELOG statement), `runtime-probed` (none), `historical` (prior audits only) |

## Overall verdict

**Partially functional.** The whole-field path (`plant_crop`/`interseed` → `terminate_cover` work order → `applyCoverTermination`) implements a real, persistent consequence: biomass-scaled N, one 5,000¢/ac service posting per field-year, a 0.85 weed-seedbank suppression, field history, and follower +2% quality / −0.05 weed pressure. The interseed seam (`plant_intercrop`/`terminate_intercrop`) is a separate, weaker loop: it has no planting-window gate, no biomass scaling, no service credit, no labour cost and no per-year watermark.

- **Technical support result:** Partially functional. Core whole-field chain is live; the intercrop seam can bank a flat 43 kg/ha N every 30 days for a seed debit only, and graze-then-terminate double-banks feed/manure and the full N credit.
- **Economic result:** Correctly unsellable. `cover_mix.base_price` is null; `settledLotPriceCents` refuses a null base price with zero payable (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`), so the only economics are the once-per-field-year soil-service credit, N credit and follower quality/weed effects. No cash lot, grade, donation or insurance path was found.

## Coverage caveats

- Zoned termination (`terminateZoneCover`) is a `realism_v1`/zone seam; in `standard` a field has no `zones` array and the zoned branch is unreachable. It is recorded as a caveat, not a standard-run finding.
- Dynamic field and intercrop ids are state-derived; no id was invented.
- Prior `cover-mix/` findings are historical leads only and are reconciled in `findings-and-fixes.md`.
- The `harvest` order branch in `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` has a defensive `cover_mix` termination branch, but the harvest booking tool refuses a null-price crop (`UNPRICED_CROP`, `src/farmbench/tools/registry-work-order-harvest.ts`), so that branch is not reachable in a normal run. It is noted, not counted as a live path.
- No authorized probe was available, so dispatcher success for each call is source-traced, not runtime-proven.
