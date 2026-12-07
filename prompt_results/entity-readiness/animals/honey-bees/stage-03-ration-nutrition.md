# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Nectar season | `apiary.json`: nectar days 60-240, daily nectar flow 0.08 kg | source-verified |
| Winter feed target | 15 kg (`apiary.json#winter_feed_target_kg`); `deriveWinterRisk` rises on shortfall (`src/farmbench/engine/bees.ts`) | source-verified |
| Water | `consumeColonyWater` plus `WATER_HAUL_CENTS_PER_L`, `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY` (`src/farmbench/engine/bees.ts`, prompt note) | source-verified |
| Starvation | `WINTER_STARVATION_HEALTH_PER_TICK = 0.25` after `WINTER_STARVATION_GRACE_TICKS = 28` (`bees.ts`) | source-verified |
| Syrup feeding | `manage_bees` feed action deducts persisted stores (tool path) | source-verified |

## Findings

None new. Mowing bloom inside the regrowth window removes forage and pushes colonies toward the winter shortfall through the same risk path.
