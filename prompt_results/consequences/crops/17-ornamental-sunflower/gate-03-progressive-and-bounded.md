# Gate 03 — Progressive and bounded (ornamental sunflower)

Per-cut GDD lag, bloom heat, water/N stress, and nightly vase-life decay worsen under explicit clamps with integer bunches and safe rounding, and nothing resets arbitrarily.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Late planting compresses the three-cut season via planting-date factor | `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`; `FINAL_PLANTING_DAYS` |
| Registration/availability | Bloom heat band lowers grade through the shared heat rule | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` |
| Handler | Harvest grade = cumulative quality minus infection/hail/frost/water stress and delay days | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (florist_a/b/c at 88/72/50, cull below) |
| Engine mutation | Grade haircuts bounded by the canonical discount ladder | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (0 / 0.08 / 0.22 / 0.65) |
| Scheduler/Night caller | Nightly decay downgrades at 35%/65% of vase life or 45%/25% damage; cull forced at zero vase life or 75% damage | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Persisted state | Integer bunch quantities; value per unit rounded once | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`Math.max(1, Math.round(...))` patterns; `FLOWER_SALE_UNIT`) |
| Observation/alert | Decay is monotonic: no path restores vase life or grade for free | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (flower branch only downgrades) |
| Recovery action | Re-cooling only slows further decay; history is not erased | `src/farmbench/tools/registry/storage.ts#holdFlowers` rewrites setpoints, not the decayed grade |
| Buyer/disposal gate | Persisted (decayed) grade is authoritative at settlement | `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` |
| Ledger/NAV settlement | Discounts flow to cash through the graded quote, bounded below | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `GRADE_DISCOUNTS` floor |

Verdict: Pass

Evidence class: source-verified.
